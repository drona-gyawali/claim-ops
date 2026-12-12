/**
 * Canonical domain values shared by the database schema, validators and UI.
 * Keeping these in one place prevents drift between Postgres enums and Zod.
 */

export const CLAIM_STATUS_VALUES = [
  "PENDING",
  "PAID",
  "DENIED",
  "CORRECTED",
  "APPEAL_IN_PROGRESS",
  "APPEAL_DENIED",
  "RESUBMITTED",
  "VOID",
] as const;

export type ClaimStatus = (typeof CLAIM_STATUS_VALUES)[number];

export const DENIAL_TYPE_VALUES = [
  "CODING_ERROR",
  "PRIOR_AUTH",
  "ELIGIBILITY",
  "TIMELY_FILING",
  "DUPLICATE",
  "NOT_COVERED",
  "MISSING_INFO",
] as const;

export type DenialType = (typeof DENIAL_TYPE_VALUES)[number];

export const INSURER_VALUES = [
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

export type Insurer = (typeof INSURER_VALUES)[number];

export const URGENCY_VALUES = ["RED", "YELLOW", "GREEN", "EXPIRED"] as const;
export type Urgency = (typeof URGENCY_VALUES)[number];

export const AI_PROVIDER_VALUES = [
  "openrouter",
  "gemini",
  "groq",
  "openai",
  "claude",
] as const;
export type AIProvider = (typeof AI_PROVIDER_VALUES)[number];

export const AI_SUGGESTION_TYPES = [
  "DENIAL_ANALYSIS",
  "APPEAL_LETTER",
  "CODE_FIX",
] as const;
export type AISuggestionType = (typeof AI_SUGGESTION_TYPES)[number];
