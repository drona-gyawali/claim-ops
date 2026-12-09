import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { apiError, badRequest, notFound, requestActor } from "@/lib/api/errors";
import { parseClaimId } from "@/lib/api/params";
import { classifyDenial } from "@/lib/ai/classify-denial";
import { toMoneyString } from "@/lib/claims/money";
import { db } from "@/lib/db";
import {
  claimAuditLog,
  claims,
  type NewClaim,
} from "@/lib/db/schema";
import { denialDeadlineSnapshot } from "@/lib/insurance/deadline-snapshot";
import { todayISO } from "@/lib/insurance/rules";
import { runMockInsuranceCheck } from "@/lib/insurance/mock-engine";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * POST /api/admin/claims/:id/check
 *
 * Simulates an insurance status check (ERA 835 response), persists the result,
 * and records the action in the audit log.
 */
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const id = parseClaimId((await context.params).id);
    const actor = requestActor(request);

    const result = await db.transaction(async (tx) => {
      const [claim] = await tx
        .select()
        .from(claims)
        .where(eq(claims.id, id))
        .limit(1)
        .for("update");

      if (!claim) throw notFound("Claim not found");

      if (claim.status !== "PENDING" && claim.status !== "RESUBMITTED") {
        throw badRequest("Only PENDING or RESUBMITTED claims can be checked");
      }

      const mockResult = runMockInsuranceCheck(claim);
      const today = todayISO();
      const updates: Partial<NewClaim> = { updatedAt: new Date() };

      if (mockResult.status === "PAID") {
        const paidAmount = toMoneyString(mockResult.amountPaid ?? "0");
        updates.status = "PAID";
        updates.amountPaid = paidAmount;

        const reconciliation = mockResult.reconciliation;
        const difference = (
          Number.parseFloat(claim.amountBilled) - Number.parseFloat(paidAmount)
        ).toFixed(2);

        updates.reconciliationContractualAdjustment = toMoneyString(
          reconciliation?.contractualAdjustment ?? difference,
        );
        updates.reconciliationPatientResponsibility = toMoneyString(
          reconciliation?.patientResponsibility ?? "0",
        );
        updates.reconciliationDeniedAmount = toMoneyString(
          reconciliation?.deniedAmount ?? "0",
        );
        updates.reconciliationUnderpayment = toMoneyString(
          reconciliation?.underpayment ?? "0",
        );
        updates.reconciliationExpectedAllowed =
          reconciliation?.expectedAllowed != null
            ? toMoneyString(reconciliation.expectedAllowed)
            : null;
        updates.reconciliationSource = "ERA_835";
        updates.reconciliationNote = `ERA 835: ${mockResult.note}`;
        updates.reconciliationReviewedBy = "ERA 835";
        updates.reconciliationReviewedAt = new Date();
      } else if (mockResult.status === "DENIED") {
        const denialDate = today;

        updates.status = "DENIED";
        updates.denialReason = mockResult.denialReason ?? null;
        updates.denialCode = mockResult.denialCode ?? null;
        updates.denialType = classifyDenial(
          mockResult.denialCode ?? null,
          mockResult.denialReason ?? "",
        );
        updates.denialDate = denialDate;
        Object.assign(updates, denialDeadlineSnapshot(claim.insurer, denialDate));
      }

      const [updated] = await tx
        .update(claims)
        .set(updates)
        .where(eq(claims.id, id))
        .returning();

      let note: string;
      if (mockResult.status === "PAID") {
        note = `Paid: $${mockResult.amountPaid ?? "0.00"}. Reconciliation imported: contractual $${updates.reconciliationContractualAdjustment ?? "0.00"}, patient $${updates.reconciliationPatientResponsibility ?? "0.00"}, denied $${updates.reconciliationDeniedAmount ?? "0.00"}, underpayment $${updates.reconciliationUnderpayment ?? "0.00"}.`;
      } else if (mockResult.status === "DENIED") {
        note = `Denied: ${mockResult.denialReason ?? "Unknown reason"} (${
          mockResult.denialCode ?? "no code"
        })`;
      } else {
        note = "Payer is still processing the claim.";
      }

      await tx.insert(claimAuditLog).values({
        claimId: id,
        action: "INSURANCE_STATUS_CHECKED",
        fromStatus: claim.status,
        toStatus: mockResult.status,
        note,
        actor,
      });

      return { claim: updated, mockResult };
    });

    return NextResponse.json({
      claim: result.claim,
      mockResult: result.mockResult,
      message: `Insurance responded: ${result.mockResult.status}`,
    });
  } catch (error) {
    return apiError(error);
  }
}
