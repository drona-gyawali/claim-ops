import { z } from "zod";
import {
  AI_PROVIDER_VALUES,
  CLAIM_STATUS_VALUES,
  DENIAL_TYPE_VALUES,
  INSURER_VALUES,
  URGENCY_VALUES,
} from "@/lib/domain";
import { isValidISODate } from "@/lib/insurance/rules";

// ISO date string that is also a real calendar date (rejects 2026-02-30).
export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD")
  .refine(isValidISODate, "Must be a real calendar date");

const money = z.preprocess(
  (value) => {
    if (
      typeof value === "string" &&
      value.trim() !== "" &&
      Number.isFinite(Number(value))
    ) {
      return Number(value);
    }
    return value;
  },
  z.number().finite().max(9_999_999.99, "Amount is too large"),
);

const positiveMoney = money.refine(
  (value) => value > 0,
  "Amount must be greater than zero",
);

const nonnegativeMoney = money.refine(
  (value) => value >= 0,
  "Amount must not be negative",
);

const memberIdField = z
  .string()
  .trim()
  .max(50, "Member ID is too long")
  .transform((value) => (value === "" ? null : value));

// ─── Create Claim ─────────────────────────────────────────────────────────────

export const createClaimSchema = z.object({
  patientName: z.string().trim().min(2).max(100),
  memberId: memberIdField.optional().nullable(),
  serviceDate: isoDate,
  serviceType: z.string().trim().min(2).max(200),
  cptCode: z
    .string()
    .trim()
    .regex(/^\d{5}$|^[A-Z]\d{4}$/, "Invalid CPT code"),
  cptModifier: z.string().trim().max(2).optional().nullable(),
  icdCode: z
    .string()
    .trim()
    .regex(/^[A-Z]\d{2}(\.\d+)?$/, "Invalid ICD-10 code"),
  diagnosisLabel: z.string().trim().min(2).max(200),
  placeOfService: z.string().trim().max(2).optional().nullable(),
  providerName: z.string().trim().min(2).max(100),
  insurer: z.enum(INSURER_VALUES),
  insurerLabel: z.string().trim().min(2).max(100),
  amountBilled: positiveMoney,
});

// ─── Update Claim (PATCH) ─────────────────────────────────────────────────────

export const updateClaimSchema = z
  .object({
    status: z.enum(CLAIM_STATUS_VALUES).optional(),
    amountPaid: nonnegativeMoney.optional(),
    memberId: memberIdField.optional().nullable(),
    denialReason: z.string().trim().max(500).optional().nullable(),
    denialCode: z.string().trim().max(20).optional().nullable(),
    denialType: z.enum(DENIAL_TYPE_VALUES).optional().nullable(),
    denialDate: isoDate.optional().nullable(),
    note: z.string().trim().max(1000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

// ─── Apply Code Fix ───────────────────────────────────────────────────────────

export const codeFixSchema = z.object({
  correction: z.string().trim().min(5).max(500),
  updatedCptModifier: z.string().trim().max(2).optional().nullable(),
  updatedPlaceOfService: z.string().trim().max(2).optional().nullable(),
  updatedMemberId: memberIdField.optional().nullable(),
});

// ─── Submit Appeal ────────────────────────────────────────────────────────────

export const appealSchema = z.object({
  note: z.string().trim().max(1000).optional(),
});

// ─── Void Duplicate ───────────────────────────────────────────────────────────

export const duplicateClaimSchema = z.object({
  note: z.string().trim().max(1000).optional(),
});

// ─── List/query params ────────────────────────────────────────────────────────

export const claimListQuerySchema = z.object({
  status: z.enum(CLAIM_STATUS_VALUES).optional(),
  insurer: z.enum(INSURER_VALUES).optional(),
  urgency: z.enum(URGENCY_VALUES).optional(),
  search: z.string().trim().min(1).max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const claimIdSchema = z.string().uuid("Invalid claim id");

// ─── AI request body ──────────────────────────────────────────────────────────

export const aiSuggestionRequestSchema = z.object({
  claimId: z.string().uuid("claimId must be a UUID"),
  provider: z.enum(AI_PROVIDER_VALUES).optional(),
  refresh: z.boolean().optional().default(false),
});

// ─── Admin: Create Claim ──────────────────────────────────────────────────────
// The admin form sends only the claim fields; the human-readable insurer label
// and filing deadline are derived server-side from payer rules.

export const adminCreateClaimSchema = createClaimSchema
  .omit({ insurerLabel: true, placeOfService: true })
  .extend({
    placeOfService: z.enum(["02", "11"]).optional(),
  });

// ─── Admin: Update Claim ──────────────────────────────────────────────────────
// Admin manual updates mirror the generic PATCH schema but enforce the workflow
// invariants: a denial needs a reason and a PAID claim needs an amount.

export const adminUpdateClaimSchema = z
  .object({
    status: z.enum(CLAIM_STATUS_VALUES).optional(),
    amountPaid: nonnegativeMoney.optional(),
    memberId: memberIdField.optional().nullable(),
    denialReason: z.string().trim().min(5).max(500).optional(),
    denialCode: z.string().trim().max(10).optional(),
    denialDate: isoDate.optional(),
    note: z.string().trim().max(1000).optional(),
  })
  .refine(
    (data) => {
      if (data.status === "DENIED") return Boolean(data.denialReason);
      return true;
    },
    {
      message: "denialReason is required when status is DENIED",
      path: ["denialReason"],
    },
  )
  .refine(
    (data) => {
      if (data.status === "PAID") return data.amountPaid !== undefined;
      return true;
    },
    {
      message: "amountPaid is required when status is PAID",
      path: ["amountPaid"],
    },
  );

// ─── Types ────────────────────────────────────────────────────────────────────

export type CreateClaimInput = z.infer<typeof createClaimSchema>;
export type AdminCreateClaimInput = z.infer<typeof adminCreateClaimSchema>;
export type UpdateClaimInput = z.infer<typeof updateClaimSchema>;
export type AdminUpdateClaimInput = z.infer<typeof adminUpdateClaimSchema>;
export type CodeFixInput = z.infer<typeof codeFixSchema>;
export type AppealInput = z.infer<typeof appealSchema>;
export type DuplicateClaimInput = z.infer<typeof duplicateClaimSchema>;
export type ClaimListQuery = z.infer<typeof claimListQuerySchema>;
export type AISuggestionRequest = z.infer<typeof aiSuggestionRequestSchema>;
