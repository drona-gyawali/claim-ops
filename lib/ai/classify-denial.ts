import type { DenialType } from "@/lib/domain";

// Rule-based classifier — no AI needed for this.
// Maps denial codes and reason keywords to denial types.

const CODE_MAP: Record<string, DenialType> = {
  "CO-4": "CODING_ERROR",
  "CO-11": "CODING_ERROR",
  "CO-15": "PRIOR_AUTH",
  "CO-197": "PRIOR_AUTH",
  "CO-27": "ELIGIBILITY",
  "CO-31": "ELIGIBILITY",
  "CO-29": "TIMELY_FILING",
  "CO-18": "DUPLICATE",
  "CO-96": "NOT_COVERED",
  "CO-16": "MISSING_INFO",
};

const KEYWORD_MAP: Array<[RegExp, DenialType]> = [
  [/prior.?auth|authorization|pre.?approval/i, "PRIOR_AUTH"],
  [/not.?eligible|eligibility|coverage|inactive/i, "ELIGIBILITY"],
  [/timely.?filing|filing.?deadline|time.?limit|late submission/i, "TIMELY_FILING"],
  [/duplicate/i, "DUPLICATE"],
  [/not.?covered|benefit|exclusion/i, "NOT_COVERED"],
  [/modifier|place.?of.?service|\bcpt\b|\bcode\b/i, "CODING_ERROR"],
  [/missing|incomplete|invalid.?info/i, "MISSING_INFO"],
];

export function normalizeDenialCode(code: string | null): string | null {
  if (!code) return null;
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

export function classifyDenial(
  denialCode: string | null,
  denialReason: string,
): DenialType {
  const normalizedCode = normalizeDenialCode(denialCode);
  if (normalizedCode && CODE_MAP[normalizedCode]) {
    return CODE_MAP[normalizedCode];
  }
  for (const [pattern, type] of KEYWORD_MAP) {
    if (pattern.test(denialReason)) return type;
  }
  return "MISSING_INFO"; // safe fallback
}
