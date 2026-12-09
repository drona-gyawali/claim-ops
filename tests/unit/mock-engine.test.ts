import { describe, expect, it } from "vitest";
import type { Claim } from "@/lib/db/schema";
import {
  getApplicableDenialScenarios,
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

  it("never denies a modifier-95 POS-02 claim for a missing telehealth modifier", () => {
    // Before the claim-aware filter this roll selected CO-4.
    const result = runMockInsuranceCheck(
      makeClaim({
        insurer: "BCBSTX_COMMERCIAL",
        cptModifier: "95",
        placeOfService: "02",
      }),
      sequence(0.9, 0.99),
    );

    expect(result.status).toBe("DENIED");
    expect(result.denialCode).not.toBe("CO-4");
  });

  it("can still deny a telehealth claim that is missing the modifier", () => {
    const result = runMockInsuranceCheck(
      makeClaim({
        insurer: "BCBSTX_COMMERCIAL",
        cptModifier: null,
        placeOfService: "02",
      }),
      sequence(0.9, 0.99),
    );

    expect(result.status).toBe("DENIED");
    expect(result.denialCode).toBe("CO-4");
  });

  it("does not return a timely-filing denial while the window is open", () => {
    // This roll selected UHC CO-29 before the claim-aware filter.
    const result = runMockInsuranceCheck(
      makeClaim({
        insurer: "UNITEDHEALTHCARE",
        filingDeadline: "2999-12-31",
      }),
      sequence(0.9, 0.7),
    );

    expect(result.status).toBe("DENIED");
    expect(result.denialCode).not.toBe("CO-29");
  });

  it("can still return a timely-filing denial after the deadline", () => {
    const result = runMockInsuranceCheck(
      makeClaim({
        insurer: "UNITEDHEALTHCARE",
        filingDeadline: "2000-01-01",
      }),
      sequence(0.9, 0.9),
    );

    expect(result.status).toBe("DENIED");
    expect(result.denialCode).toBe("CO-29");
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

describe("getApplicableDenialScenarios", () => {
  const today = "2026-12-09";

  it("excludes CO-4 when the claim already has a telehealth modifier and POS", () => {
    const scenarios = getApplicableDenialScenarios(
      makeClaim({
        insurer: "BCBSTX_COMMERCIAL",
        cptModifier: "95",
        placeOfService: "02",
      }),
      today,
    );

    expect(scenarios.map((scenario) => scenario.code)).not.toContain("CO-4");
    // Filtering must preserve the configured weight of remaining scenarios.
    expect(scenarios).toContainEqual({
      reason: "Prior Authorization Not Obtained",
      code: "CO-197",
      weight: 35,
    });
  });

  it("keeps CO-4 for a telehealth claim without a telehealth modifier", () => {
    const scenarios = getApplicableDenialScenarios(
      makeClaim({
        insurer: "BCBSTX_COMMERCIAL",
        placeOfService: "02",
      }),
      today,
    );

    expect(scenarios.map((scenario) => scenario.code)).toContain("CO-4");
  });

  it("detects telehealth from the service type", () => {
    const scenarios = getApplicableDenialScenarios(
      makeClaim({
        insurer: "BCBSTX_COMMERCIAL",
        serviceType: "Telehealth psychotherapy 45 min",
      }),
      today,
    );

    expect(scenarios.map((scenario) => scenario.code)).toContain("CO-4");
  });

  it("excludes CO-4 for an in-person service", () => {
    const scenarios = getApplicableDenialScenarios(
      makeClaim({ insurer: "BCBSTX_COMMERCIAL" }),
      today,
    );

    expect(scenarios.map((scenario) => scenario.code)).not.toContain("CO-4");
  });

  it("excludes CO-29 while the filing deadline is open", () => {
    const scenarios = getApplicableDenialScenarios(
      makeClaim({
        insurer: "UNITEDHEALTHCARE",
        filingDeadline: "2027-01-13",
      }),
      today,
    );

    expect(scenarios.map((scenario) => scenario.code)).not.toContain("CO-29");
  });

  it("keeps CO-29 once the filing deadline has passed", () => {
    const scenarios = getApplicableDenialScenarios(
      makeClaim({
        insurer: "UNITEDHEALTHCARE",
        filingDeadline: "2026-12-08",
      }),
      today,
    );

    expect(scenarios.map((scenario) => scenario.code)).toContain("CO-29");
  });
});
