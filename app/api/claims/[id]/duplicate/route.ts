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
import { claimAuditLog, claims } from "@/lib/db/schema";
import { claimIdSchema, duplicateClaimSchema } from "@/lib/validators/claim";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * POST /api/claims/:id/duplicate
 *
 * Void a claim that the payer denied as a duplicate. The record is retained for
 * audit and reporting; it is never deleted, and no new claim is sent to the
 * payer. The operation is idempotent so a repeated click cannot create duplicate
 * audit entries or revive the claim.
 */
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const parsedId = claimIdSchema.safeParse((await context.params).id);
    if (!parsedId.success) throw notFound("Claim not found");

    const body = await readJson(request);
    const parsed = duplicateClaimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const actor = requestActor(request);

    const updated = await db.transaction(async (tx) => {
      const [claim] = await tx
        .select()
        .from(claims)
        .where(eq(claims.id, parsedId.data))
        .limit(1)
        .for("update");

      if (!claim) throw notFound("Claim not found");

      // A repeated request is a no-op. This makes the action safe to retry and
      // prevents the button from accumulating duplicate audit entries.
      if (claim.status === "VOID") return claim;

      if (claim.status !== "DENIED") {
        throw conflict(
          `Only DENIED claims can be voided as duplicates. This claim is ${claim.status}.`,
        );
      }

      const denialType =
        claim.denialType ??
        classifyDenial(claim.denialCode, claim.denialReason ?? "");

      if (denialType !== "DUPLICATE") {
        throw conflict(
          "Only claims denied as duplicates can be voided as duplicates.",
        );
      }

      const [voided] = await tx
        .update(claims)
        .set({
          status: "VOID",
          denialType: "DUPLICATE",
          updatedAt: new Date(),
        })
        .where(eq(claims.id, claim.id))
        .returning();

      const detail = parsed.data.note
        ? `Marked as duplicate and voided. ${parsed.data.note}`
        : "Marked as duplicate and voided. The original claim must be worked separately.";

      await tx.insert(claimAuditLog).values({
        claimId: claim.id,
        action: "DUPLICATE_VOIDED",
        fromStatus: claim.status,
        toStatus: "VOID",
        note: detail,
        actor,
      });

      return voided;
    });

    return NextResponse.json(enrichClaim(updated));
  } catch (error) {
    return apiError(error);
  }
}
