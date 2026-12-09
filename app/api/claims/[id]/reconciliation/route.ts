import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import {
  apiError,
  badRequest,
  notFound,
  readJson,
  requestActor,
} from "@/lib/api/errors";
import { parseClaimId } from "@/lib/api/params";
import { toMoneyString, moneyToCents, centsToMoney } from "@/lib/claims/money";
import { enrichClaim } from "@/lib/claims/service";
import { db } from "@/lib/db";
import { claimAuditLog, claims, type NewClaim } from "@/lib/db/schema";
import { reconciliationUpdateSchema } from "@/lib/validators/reconciliation";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * PATCH /api/claims/:id/reconciliation
 *
 * Saves a billing review of how the unpaid amount on a paid claim is
 * classified. The unexplained remainder is calculated server-side so the
 * categories can never accidentally overstate the balance. Every change is
 * written to the claim audit log with the actor and timestamp.
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const id = parseClaimId((await context.params).id);
    const body = await readJson(request);
    const parsed = reconciliationUpdateSchema.safeParse(body);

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
        .where(eq(claims.id, id))
        .limit(1)
        .for("update");

      if (!claim) throw notFound("Claim not found");
      if (claim.status !== "PAID") {
        throw badRequest(
          "Payment reconciliation can only be reviewed for a paid claim.",
        );
      }

      const billedCents = moneyToCents(claim.amountBilled);
      const paidCents = moneyToCents(claim.amountPaid);
      const remainingCents = Math.max(billedCents - paidCents, 0);

      const contractualCents = Math.round(data.contractualAdjustment * 100);
      const patientCents = Math.round(data.patientResponsibility * 100);
      const deniedCents = Math.round(data.deniedAmount * 100);
      const underpaymentCents = Math.round(data.underpayment * 100);
      const classifiedCents =
        contractualCents + patientCents + deniedCents + underpaymentCents;

      if (classifiedCents > remainingCents) {
        throw badRequest(
          `Classification total ${centsToMoney(classifiedCents)} exceeds the remaining balance of ${centsToMoney(remainingCents)}.`,
        );
      }

      const unexplainedCents = remainingCents - classifiedCents;
      const note = data.note?.trim() || null;
      const updates: Partial<NewClaim> = {
        reconciliationContractualAdjustment: toMoneyString(
          data.contractualAdjustment,
        ),
        reconciliationPatientResponsibility: toMoneyString(
          data.patientResponsibility,
        ),
        reconciliationDeniedAmount: toMoneyString(data.deniedAmount),
        reconciliationUnderpayment: toMoneyString(data.underpayment),
        reconciliationExpectedAllowed:
          data.expectedAllowed === undefined || data.expectedAllowed === null
            ? null
            : toMoneyString(data.expectedAllowed),
        reconciliationSource: "MANUAL",
        reconciliationNote: note,
        reconciliationReviewedBy: actor,
        reconciliationReviewedAt: new Date(),
        updatedAt: new Date(),
      };

      const [claimUpdated] = await tx
        .update(claims)
        .set(updates)
        .where(eq(claims.id, id))
        .returning();

      const summary = [
        `Contractual ${centsToMoney(contractualCents)}`,
        `patient ${centsToMoney(patientCents)}`,
        `denied ${centsToMoney(deniedCents)}`,
        `underpayment ${centsToMoney(underpaymentCents)}`,
        `unexplained ${centsToMoney(unexplainedCents)}`,
      ].join(", ");

      await tx.insert(claimAuditLog).values({
        claimId: claim.id,
        action: "RECONCILIATION_UPDATED",
        fromStatus: claim.status,
        toStatus: claimUpdated.status,
        note: note ? `${summary}. ${note}` : summary,
        actor,
      });

      return claimUpdated;
    });

    return NextResponse.json(enrichClaim(updated));
  } catch (error) {
    return apiError(error);
  }
}
