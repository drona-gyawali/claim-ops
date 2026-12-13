import { describe, expect, it } from "vitest";
import { zodSchema } from "ai";
import {
  appealSchema,
  claimListQuerySchema,
  codeFixSchema,
  createClaimSchema,
  updateClaimSchema,
} from "@/lib/validators/claim";
import {
  appealLetterSchema,
  codeFixResponseSchema,
  denialAnalysisSchema,
} from "@/lib/validators/ai";
import { fallbackDenialAnalysis } from "@/lib/ai/fallbacks";
import { makeDeniedClaim } from "../fixtures/claim";

describe("createClaimSchema", () => {
  const validClaim = {
    patientName: "Maria Rodriguez",
    serviceDate: "2026-10-15",
    serviceType: "Individual Therapy 60 min",
    cptCode: "90837",
    icdCode: "F32.1",
    diagnosisLabel: "Major Depressive Disorder",
    providerName: "Dr. Sarah Mitchell",
    insurer: "TX_MEDICAID_TMHP",
    insurerLabel: "Texas Medicaid (TMHP)",
    amountBilled: 320,
  };

  it("accepts a valid claim", () => {
    expect(createClaimSchema.safeParse(validClaim).success).toBe(true);
  });

  it("accepts HCPCS-style codes", () => {
    expect(
      createClaimSchema.safeParse({ ...validClaim, cptCode: "H2014" }).success,
    ).toBe(true);
  });

  it("accepts an optional member ID", () => {
    const parsed = createClaimSchema.safeParse({
      ...validClaim,
      memberId: "  TX-123456789  ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.memberId).toBe("TX-123456789");
  });

  it("normalizes a blank member ID to null", () => {
    const parsed = createClaimSchema.safeParse({
      ...validClaim,
      memberId: "   ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.memberId).toBeNull();
  });

  it("rejects invalid CPT code", () => {
    const result = createClaimSchema.safeParse({
      ...validClaim,
      cptCode: "9083",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid ICD code", () => {
    const result = createClaimSchema.safeParse({
      ...validClaim,
      icdCode: "F321",
    });
    expect(result.success).toBe(false);
  });

  it("rejects negative amount", () => {
    const result = createClaimSchema.safeParse({
      ...validClaim,
      amountBilled: -10,
    });
    expect(result.success).toBe(false);
  });

  it("rejects unknown insurer", () => {
    const result = createClaimSchema.safeParse({
      ...validClaim,
      insurer: "FAKE_CO",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid date format", () => {
    const result = createClaimSchema.safeParse({
      ...validClaim,
      serviceDate: "10/15/2026",
    });
    expect(result.success).toBe(false);
  });

  it("rejects impossible calendar dates", () => {
    const result = createClaimSchema.safeParse({
      ...validClaim,
      serviceDate: "2026-02-30",
    });
    expect(result.success).toBe(false);
  });
});

describe("updateClaimSchema", () => {
  it("accepts a status update", () => {
    expect(updateClaimSchema.safeParse({ status: "PAID" }).success).toBe(true);
  });

  it("accepts denial metadata", () => {
    expect(
      updateClaimSchema.safeParse({
        status: "DENIED",
        denialReason: "Prior auth missing",
        denialCode: "CO-197",
        denialDate: "2026-11-20",
      }).success,
    ).toBe(true);
  });

  it("accepts numeric strings for money fields (README PATCH example)", () => {
    const parsed = updateClaimSchema.safeParse({
      status: "PAID",
      amountPaid: "320.00",
      note: "Payment received Dec 7",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.amountPaid).toBe(320);
    }
  });

  it("accepts a member ID update", () => {
    expect(
      updateClaimSchema.safeParse({ memberId: "TX-123456789" }).success,
    ).toBe(true);
  });

  it("rejects an empty update", () => {
    expect(updateClaimSchema.safeParse({}).success).toBe(false);
  });

  it("rejects invalid status", () => {
    expect(updateClaimSchema.safeParse({ status: "LOST" }).success).toBe(false);
  });

  it("rejects an impossible denial date", () => {
    expect(
      updateClaimSchema.safeParse({ denialDate: "2025-02-29" }).success,
    ).toBe(false);
  });
});

describe("codeFixSchema and appealSchema", () => {
  it("accepts modifier and place-of-service corrections", () => {
    expect(
      codeFixSchema.safeParse({
        correction: "Added modifier 95 for telehealth",
        updatedCptModifier: "95",
        updatedPlaceOfService: "02",
      }).success,
    ).toBe(true);
  });

  it("accepts a member-ID correction", () => {
    const parsed = codeFixSchema.safeParse({
      correction: "Added the member ID from the enrollment record",
      updatedMemberId: "TX-123456789",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.updatedMemberId).toBe("TX-123456789");
  });

  it("normalizes a blank member-ID correction to null", () => {
    const parsed = codeFixSchema.safeParse({
      correction: "Cleared the member ID",
      updatedMemberId: "   ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.updatedMemberId).toBeNull();
  });

  it("allows clearing fields with null", () => {
    expect(
      codeFixSchema.safeParse({
        correction: "Removed incorrect modifier",
        updatedCptModifier: null,
        updatedPlaceOfService: null,
      }).success,
    ).toBe(true);
  });

  it("rejects a too-short correction", () => {
    expect(
      codeFixSchema.safeParse({ correction: "fix" }).success,
    ).toBe(false);
  });

  it("accepts an empty appeal body", () => {
    expect(appealSchema.safeParse({}).success).toBe(true);
  });
});

describe("claimListQuerySchema", () => {
  it("applies pagination defaults", () => {
    const parsed = claimListQuerySchema.parse({});
    expect(parsed.page).toBe(1);
    expect(parsed.pageSize).toBe(20);
  });

  it("coerces page numbers and caps page size", () => {
    expect(
      claimListQuerySchema.safeParse({ page: "2", pageSize: "50" }).success,
    ).toBe(true);
    expect(
      claimListQuerySchema.safeParse({ pageSize: "500" }).success,
    ).toBe(false);
  });

  it("rejects invalid urgency", () => {
    expect(
      claimListQuerySchema.safeParse({ urgency: "BLUE" }).success,
    ).toBe(false);
  });
});

describe("AI response schemas", () => {
  it("generates a JSON schema accepted by strict structured-output providers", () => {
    const jsonSchema = zodSchema(denialAnalysisSchema).jsonSchema as {
      properties?: Record<string, unknown>;
      required?: string[];
      [key: string]: unknown;
    };

    // OpenRouter routes to providers (Google, Meta, OpenAI strict mode) that
    // reject JSON Schema keywords unsupported by their structured outputs.
    // In particular `not` comes from Zod's .optional().nullable(), and every
    // property must be listed in `required`.
    expect(JSON.stringify(jsonSchema)).not.toContain('"not"');
    expect(JSON.stringify(jsonSchema)).not.toContain('"default"');
    expect(new Set(jsonSchema.required)).toEqual(
      new Set(Object.keys(jsonSchema.properties ?? {})),
    );
  });

  it("validates the deterministic denial analysis", () => {
    const analysis = fallbackDenialAnalysis(makeDeniedClaim());
    const parsed = denialAnalysisSchema.safeParse(analysis);
    expect(parsed.success).toBe(true);
  });

  it("rejects non-https official links", () => {
    const analysis = fallbackDenialAnalysis(makeDeniedClaim());
    const parsed = denialAnalysisSchema.safeParse({
      ...analysis,
      officialLinks: [{ label: "Fake", url: "http://example.com" }],
    });
    expect(parsed.success).toBe(false);
  });

  it("validates appeal letters", () => {
    expect(
      appealLetterSchema.safeParse({ letter: "x".repeat(100) }).success,
    ).toBe(true);
    expect(
      appealLetterSchema.safeParse({ letter: "too short" }).success,
    ).toBe(false);
  });

  it("validates code-fix responses", () => {
    expect(
      codeFixResponseSchema.safeParse({
        isCodeFix: true,
        fixDescription: "Add modifier 95",
        updatedCptModifier: "95",
        updatedPlaceOfService: "02",
        confidence: "HIGH",
      }).success,
    ).toBe(true);
    expect(
      codeFixResponseSchema.safeParse({
        isCodeFix: true,
        fixDescription: "Add modifier 95",
        updatedCptModifier: "TOOLONG",
        updatedPlaceOfService: null,
        confidence: "HIGH",
      }).success,
    ).toBe(false);
  });
});
