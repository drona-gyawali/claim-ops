import { describe, expect, it } from "vitest";
import {
  INSURANCE_RULES,
  addDaysToISODate,
  computeAppealDeadline,
  computeCorrectionDeadline,
  computeFilingDeadline,
  daysUntil,
  getApplicableDeadlines,
  getClaimUrgency,
  getPrimaryDeadline,
  isValidISODate,
  todayISO,
  urgencyLevel,
} from "@/lib/insurance/rules";
import type { Insurer } from "@/lib/domain";
import { makeClaim, makeDeniedClaim } from "../fixtures/claim";

describe("computeFilingDeadline", () => {
  it("Texas Medicaid: 95 days from service date", () => {
    const deadline = computeFilingDeadline("2026-10-01", "TX_MEDICAID_TMHP");
    expect(deadline.toISOString().split("T")[0]).toBe("2027-01-04");
  });

  it("Medicare: 365 days from service date", () => {
    const deadline = computeFilingDeadline("2026-01-01", "MEDICARE");
    expect(deadline.toISOString().split("T")[0]).toBe("2027-01-01");
  });

  it("UnitedHealthcare: 90 days from service date", () => {
    const deadline = computeFilingDeadline(
      "2026-10-01",
      "UNITEDHEALTHCARE",
    );
    expect(deadline.toISOString().split("T")[0]).toBe("2026-12-30");
  });

  it("throws for unknown insurer", () => {
    expect(() => computeFilingDeadline("2026-10-01", "UNKNOWN")).toThrow();
  });

  it("throws for invalid calendar dates", () => {
    expect(() =>
      computeFilingDeadline("2026-02-30", "TX_MEDICAID_TMHP"),
    ).toThrow();
  });
});

describe("computeAppealDeadline", () => {
  it("TX Medicaid: 120 days from denial", () => {
    const deadline = computeAppealDeadline("2026-11-20", "TX_MEDICAID_TMHP");
    expect(deadline.toISOString().split("T")[0]).toBe("2027-03-20");
  });

  it("Cigna: 180 days from denial", () => {
    const deadline = computeAppealDeadline("2026-11-01", "CIGNA");
    expect(deadline.toISOString().split("T")[0]).toBe("2027-04-30");
  });
});

describe("computeCorrectionDeadline", () => {
  it("UnitedHealthcare: 180 days from denial", () => {
    const deadline = computeCorrectionDeadline(
      "2026-11-01",
      "UNITEDHEALTHCARE",
    );
    expect(deadline.toISOString().split("T")[0]).toBe("2027-04-30");
  });
});

describe("date helpers", () => {
  it("accepts real calendar dates", () => {
    expect(isValidISODate("2024-02-29")).toBe(true);
    expect(isValidISODate("2026-02-29")).toBe(false);
    expect(isValidISODate("2026-13-01")).toBe(false);
    expect(isValidISODate("10/15/2026")).toBe(false);
  });

  it("adds days without timezone drift", () => {
    expect(addDaysToISODate("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysToISODate("2024-02-28", 1)).toBe("2024-02-29");
  });

  it("day counts are calendar-day based", () => {
    expect(daysUntil(todayISO())).toBe(0);
    expect(daysUntil(addDaysToISODate(todayISO(), 1))).toBe(1);
    expect(daysUntil(addDaysToISODate(todayISO(), -1))).toBe(-1);
  });
});

describe("urgencyLevel", () => {
  it("returns RED for <= 10 days", () => {
    expect(urgencyLevel(5)).toBe("RED");
    expect(urgencyLevel(10)).toBe("RED");
  });

  it("returns YELLOW for 11–20 days", () => {
    expect(urgencyLevel(11)).toBe("YELLOW");
    expect(urgencyLevel(20)).toBe("YELLOW");
  });

  it("returns GREEN for > 20 days", () => {
    expect(urgencyLevel(21)).toBe("GREEN");
    expect(urgencyLevel(100)).toBe("GREEN");
  });

  it("returns EXPIRED for negative days", () => {
    expect(urgencyLevel(-1)).toBe("EXPIRED");
  });
});

describe("applicable deadlines", () => {
  it("uses the filing deadline for pending claims", () => {
    const claim = makeClaim();
    const deadlines = getApplicableDeadlines(claim);
    expect(deadlines).toHaveLength(1);
    expect(deadlines[0].kind).toBe("FILING");
    expect(getClaimUrgency(claim)).toBe(
      urgencyLevel(daysUntil(claim.filingDeadline)),
    );
  });

  it("uses the appeal deadline for a non-coding denial", () => {
    const claim = makeDeniedClaim();
    const deadlines = getApplicableDeadlines(claim);
    expect(deadlines.map((deadline) => deadline.kind)).toEqual(["APPEAL"]);
    expect(deadlines[0].date).toBe(claim.appealDeadline);
  });

  it("includes the correction clock for coding-error denials", () => {
    const claim = makeDeniedClaim({
      insurer: "AETNA",
      insurerLabel: INSURANCE_RULES.AETNA.label,
      denialType: "CODING_ERROR",
      denialReason: "Missing modifier",
      denialCode: "CO-4",
      denialDate: "2026-11-01",
      ...(() => {
        const deadline = computeCorrectionDeadline("2026-11-01", "AETNA");
        return { correctionDeadline: deadline.toISOString().split("T")[0] };
      })(),
      appealDeadline: addDaysToISODate("2026-11-01", 180),
    });

    const deadlines = getApplicableDeadlines(claim);
    expect(deadlines.map((deadline) => deadline.kind)).toEqual([
      "CORRECTION",
      "APPEAL",
    ]);
    expect(deadlines[0].date < deadlines[1].date).toBe(true);

    // Urgency must come from the earliest applicable clock, not always the
    // appeal clock.
    expect(getClaimUrgency(claim)).toBe(
      urgencyLevel(daysUntil(claim.correctionDeadline as string)),
    );
    expect(getPrimaryDeadline(claim)?.kind).toBe("CORRECTION");
  });

  it("ignores deadlines for terminal statuses", () => {
    expect(getApplicableDeadlines(makeClaim({ status: "PAID" }))).toEqual([]);
    expect(
      getApplicableDeadlines(makeClaim({ status: "APPEAL_DENIED" })),
    ).toEqual([]);
    expect(getApplicableDeadlines(makeClaim({ status: "RESUBMITTED" }))).toEqual(
      [],
    );
    expect(getApplicableDeadlines(makeClaim({ status: "VOID" }))).toEqual([]);
  });

  it("falls back to the filing deadline when a denial has no appeal date", () => {
    const claim = makeClaim({ status: "DENIED", appealDeadline: null });
    const deadlines = getApplicableDeadlines(claim);
    expect(deadlines.map((deadline) => deadline.kind)).toEqual(["FILING"]);
  });
});

describe("INSURANCE_RULES completeness", () => {
  const requiredPayers = [
    "TX_MEDICAID_TMHP",
    "TX_MEDICAID_SUPERIOR",
    "TX_MEDICAID_MOLINA",
    "TX_MEDICAID_BCBSTX",
    "MEDICARE",
    "BCBSTX_COMMERCIAL",
    "UNITEDHEALTHCARE",
    "AETNA",
    "CIGNA",
  ] as const;

  requiredPayers.forEach((payer) => {
    it(`${payer} has all required fields`, () => {
      const rule = INSURANCE_RULES[payer];
      expect(rule).toBeDefined();
      expect(rule.filingDeadlineDays).toBeGreaterThan(0);
      expect(rule.correctedClaimDays).toBeGreaterThan(0);
      expect(rule.appealDeadlineDays).toBeGreaterThan(0);
      expect(rule.portalUrl).toMatch(/^https:\/\//);
      expect(rule.filingDeadlineSourceUrl).toMatch(/^https:\/\//);
      expect(rule.appealDeadlineSourceUrl).toMatch(/^https:\/\//);
      expect(isValidISODate(rule.lastVerified)).toBe(true);
      expect(rule.payerNote).toBeTruthy();
    });
  });

  it("covers every insurer domain value", () => {
    const domainPayers: Insurer[] = [...requiredPayers];
    expect(Object.keys(INSURANCE_RULES).sort()).toEqual(
      domainPayers.sort(),
    );
  });
});
