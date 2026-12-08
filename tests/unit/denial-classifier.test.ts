import { describe, expect, it } from "vitest";
import {
  classifyDenial,
  normalizeDenialCode,
} from "@/lib/ai/classify-denial";

describe("classifyDenial — by denial code", () => {
  it("CO-4 → CODING_ERROR", () => {
    expect(classifyDenial("CO-4", "Invalid modifier")).toBe("CODING_ERROR");
  });

  it("CO-197 → PRIOR_AUTH", () => {
    expect(
      classifyDenial("CO-197", "Authorization required"),
    ).toBe("PRIOR_AUTH");
  });

  it("CO-29 → TIMELY_FILING", () => {
    expect(classifyDenial("CO-29", "Late submission")).toBe("TIMELY_FILING");
  });

  it("CO-18 → DUPLICATE", () => {
    expect(classifyDenial("CO-18", "Duplicate claim")).toBe("DUPLICATE");
  });

  it("normalizes lowercase and whitespace in codes", () => {
    expect(normalizeDenialCode(" co-197 ")).toBe("CO-197");
    expect(classifyDenial("co-197", "Authorization required")).toBe(
      "PRIOR_AUTH",
    );
  });
});

describe("classifyDenial — by keyword fallback", () => {
  it("detects ELIGIBILITY from reason text", () => {
    expect(
      classifyDenial(null, "Patient not eligible on date of service"),
    ).toBe("ELIGIBILITY");
  });

  it("detects CODING_ERROR from modifier mention", () => {
    expect(
      classifyDenial(null, "Missing modifier for telehealth service"),
    ).toBe("CODING_ERROR");
  });

  it("detects NOT_COVERED from benefit mention", () => {
    expect(
      classifyDenial(null, "Service not covered under plan benefits"),
    ).toBe("NOT_COVERED");
  });

  it("detects PRIOR_AUTH before generic authorization wording", () => {
    expect(
      classifyDenial(null, "Prior authorization was not obtained"),
    ).toBe("PRIOR_AUTH");
  });

  it("falls back to MISSING_INFO for unknown reason", () => {
    expect(classifyDenial(null, "Unknown error xyz")).toBe("MISSING_INFO");
  });
});
