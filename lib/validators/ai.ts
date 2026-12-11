import { z } from "zod";
import { DENIAL_TYPE_VALUES } from "@/lib/domain";

const httpsUrl = z
  .string()
  .url()
  .refine((value) => value.startsWith("https://"), {
    message: "Official links must use https://",
  });

const shortText = z.string().trim().min(1).max(300);

export const AI_DISCLAIMER =
  "AI-assisted guidance only. Verify payer rules and clinical documentation before submitting or appealing a claim.";

// NOTE: Use .nullable() instead of .optional().nullable() for fields that are
// sent to structured-output providers. Combining .optional() with .nullable()
// makes Zod emit a JSON Schema `not` keyword for the undefined branch, which
// OpenRouter-provided models (Google, Meta, ...) reject with a 400 error.
export const officialLinkSchema = z.object({
  label: shortText,
  url: httpsUrl,
  lastVerified: z.string().max(10).nullable(),
});

export const evidenceItemSchema = z.object({
  label: shortText,
  value: z.string().trim().max(1000),
  source: z.string().trim().max(300).nullable(),
});

export const recommendedActionSchema = z.object({
  action: shortText,
  details: z.string().trim().max(1000).nullable(),
  requiresHumanReview: z.boolean(),
});

/**
 * Structured denial analysis. This schema is both the AI output contract and
 * the validation gate before a result is cached or returned to a client.
 */
export const denialAnalysisSchema = z.object({
  denialReason: z.string().trim().min(3).max(500),
  denialType: z.enum(DENIAL_TYPE_VALUES),
  explanation: z.string().trim().min(20).max(2000),
  evidence: z.array(evidenceItemSchema).min(1).max(12),
  recommendedActions: z.array(recommendedActionSchema).min(1).max(10),
  requiredDocuments: z.array(z.string().trim().max(300)).max(20),
  officialLinks: z.array(officialLinkSchema).max(20),
  successChance: z.enum(["HIGH", "MEDIUM", "LOW"]),
  successReason: z.string().trim().min(5).max(500),
  uncertainties: z.array(z.string().trim().max(500)).max(20),
  disclaimer: z.string().trim().max(1000),
});

export const appealLetterSchema = z.object({
  letter: z.string().trim().min(80).max(8000),
});

export const codeFixResponseSchema = z.object({
  isCodeFix: z.boolean(),
  fixDescription: z.string().trim().min(5).max(1000),
  updatedCptModifier: z.string().trim().max(2).nullable(),
  updatedPlaceOfService: z.string().trim().max(2).nullable(),
  confidence: z.enum(["HIGH", "MEDIUM", "LOW"]),
});

export type DenialAnalysis = z.infer<typeof denialAnalysisSchema>;
export type AppealLetter = z.infer<typeof appealLetterSchema>;
export type CodeFixResponse = z.infer<typeof codeFixResponseSchema>;
