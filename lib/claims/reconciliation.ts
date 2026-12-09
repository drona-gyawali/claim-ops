import type { ClaimStatus } from "@/lib/domain";
import { centsToMoney, moneyToCents } from "@/lib/claims/money";

/**
 * Payment reconciliation separates the amount a payer did not pay into
 * categories that are *not* interchangeable:
 *
 *   billed = contractual adjustment
 *          + patient responsibility
 *          + denied amount
 *          + underpayment
 *          + unexplained difference
 *          + paid
 *
 * Only the denied amount, underpayment and unexplained difference are
 * recoverable revenue. Contractual write-offs and patient balances never
 * inflate "at risk".
 *
 * A claim can carry a persisted classification from an ERA 835 response or a
 * manual billing review. Claims without one fall back to the recorded payment:
 * the unpaid difference is treated as a contractual adjustment, never as lost
 * revenue. This avoids inventing a contract rate that the app does not know.
 */

export type ReconciliationSource =
  | "ERA_835"
  | "MANUAL"
  | "RECORDED_PAYMENT"
  | "OPEN_BALANCE";

export interface ReconciliationClaim {
  status: ClaimStatus;
  amountBilled: string;
  amountPaid: string;
  reconciliationContractualAdjustment?: string | null;
  reconciliationPatientResponsibility?: string | null;
  reconciliationDeniedAmount?: string | null;
  reconciliationUnderpayment?: string | null;
  reconciliationExpectedAllowed?: string | null;
  reconciliationSource?: string | null;
  reconciliationNote?: string | null;
  reconciliationReviewedBy?: string | null;
  reconciliationReviewedAt?: string | Date | null;
}

export interface PaymentReconciliation {
  billed: string;
  paid: string;
  remainingBalance: string;
  expectedAllowed: string | null;
  contractualAdjustment: string;
  patientResponsibility: string;
  deniedAmount: string;
  underpayment: string;
  unexplainedDifference: string;
  classifiedTotal: string;
  recoverableAtRisk: string;
  source: ReconciliationSource;
  note: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
}

function money(cents: number): string {
  return centsToMoney(Math.max(cents, 0));
}

function cents(value: string | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  return Math.max(moneyToCents(value), 0);
}

function isoDateTime(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function paymentReconciliation(
  claim: ReconciliationClaim,
): PaymentReconciliation {
  const billedCents = moneyToCents(claim.amountBilled);
  const paidCents = moneyToCents(claim.amountPaid);
  const remainingCents = Math.max(billedCents - paidCents, 0);
  const expectedAllowed =
    claim.reconciliationExpectedAllowed != null
      ? money(cents(claim.reconciliationExpectedAllowed))
      : null;

  const explicitSource =
    claim.reconciliationSource === "ERA_835"
      ? "ERA_835"
      : claim.reconciliationSource === "MANUAL"
        ? "MANUAL"
        : null;

  if (explicitSource && claim.status === "PAID") {
    const contractualCents = cents(
      claim.reconciliationContractualAdjustment,
    );
    const patientCents = cents(claim.reconciliationPatientResponsibility);
    const deniedCents = cents(claim.reconciliationDeniedAmount);
    const underpaymentCents = cents(claim.reconciliationUnderpayment);
    const classifiedCents =
      contractualCents + patientCents + deniedCents + underpaymentCents;
    const unexplainedCents = Math.max(remainingCents - classifiedCents, 0);
    const excessCents = Math.max(classifiedCents - remainingCents, 0);
    const recoverableCents =
      deniedCents + underpaymentCents + unexplainedCents;

    const baseNote =
      claim.reconciliationNote?.trim() ||
      (explicitSource === "ERA_835"
        ? "Classified from the ERA 835 adjustment data."
        : "Classified by billing review.");
    const excessNote =
      excessCents > 0
        ? ` The classification is ${money(excessCents)} above the remaining balance; review the breakdown.`
        : "";

    return {
      billed: money(billedCents),
      paid: money(paidCents),
      remainingBalance: money(remainingCents),
      expectedAllowed,
      contractualAdjustment: money(contractualCents),
      patientResponsibility: money(patientCents),
      deniedAmount: money(deniedCents),
      underpayment: money(underpaymentCents),
      unexplainedDifference: money(unexplainedCents),
      classifiedTotal: money(classifiedCents),
      recoverableAtRisk: money(recoverableCents),
      source: explicitSource,
      note: `${baseNote}${excessNote}`,
      reviewedBy: claim.reconciliationReviewedBy ?? null,
      reviewedAt: isoDateTime(claim.reconciliationReviewedAt),
    };
  }

  if (claim.status !== "PAID") {
    const deniedCents = remainingCents;
    const voided = claim.status === "VOID";
    const recoverableCents =
      claim.status === "APPEAL_DENIED" || voided ? 0 : deniedCents;

    return {
      billed: money(billedCents),
      paid: money(paidCents),
      remainingBalance: money(remainingCents),
      expectedAllowed,
      contractualAdjustment: "0.00",
      patientResponsibility: "0.00",
      deniedAmount: money(deniedCents),
      underpayment: "0.00",
      unexplainedDifference: "0.00",
      classifiedTotal: money(deniedCents),
      recoverableAtRisk: money(recoverableCents),
      source: "OPEN_BALANCE",
      note: voided
        ? "This claim was voided as a duplicate. Its balance is not recoverable here; work the original claim."
        : claim.status === "APPEAL_DENIED"
          ? "The appeal is closed. This balance is unrecovered, not recoverable."
          : "Unpaid balance awaiting adjudication, correction, or appeal. No contractual adjustment is assumed.",
      reviewedBy: null,
      reviewedAt: null,
    };
  }

  const contractualCents = remainingCents;

  return {
    billed: money(billedCents),
    paid: money(paidCents),
    remainingBalance: money(remainingCents),
    expectedAllowed,
    contractualAdjustment: money(contractualCents),
    patientResponsibility: "0.00",
    deniedAmount: "0.00",
    underpayment: "0.00",
    unexplainedDifference: "0.00",
    classifiedTotal: money(contractualCents),
    recoverableAtRisk: "0.00",
    source: "RECORDED_PAYMENT",
    note:
      paidCents > billedCents
        ? "The recorded payment exceeds the billed amount. Review the ERA 835 before reconciling."
        : "Based on the recorded payment. Without line-level ERA 835 adjustments, the difference is treated as a contractual adjustment, not revenue at risk.",
    reviewedBy: null,
    reviewedAt: null,
  };
}

/**
 * Cents that are genuinely recoverable for a claim. For a paid claim this is
 * the denied amount, underpayment and unexplained difference; contractual
 * write-offs and patient responsibility are excluded.
 */
export function recoverableAtRiskCents(claim: ReconciliationClaim): number {
  return moneyToCents(paymentReconciliation(claim).recoverableAtRisk);
}
