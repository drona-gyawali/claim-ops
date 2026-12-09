ALTER TABLE "claims" ADD COLUMN "reconciliation_contractual_adjustment" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "claims" ADD COLUMN "reconciliation_patient_responsibility" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "claims" ADD COLUMN "reconciliation_denied_amount" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "claims" ADD COLUMN "reconciliation_underpayment" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "claims" ADD COLUMN "reconciliation_expected_allowed" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "claims" ADD COLUMN "reconciliation_source" text;--> statement-breakpoint
ALTER TABLE "claims" ADD COLUMN "reconciliation_note" text;--> statement-breakpoint
ALTER TABLE "claims" ADD COLUMN "reconciliation_reviewed_by" text;--> statement-breakpoint
ALTER TABLE "claims" ADD COLUMN "reconciliation_reviewed_at" timestamp;