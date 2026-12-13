import {
  pgTable,
  text,
  numeric,
  timestamp,
  pgEnum,
  uuid,
  date,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import {
  CLAIM_STATUS_VALUES,
  DENIAL_TYPE_VALUES,
  INSURER_VALUES,
} from "@/lib/domain";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const claimStatusEnum = pgEnum("claim_status", CLAIM_STATUS_VALUES);

export const denialTypeEnum = pgEnum("denial_type", DENIAL_TYPE_VALUES);

export const insurerEnum = pgEnum("insurer", INSURER_VALUES);

// ─── Claims Table ─────────────────────────────────────────────────────────────

export const claims = pgTable(
  "claims",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    // Patient
    patientName: text("patient_name").notNull(),
    // Payer-assigned member ID. Nullable because a claim can be submitted
    // without it (and denied for CO-16); the correction workflow can add it.
    memberId: text("member_id"),

    // Service
    serviceDate: date("service_date").notNull(),
    serviceType: text("service_type").notNull(),
    cptCode: text("cpt_code").notNull(),
    cptModifier: text("cpt_modifier"),
    icdCode: text("icd_code").notNull(),
    diagnosisLabel: text("diagnosis_label").notNull(),
    placeOfService: text("place_of_service"),
    providerName: text("provider_name").notNull(),

    // Insurance
    insurer: insurerEnum("insurer").notNull(),
    insurerLabel: text("insurer_label").notNull(),

    // Money
    amountBilled: numeric("amount_billed", { precision: 10, scale: 2 }).notNull(),
    amountPaid: numeric("amount_paid", { precision: 10, scale: 2 })
      .default("0")
      .notNull(),

    // Status
    status: claimStatusEnum("status").notNull().default("PENDING"),

    // Payment reconciliation (set by ERA 835 data or manual billing review).
    // Nullable so older claims fall back to a recorded-payment classification.
    reconciliationContractualAdjustment: numeric(
      "reconciliation_contractual_adjustment",
      { precision: 10, scale: 2 },
    ),
    reconciliationPatientResponsibility: numeric(
      "reconciliation_patient_responsibility",
      { precision: 10, scale: 2 },
    ),
    reconciliationDeniedAmount: numeric("reconciliation_denied_amount", {
      precision: 10,
      scale: 2,
    }),
    reconciliationUnderpayment: numeric("reconciliation_underpayment", {
      precision: 10,
      scale: 2,
    }),
    reconciliationExpectedAllowed: numeric("reconciliation_expected_allowed", {
      precision: 10,
      scale: 2,
    }),
    reconciliationSource: text("reconciliation_source"),
    reconciliationNote: text("reconciliation_note"),
    reconciliationReviewedBy: text("reconciliation_reviewed_by"),
    reconciliationReviewedAt: timestamp("reconciliation_reviewed_at"),

    // Denial info (null unless denied)
    denialReason: text("denial_reason"),
    denialCode: text("denial_code"),
    denialType: denialTypeEnum("denial_type"),
    denialDate: date("denial_date"),

    // Deadlines (computed on insert/denial by the insurance rules engine)
    filingDeadline: date("filing_deadline").notNull(),
    correctionDeadline: date("correction_deadline"),
    appealDeadline: date("appeal_deadline"),

    // Deadline provenance: the source and "last verified" snapshot used.
    filingDeadlineSourceUrl: text("filing_deadline_source_url"),
    correctionDeadlineSourceUrl: text("correction_deadline_source_url"),
    appealDeadlineSourceUrl: text("appeal_deadline_source_url"),
    payerRulesVerifiedAt: date("payer_rules_verified_at"),

    // Appeal / correction tracking
    appealSubmittedAt: timestamp("appeal_submitted_at"),
    correctionApplied: text("correction_applied"),
    correctionAppliedAt: timestamp("correction_applied_at"),
    resubmittedAt: timestamp("resubmitted_at"),

    // Timestamps
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("claims_status_idx").on(table.status),
    index("claims_insurer_idx").on(table.insurer),
    index("claims_filing_deadline_idx").on(table.filingDeadline),
    index("claims_appeal_deadline_idx").on(table.appealDeadline),
    index("claims_patient_name_idx").on(table.patientName),
  ],
);

// ─── AI Suggestion Cache ───────────────────────────────────────────────────────
// Cache AI responses per claim. The fingerprint + prompt/model version ensure a
// cached answer is only reused when the claim and prompt inputs are unchanged.

export const aiSuggestions = pgTable(
  "ai_suggestions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    claimId: uuid("claim_id")
      .notNull()
      .references(() => claims.id, { onDelete: "cascade" }),

    suggestionType: text("suggestion_type").notNull(),

    // JSON payload produced by the AI (validated before it is stored/served)
    content: text("content").notNull(),

    // Cache identity / provenance
    claimFingerprint: text("claim_fingerprint").notNull(),
    promptVersion: text("prompt_version").notNull(),
    provider: text("provider").notNull(),
    modelUsed: text("model_used").notNull(),
    usedFallback: boolean("used_fallback").notNull().default(false),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("ai_suggestions_claim_type_unique").on(
      table.claimId,
      table.suggestionType,
    ),
    index("ai_suggestions_claim_idx").on(table.claimId),
  ],
);

// ─── Audit Log ────────────────────────────────────────────────────────────────
// Tracks every important claim change, including who performed it.

export const claimAuditLog = pgTable(
  "claim_audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    claimId: uuid("claim_id")
      .notNull()
      .references(() => claims.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    fromStatus: claimStatusEnum("from_status"),
    toStatus: claimStatusEnum("to_status"),
    note: text("note"),
    actor: text("actor").notNull().default("system"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("claim_audit_log_claim_idx").on(table.claimId),
    index("claim_audit_log_created_idx").on(table.createdAt),
  ],
);

// ─── Inferred types ───────────────────────────────────────────────────────────

export type Claim = typeof claims.$inferSelect;
export type NewClaim = typeof claims.$inferInsert;
export type AISuggestion = typeof aiSuggestions.$inferSelect;
export type NewAISuggestion = typeof aiSuggestions.$inferInsert;
export type ClaimAuditEntry = typeof claimAuditLog.$inferSelect;
export type NewClaimAuditEntry = typeof claimAuditLog.$inferInsert;
