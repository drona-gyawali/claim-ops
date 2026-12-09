import { describe, expect, it } from "vitest";
import {
  paymentReconciliation,
  recoverableAtRiskCents,
  type ReconciliationClaim,
} from "@/lib/claims/reconciliation";
import { moneyToCents } from "@/lib/claims/money";

function claim(
  overrides: Partial<ReconciliationClaim> = {},
): ReconciliationClaim {
  return {
    status: "PAID",
    amountBilled: "1900.00",
    amountPaid: "1659.47",
    ...overrides,
  };
}

function totalCents(rec: ReturnType<typeof paymentReconciliation>): number {
  return [
    rec.contractualAdjustment,
    rec.patientResponsibility,
    rec.deniedAmount,
    rec.underpayment,
    rec.unexplainedDifference,
    rec.paid,
  ].reduce((sum, value) => sum + moneyToCents(value), 0);
}

describe("payment reconciliation", () => {
  it("treats Sristy Bhusal's unpaid difference as a contractual adjustment", () => {
    const rec = paymentReconciliation(claim());

    expect(rec.source).toBe("RECORDED_PAYMENT");
    expect(rec.expectedAllowed).toBeNull();
    expect(rec.remainingBalance).toBe("240.53");
    expect(rec.contractualAdjustment).toBe("240.53");
    expect(rec.patientResponsibility).toBe("0.00");
    expect(rec.deniedAmount).toBe("0.00");
    expect(rec.underpayment).toBe("0.00");
    expect(rec.unexplainedDifference).toBe("0.00");
    expect(rec.recoverableAtRisk).toBe("0.00");
    expect(totalCents(rec)).toBe(moneyToCents("1900.00"));
    expect(recoverableAtRiskCents(claim())).toBe(0);
  });

  it("uses a saved manual classification and computes the unexplained remainder", () => {
    const rec = paymentReconciliation(
      claim({
        reconciliationSource: "MANUAL",
        reconciliationContractualAdjustment: "100.00",
        reconciliationPatientResponsibility: "40.00",
        reconciliationDeniedAmount: "50.00",
        reconciliationUnderpayment: "30.00",
        reconciliationReviewedBy: "Adi · Billing",
        reconciliationReviewedAt: "2026-12-09T10:00:00.000Z",
        reconciliationNote: "Checked against the ERA 835.",
      }),
    );

    expect(rec.source).toBe("MANUAL");
    expect(rec.remainingBalance).toBe("240.53");
    expect(rec.contractualAdjustment).toBe("100.00");
    expect(rec.patientResponsibility).toBe("40.00");
    expect(rec.deniedAmount).toBe("50.00");
    expect(rec.underpayment).toBe("30.00");
    expect(rec.unexplainedDifference).toBe("20.53");
    expect(rec.classifiedTotal).toBe("220.00");
    expect(rec.recoverableAtRisk).toBe("100.53");
    expect(rec.reviewedBy).toBe("Adi · Billing");
    expect(rec.reviewedAt).toBe("2026-12-09T10:00:00.000Z");
    expect(rec.note).toBe("Checked against the ERA 835.");
    expect(totalCents(rec)).toBe(moneyToCents("1900.00"));
  });

  it("treats a fully classified ERA 835 payment as settled", () => {
    const rec = paymentReconciliation(
      claim({
        reconciliationSource: "ERA_835",
        reconciliationContractualAdjustment: "190.00",
        reconciliationPatientResponsibility: "50.53",
        reconciliationDeniedAmount: "0.00",
        reconciliationUnderpayment: "0.00",
        reconciliationExpectedAllowed: "1710.00",
        reconciliationReviewedBy: "ERA 835",
      }),
    );

    expect(rec.source).toBe("ERA_835");
    expect(rec.expectedAllowed).toBe("1710.00");
    expect(rec.unexplainedDifference).toBe("0.00");
    expect(rec.recoverableAtRisk).toBe("0.00");
    expect(totalCents(rec)).toBe(moneyToCents("1900.00"));
  });

  it("counts a manually classified denied amount as recoverable", () => {
    const rec = paymentReconciliation(
      claim({
        reconciliationSource: "MANUAL",
        reconciliationContractualAdjustment: "100.00",
        reconciliationPatientResponsibility: "0.00",
        reconciliationDeniedAmount: "140.53",
        reconciliationUnderpayment: "0.00",
      }),
    );

    expect(rec.deniedAmount).toBe("140.53");
    expect(rec.recoverableAtRisk).toBe("140.53");
  });

  it("flags a classification that exceeds the remaining balance", () => {
    const rec = paymentReconciliation(
      claim({
        reconciliationSource: "MANUAL",
        reconciliationContractualAdjustment: "200.00",
        reconciliationPatientResponsibility: "100.00",
        reconciliationDeniedAmount: "0.00",
        reconciliationUnderpayment: "0.00",
      }),
    );

    expect(rec.unexplainedDifference).toBe("0.00");
    expect(rec.note).toMatch(/above the remaining balance/i);
  });

  it("does not invent a write-off when the claim was paid in full", () => {
    const rec = paymentReconciliation(
      claim({ amountBilled: "320.00", amountPaid: "320.00" }),
    );

    expect(rec.remainingBalance).toBe("0.00");
    expect(rec.contractualAdjustment).toBe("0.00");
    expect(rec.underpayment).toBe("0.00");
    expect(rec.recoverableAtRisk).toBe("0.00");
    expect(rec.source).toBe("RECORDED_PAYMENT");
  });

  it("does not count an overpayment as at-risk revenue", () => {
    const rec = paymentReconciliation(
      claim({ amountBilled: "100.00", amountPaid: "120.00" }),
    );

    expect(rec.remainingBalance).toBe("0.00");
    expect(rec.contractualAdjustment).toBe("0.00");
    expect(rec.recoverableAtRisk).toBe("0.00");
    expect(rec.note).toMatch(/exceeds the billed amount/i);
  });

  it("keeps an open denial balance recoverable while the claim is actionable", () => {
    const rec = paymentReconciliation(
      claim({
        status: "DENIED",
        amountBilled: "175.00",
        amountPaid: "0.00",
      }),
    );

    expect(rec.source).toBe("OPEN_BALANCE");
    expect(rec.remainingBalance).toBe("175.00");
    expect(rec.deniedAmount).toBe("175.00");
    expect(rec.underpayment).toBe("0.00");
    expect(rec.recoverableAtRisk).toBe("175.00");
    expect(totalCents(rec)).toBe(moneyToCents("175.00"));
  });

  it("ignores a stale paid-claim classification after the status changes", () => {
    const rec = paymentReconciliation(
      claim({
        status: "DENIED",
        amountPaid: "0.00",
        reconciliationSource: "MANUAL",
        reconciliationContractualAdjustment: "1900.00",
        reconciliationPatientResponsibility: "0.00",
        reconciliationDeniedAmount: "0.00",
        reconciliationUnderpayment: "0.00",
      }),
    );

    expect(rec.source).toBe("OPEN_BALANCE");
    expect(rec.recoverableAtRisk).toBe("1900.00");
  });

  it("marks an appeal-denied balance unrecovered, not recoverable", () => {
    const rec = paymentReconciliation(
      claim({
        status: "APPEAL_DENIED",
        amountBilled: "175.00",
        amountPaid: "0.00",
      }),
    );

    expect(rec.deniedAmount).toBe("175.00");
    expect(rec.recoverableAtRisk).toBe("0.00");
    expect(rec.note).toMatch(/unrecovered/i);
  });

  it("excludes a voided duplicate from recoverable revenue", () => {
    const rec = paymentReconciliation(
      claim({
        status: "VOID",
        amountBilled: "135.00",
        amountPaid: "0.00",
      }),
    );

    expect(rec.deniedAmount).toBe("135.00");
    expect(rec.recoverableAtRisk).toBe("0.00");
    expect(rec.note).toMatch(/voided as a duplicate/i);
  });
});
