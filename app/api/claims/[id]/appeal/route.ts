import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import {
  apiError,
  conflict,
  notFound,
  readJson,
  requestActor,
} from "@/lib/api/errors";
import { enrichClaim } from "@/lib/claims/service";
import { db } from "@/lib/db";
import { claimAuditLog, claims, type NewClaim } from "@/lib/db/schema";
import { denialDeadlineSnapshot } from "@/lib/insurance/deadline-snapshot";
import { daysUntil } from "@/lib/insurance/rules";
import { appealSchema, claimIdSchema } from "@/lib/validators/claim";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const parsedId = claimIdSchema.safeParse((await context.params).id);
    if (!parsedId.success) throw notFound("Claim not found");

    const body = await readJson(request);
    const parsed = appealSchema.safeParse(body);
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

      if (claim.status === "APPEAL_IN_PROGRESS") {
        throw conflict("An appeal is already in progress for this claim.");
      }
      if (claim.status !== "DENIED") {
        throw conflict(
          `Only DENIED claims can be appealed. This claim is ${claim.status}.`,
        );
      }

      const updates: Partial<NewClaim> = {
        status: "APPEAL_IN_PROGRESS",
        appealSubmittedAt: new Date(),
        updatedAt: new Date(),
      };

      // Legacy/partial records: derive the appeal deadline if it is missing.
      let appealDeadline = claim.appealDeadline;
      if (!appealDeadline && claim.denialDate) {
        const snapshot = denialDeadlineSnapshot(
          claim.insurer,
          claim.denialDate,
        );
        appealDeadline = snapshot.appealDeadline;
        Object.assign(updates, snapshot);
      }

      const [appealed] = await tx
        .update(claims)
        .set(updates)
        .where(eq(claims.id, claim.id))
        .returning();

      await tx.insert(claimAuditLog).values({
        claimId: claim.id,
        action: "APPEAL_SUBMITTED",
        fromStatus: claim.status,
        toStatus: "APPEAL_IN_PROGRESS",
        note: parsed.data.note ?? "Appeal submitted",
        actor,
      });

      return appealed;
    });

    let warning: string | undefined;
    if (!updated.appealDeadline) {
      warning = "No appeal deadline is stored for this claim.";
    } else {
      try {
        const remaining = daysUntil(updated.appealDeadline);
        if (remaining < 0) {
          warning = `The appeal deadline passed ${Math.abs(remaining)} day(s) ago. The appeal may be rejected as untimely.`;
        }
      } catch {
        warning = "The stored appeal deadline is invalid.";
      }
    }

    return NextResponse.json({
      ...enrichClaim(updated),
      warning,
    });
  } catch (error) {
    return apiError(error);
  }
}
