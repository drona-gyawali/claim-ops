import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import {
  apiError,
  conflict,
  notFound,
  readJson,
  requestActor,
} from "@/lib/api/errors";
import { classifyDenial } from "@/lib/ai/classify-denial";
import { enrichClaim } from "@/lib/claims/service";
import { db } from "@/lib/db";
import { claimAuditLog, claims, type NewClaim } from "@/lib/db/schema";
import { claimIdSchema, codeFixSchema } from "@/lib/validators/claim";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const parsedId = claimIdSchema.safeParse((await context.params).id);
    if (!parsedId.success) throw notFound("Claim not found");

    const body = await readJson(request);
    const parsed = codeFixSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const actor = requestActor(request);

    const updated = await db.transaction(async (tx) => {
      const [claim] = await tx
        .select()
        .from(claims)
        .where(eq(claims.id, parsedId.data))
        .limit(1)
        .for("update");

      if (!claim) throw notFound("Claim not found");

      const effectiveDenialType =
        claim.denialType ??
        classifyDenial(claim.denialCode, claim.denialReason ?? "");

      if (
        effectiveDenialType !== "CODING_ERROR" &&
        effectiveDenialType !== "MISSING_INFO"
      ) {
        throw conflict(
          `Only coding-error or missing-information denials can be fixed with a correction. This claim is ${effectiveDenialType}.`,
        );
      }

      if (claim.status === "PAID" || claim.status === "APPEAL_DENIED") {
        throw conflict(
          `A claim with status ${claim.status} cannot be corrected.`,
        );
      }

      const updates: Partial<NewClaim> = {
        status: "CORRECTED",
        denialType: effectiveDenialType,
        correctionApplied: data.correction,
        correctionAppliedAt: new Date(),
        updatedAt: new Date(),
      };

      const changeNotes: string[] = [];
      if (data.updatedMemberId !== undefined) {
        updates.memberId = data.updatedMemberId || null;
        changeNotes.push(
          data.updatedMemberId
            ? `Member ID set to ${data.updatedMemberId}`
            : "Member ID cleared",
        );
      }
      if (data.updatedCptModifier !== undefined) {
        updates.cptModifier = data.updatedCptModifier || null;
        changeNotes.push(
          data.updatedCptModifier
            ? `CPT modifier set to ${data.updatedCptModifier}`
            : "CPT modifier cleared",
        );
      }
      if (data.updatedPlaceOfService !== undefined) {
        updates.placeOfService = data.updatedPlaceOfService || null;
        changeNotes.push(
          data.updatedPlaceOfService
            ? `Place of service set to ${data.updatedPlaceOfService}`
            : "Place of service cleared",
        );
      }

      const [corrected] = await tx
        .update(claims)
        .set(updates)
        .where(eq(claims.id, claim.id))
        .returning();

      await tx.insert(claimAuditLog).values({
        claimId: claim.id,
        action: "CORRECTION_APPLIED",
        fromStatus: claim.status,
        toStatus: "CORRECTED",
        note: [data.correction, ...changeNotes].join(". "),
        actor,
      });

      return corrected;
    });

    return NextResponse.json(enrichClaim(updated));
  } catch (error) {
    return apiError(error);
  }
}
