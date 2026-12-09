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
    expect(rec.contractualAdjustment).toBe("240.53");
    expect(rec.patientResponsibility).toBe("0.00");
    expect(rec.deniedAmount).toBe("0.00");
    expect(rec.underpayment).toBe("0.00");
    expect(rec.unexplainedDifference).toBe("0.00");
    expect(rec.recoverableAtRisk).toBe("0.00");
    expect(totalCents(rec)).toBe(moneyToCents("1900.00"));
    expect(recoverableAtRiskCents(claim())).toBe(0);
  });

  it("detects an underpayment only when an ERA allowed amount is known", () => {
    const rec = paymentReconciliation(
      claim({ expectedAllowedAmount: "1710.00" }),
    );

    expect(rec.expectedAllowed).toBe("1710.00");
    expect(rec.contractualAdjustment).toBe("190.00");
    expect(rec.underpayment).toBe("50.53");
    expect(rec.unexplainedDifference).toBe("0.00");
    expect(rec.recoverableAtRisk).toBe("50.53");
    expect(totalCents(rec)).toBe(moneyToCents("1900.00"));
    expect(recoverableAtRiskCents(claim({ expectedAllowedAmount: "1710.00" }))).toBe(
      5053,
    );
  });

  it("treats a payment at the allowed amount as fully accounted", () => {
    const rec = paymentReconciliation(
      claim({ expectedAllowedAmount: "1659.47" }),
    );

    expect(rec.contractualAdjustment).toBe("240.53");
    expect(rec.underpayment).toBe("0.00");
    expect(rec.unexplainedDifference).toBe("0.00");
    expect(rec.recoverableAtRisk).toBe("0.00");
    expect(totalCents(rec)).toBe(moneyToCents("1900.00"));
  });

  it("does not invent a write-off when the claim was paid in full", () => {
    const rec = paymentReconciliation(
      claim({ amountBilled: "320.00", amountPaid: "320.00" }),
    );

    expect(rec.contractualAdjustment).toBe("0.00");
    expect(rec.underpayment).toBe("0.00");
    expect(rec.recoverableAtRisk).toBe("0.00");
    expect(rec.source).toBe("RECORDED_PAYMENT");
  });

  it("does not count an overpayment as at-risk revenue", () => {
    const rec = paymentReconciliation(
      claim({ amountBilled: "100.00", amountPaid: "120.00" }),
    );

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
    expect(rec.deniedAmount).toBe("175.00");
    expect(rec.underpayment).toBe("0.00");
    expect(rec.recoverableAtRisk).toBe("175.00");
    expect(totalCents(rec)).toBe(moneyToCents("175.00"));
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
});
