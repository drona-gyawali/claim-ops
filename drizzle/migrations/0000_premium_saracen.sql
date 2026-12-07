CREATE TYPE "public"."claim_status" AS ENUM('PENDING', 'PAID', 'DENIED', 'CORRECTED', 'APPEAL_IN_PROGRESS', 'APPEAL_DENIED', 'RESUBMITTED');--> statement-breakpoint
CREATE TYPE "public"."denial_type" AS ENUM('CODING_ERROR', 'PRIOR_AUTH', 'ELIGIBILITY', 'TIMELY_FILING', 'DUPLICATE', 'NOT_COVERED', 'MISSING_INFO');--> statement-breakpoint
CREATE TYPE "public"."insurer" AS ENUM('TX_MEDICAID_TMHP', 'TX_MEDICAID_SUPERIOR', 'TX_MEDICAID_MOLINA', 'TX_MEDICAID_BCBSTX', 'MEDICARE', 'BCBSTX_COMMERCIAL', 'UNITEDHEALTHCARE', 'AETNA', 'CIGNA');--> statement-breakpoint
CREATE TABLE "ai_suggestions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"claim_id" uuid NOT NULL,
	"suggestion_type" text NOT NULL,
	"content" text NOT NULL,
	"claim_fingerprint" text NOT NULL,
	"prompt_version" text NOT NULL,
	"provider" text NOT NULL,
	"model_used" text NOT NULL,
	"used_fallback" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "claim_audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"claim_id" uuid NOT NULL,
	"action" text NOT NULL,
	"from_status" "claim_status",
	"to_status" "claim_status",
	"note" text,
	"actor" text DEFAULT 'system' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "claims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_name" text NOT NULL,
	"service_date" date NOT NULL,
	"service_type" text NOT NULL,
	"cpt_code" text NOT NULL,
	"cpt_modifier" text,
	"icd_code" text NOT NULL,
	"diagnosis_label" text NOT NULL,
	"place_of_service" text,
	"provider_name" text NOT NULL,
	"insurer" "insurer" NOT NULL,
	"insurer_label" text NOT NULL,
	"amount_billed" numeric(10, 2) NOT NULL,
	"amount_paid" numeric(10, 2) DEFAULT '0' NOT NULL,
	"status" "claim_status" DEFAULT 'PENDING' NOT NULL,
	"denial_reason" text,
	"denial_code" text,
	"denial_type" "denial_type",
	"denial_date" date,
	"filing_deadline" date NOT NULL,
	"correction_deadline" date,
	"appeal_deadline" date,
	"filing_deadline_source_url" text,
	"correction_deadline_source_url" text,
	"appeal_deadline_source_url" text,
	"payer_rules_verified_at" date,
	"appeal_submitted_at" timestamp,
	"correction_applied" text,
	"correction_applied_at" timestamp,
	"resubmitted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_suggestions" ADD CONSTRAINT "ai_suggestions_claim_id_claims_id_fk" FOREIGN KEY ("claim_id") REFERENCES "public"."claims"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_audit_log" ADD CONSTRAINT "claim_audit_log_claim_id_claims_id_fk" FOREIGN KEY ("claim_id") REFERENCES "public"."claims"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ai_suggestions_claim_type_unique" ON "ai_suggestions" USING btree ("claim_id","suggestion_type");--> statement-breakpoint
CREATE INDEX "ai_suggestions_claim_idx" ON "ai_suggestions" USING btree ("claim_id");--> statement-breakpoint
CREATE INDEX "claim_audit_log_claim_idx" ON "claim_audit_log" USING btree ("claim_id");--> statement-breakpoint
CREATE INDEX "claim_audit_log_created_idx" ON "claim_audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "claims_status_idx" ON "claims" USING btree ("status");--> statement-breakpoint
CREATE INDEX "claims_insurer_idx" ON "claims" USING btree ("insurer");--> statement-breakpoint
CREATE INDEX "claims_filing_deadline_idx" ON "claims" USING btree ("filing_deadline");--> statement-breakpoint
CREATE INDEX "claims_appeal_deadline_idx" ON "claims" USING btree ("appeal_deadline");--> statement-breakpoint
CREATE INDEX "claims_patient_name_idx" ON "claims" USING btree ("patient_name");