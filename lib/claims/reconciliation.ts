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
 * Only the underpayment and unexplained difference are recoverable revenue.
 * A contractual write-off and a patient balance must never inflate "at risk".
 *
 * The demo stores only the billed and paid amounts; the mock ERA 835 does not
 * return line-level adjustments. Without a contracted allowed amount, the
 * difference on a paid claim is therefore classified as a contractual
 * adjustment, not revenue at risk. When real ERA data is available it can pass
 * `expectedAllowedAmount` to detect an underpayment.
 */

export interface ReconciliationClaim {
  status: ClaimStatus;
  amountBilled: string;
  amountPaid: string;
  /** Contracted allowed amount from an ERA 835, when known. */
  expectedAllowedAmount?: string | null;
}

export type ReconciliationSource = "RECORDED_PAYMENT" | "OPEN_BALANCE";

export interface PaymentReconciliation {
  billed: string;
  paid: string;
  expectedAllowed: string | null;
  contractualAdjustment: string;
  patientResponsibility: string;
  deniedAmount: string;
  underpayment: string;
  unexplainedDifference: string;
  recoverableAtRisk: string;
  source: ReconciliationSource;
  note: string;
}

function money(cents: number): string {
  return centsToMoney(Math.max(cents, 0));
}

export function paymentReconciliation(
  claim: ReconciliationClaim,
): PaymentReconciliation {
  const billedCents = moneyToCents(claim.amountBilled);
  const paidCents = moneyToCents(claim.amountPaid);

  if (claim.status !== "PAID") {
    const deniedCents = Math.max(billedCents - paidCents, 0);
    const recoverableCents =
      claim.status === "APPEAL_DENIED" ? 0 : deniedCents;

    return {
      billed: money(billedCents),
      paid: money(paidCents),
      expectedAllowed: null,
      contractualAdjustment: "0.00",
      patientResponsibility: "0.00",
      deniedAmount: money(deniedCents),
      underpayment: "0.00",
      unexplainedDifference: "0.00",
      recoverableAtRisk: money(recoverableCents),
      source: "OPEN_BALANCE",
      note:
        claim.status === "APPEAL_DENIED"
          ? "The appeal is closed. This balance is unrecovered, not recoverable."
          : "Unpaid balance awaiting adjudication, correction, or appeal. No contractual adjustment is assumed.",
    };
  }

  const expectedAllowedCents =
    claim.expectedAllowedAmount != null
      ? Math.min(
          Math.max(moneyToCents(claim.expectedAllowedAmount), 0),
          billedCents,
        )
      : null;

  // Without an ERA 835 allowed amount, treat the difference as a contractual
  // adjustment. Inventing a contract rate would create a fake underpayment.
  const contractualCents =
    expectedAllowedCents !== null
      ? Math.max(billedCents - expectedAllowedCents, 0)
      : Math.max(billedCents - paidCents, 0);
  const underpaymentCents =
    expectedAllowedCents !== null
      ? Math.max(expectedAllowedCents - paidCents, 0)
      : 0;
  const unexplainedCents = Math.max(
    billedCents - contractualCents - underpaymentCents - paidCents,
    0,
  );
  const recoverableCents = underpaymentCents + unexplainedCents;

  let note: string;
  if (paidCents > billedCents) {
    note =
      "The recorded payment exceeds the billed amount. Review the ERA 835 before reconciling.";
  } else if (expectedAllowedCents !== null && underpaymentCents > 0) {
    note = `Compared with the ERA 835 allowed amount of ${money(
      expectedAllowedCents,
    )}. Confirm the underpayment before disputing it.`;
  } else if (expectedAllowedCents !== null) {
    note =
      "Compared with the ERA 835 allowed amount. No recoverable difference detected.";
  } else {
    note =
      "Based on the recorded payment. Without line-level ERA 835 adjustments, the difference is treated as a contractual adjustment, not revenue at risk.";
  }

  return {
    billed: money(billedCents),
    paid: money(paidCents),
    expectedAllowed:
      expectedAllowedCents !== null ? money(expectedAllowedCents) : null,
    contractualAdjustment: money(contractualCents),
    patientResponsibility: "0.00",
    deniedAmount: "0.00",
    underpayment: money(underpaymentCents),
    unexplainedDifference: money(unexplainedCents),
    recoverableAtRisk: money(recoverableCents),
    source: "RECORDED_PAYMENT",
    note,
  };
}

/**
 * Cents that are genuinely recoverable for a claim. For a paid claim this is
 * the underpayment plus any unexplained difference; contractual write-offs
 * and patient responsibility are excluded.
 */
export function recoverableAtRiskCents(claim: ReconciliationClaim): number {
  return moneyToCents(paymentReconciliation(claim).recoverableAtRisk);
}
