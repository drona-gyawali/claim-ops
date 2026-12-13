import { describe, expect, it } from "vitest";
import {
  fallbackAppealLetter,
  fallbackCodeFix,
  fallbackDenialAnalysis,
} from "@/lib/ai/fallbacks";
import { buildClaimFingerprint } from "@/lib/ai/fingerprint";
import { denialAnalysisSchema } from "@/lib/validators/ai";
import { makeClaim, makeDeniedClaim } from "../fixtures/claim";

describe("fallbackDenialAnalysis", () => {
  it("returns schema-valid structured output with official links", () => {
    const analysis = fallbackDenialAnalysis(makeDeniedClaim());
    const parsed = denialAnalysisSchema.safeParse(analysis);
    expect(parsed.success).toBe(true);
    expect(analysis.denialType).toBe("PRIOR_AUTH");
    expect(analysis.recommendedActions.length).toBeGreaterThan(0);
    expect(analysis.requiredDocuments).toContain(
      "Authorization request and payer response",
    );
    expect(analysis.officialLinks.length).toBeGreaterThan(0);
    expect(
      analysis.officialLinks.every((link) =>
        link.url.startsWith("https://"),
      ),
    ).toBe(true);
    expect(analysis.uncertainties.length).toBeGreaterThan(0);
  });

  it("classifies a coding denial and includes correction guidance", () => {
    const claim = makeDeniedClaim({
      denialType: null,
      denialReason: "Missing modifier for telehealth",
      denialCode: null,
    });
    const analysis = fallbackDenialAnalysis(claim);
    expect(analysis.denialType).toBe("CODING_ERROR");
    expect(analysis.successChance).toBe("HIGH");
  });
});

describe("fallbackCodeFix", () => {
  it("detects a missing telehealth modifier and place of service", () => {
    const claim = makeDeniedClaim({
      serviceType: "Individual Therapy 60 min (Telehealth)",
      cptModifier: null,
      placeOfService: "11",
      denialType: "CODING_ERROR",
      denialCode: "CO-4",
      denialReason: "Missing modifier for telehealth",
    });
    const fix = fallbackCodeFix(claim);
    expect(fix.isCodeFix).toBe(true);
    expect(fix.updatedCptModifier).toBe("95");
    expect(fix.updatedPlaceOfService).toBe("02");
    expect(fix.confidence).toBe("HIGH");
  });

  it("does not auto-fix a prior-auth denial", () => {
    const fix = fallbackCodeFix(makeDeniedClaim());
    expect(fix.isCodeFix).toBe(false);
    expect(fix.updatedCptModifier).toBeNull();
    expect(fix.confidence).toBe("LOW");
  });

  it("points missing-information denials at the correction workflow", () => {
    const fix = fallbackCodeFix(
      makeDeniedClaim({
        denialType: "MISSING_INFO",
        denialCode: "CO-16",
        denialReason: "Missing member ID on claim",
      }),
    );
    expect(fix.isCodeFix).toBe(false);
    expect(fix.fixDescription).toMatch(/correction workflow/i);
  });

  it("does not invent a fix when no rule matches", () => {
    const claim = makeDeniedClaim({
      serviceType: "Office Visit Moderate Complexity",
      cptModifier: null,
      denialType: "CODING_ERROR",
      denialCode: "CO-11",
      denialReason: "Diagnosis inconsistent with procedure",
    });
    const fix = fallbackCodeFix(claim);
    expect(fix.isCodeFix).toBe(false);
  });
});

describe("fallbackAppealLetter", () => {
  it("is a complete letter with claim facts and no signature placeholder", () => {
    const claim = makeDeniedClaim();
    const letter = fallbackAppealLetter(claim);
    expect(letter).toContain(claim.patientName);
    expect(letter).toContain(claim.insurerLabel);
    expect(letter).toContain(claim.denialReason as string);
    expect(letter).toContain(claim.diagnosisLabel);
    expect(letter.length).toBeGreaterThan(200);
    expect(letter.split(/\s+/).length).toBeLessThan(320);
    expect(letter).not.toContain("[Signature]");
  });
});

describe("buildClaimFingerprint", () => {
  it("is stable for identical claims and extras", () => {
    const claim = makeClaim();
    expect(buildClaimFingerprint(claim)).toBe(buildClaimFingerprint(claim));
    expect(buildClaimFingerprint(claim, { today: "2026-12-07" })).toBe(
      buildClaimFingerprint(claim, { today: "2026-12-07" }),
    );
  });

  it("changes when prompt-relevant claim data changes", () => {
    const claim = makeClaim();
    expect(buildClaimFingerprint(claim)).not.toBe(
      buildClaimFingerprint({ ...claim, denialReason: "New reason" }),
    );
  });

  it("changes when extra inputs change", () => {
    const claim = makeClaim();
    expect(
      buildClaimFingerprint(claim, { today: "2026-12-07" }),
    ).not.toBe(buildClaimFingerprint(claim, { today: "2026-12-08" }));
  });

  it("is insensitive to irrelevant runtime timestamps", () => {
    const claim = makeClaim();
    expect(buildClaimFingerprint(claim)).toBe(
      buildClaimFingerprint({
        ...claim,
        updatedAt: new Date("2030-01-01T00:00:00.000Z"),
      }),
    );
  });
});
