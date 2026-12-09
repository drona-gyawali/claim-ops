import { describe, expect, it } from "vitest";
import type { Claim } from "@/lib/db/schema";
import {
  PAYER_DENIAL_SCENARIOS,
  runMockInsuranceCheck,
} from "@/lib/insurance/mock-engine";
import { makeClaim } from "../fixtures/claim";

/** Deterministic replacement for Math.random. */
function sequence(...values: number[]): () => number {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)];
}

describe("runMockInsuranceCheck", () => {
  it("returns PAID when the first roll is below 0.50", () => {
    const result = runMockInsuranceCheck(
      makeClaim(),
      sequence(0.1, 0.1),
    );

    expect(result.status).toBe("PAID");
    expect(result.amountPaid).toBe("260.80");
    expect(Number.parseFloat(result.amountPaid!)).toBeGreaterThan(0);
    expect(Number.parseFloat(result.amountPaid!)).toBeLessThanOrEqual(320);
    expect(result.paidDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(result.note).toContain("82%");
    expect(result.reconciliation).toEqual({
      contractualAdjustment: "59.20",
      patientResponsibility: "0.00",
      deniedAmount: "0.00",
      underpayment: "0.00",
      expectedAllowed: "260.80",
    });
  });

  it("returns PENDING when the roll is between 0.50 and 0.60", () => {
    const result = runMockInsuranceCheck(makeClaim(), sequence(0.55));

    expect(result.status).toBe("PENDING");
    expect(result.note).toContain("still being processed");
  });

  it("returns DENIED with a payer-specific reason and code", () => {
    const result = runMockInsuranceCheck(
      makeClaim(),
      sequence(0.9, 0.01),
    );

    expect(result.status).toBe("DENIED");
    expect(result.denialReason).toBe("Prior Authorization Not Obtained");
    expect(result.denialCode).toBe("CO-197");
    expect(result.note).toContain("Texas Medicaid (TMHP)");
  });

  it("uses payer-specific denial scenarios", () => {
    const result = runMockInsuranceCheck(
      makeClaim({ insurer: "TX_MEDICAID_SUPERIOR" }),
      sequence(0.9, 0.99),
    );

    expect(result.status).toBe("DENIED");
    expect(result.denialCode).toBe("CO-18");
    expect(result.denialReason).toBe("Duplicate Claim Submitted");
    expect(result.note).toContain("Superior HealthPlan");
  });

  it("only returns statuses the API understands", () => {
    for (let i = 0; i < 25; i += 1) {
      const result = runMockInsuranceCheck(makeClaim());
      expect(["PAID", "DENIED", "PENDING"]).toContain(result.status);
    }
  });

  it("falls back gracefully for an unknown payer", () => {
    const unknownPayerClaim: Claim = {
      ...makeClaim(),
      insurer: "UNKNOWN" as Claim["insurer"],
      insurerLabel: "Unknown Payer",
    };

    expect(() =>
      runMockInsuranceCheck(unknownPayerClaim, sequence(0.9, 0.5)),
    ).not.toThrow();

    const result = runMockInsuranceCheck(
      unknownPayerClaim,
      sequence(0.9, 0.5),
    );
    expect(result.status).toBe("DENIED");
    expect(
      PAYER_DENIAL_SCENARIOS.TX_MEDICAID_TMHP.map((item) => item.code),
    ).toContain(result.denialCode);
  });
});
