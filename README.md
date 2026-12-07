# Athon Billing — Backend Specification
> AI-powered claims management for Texas community behavioral health centers  
> Stack: Next.js 15 (App Router, API Routes) · PostgreSQL · Drizzle ORM · Zod · AI SDK (unified)

---

## Table of Contents
1. [Domain Knowledge](#1-domain-knowledge)
2. [Project Structure](#2-project-structure)
3. [Database Schema](#3-database-schema)
4. [Insurance Rules Engine](#4-insurance-rules-engine)
5. [API Routes](#5-api-routes)
6. [AI Integration](#6-ai-integration)
7. [Validation (Zod)](#7-validation-zod)
8. [Environment Variables](#8-environment-variables)
9. [CI/CD — GitHub Actions](#9-cicd--github-actions)
10. [Tests](#10-tests)
11. [Sources & References](#11-sources--references)

---

## 1. Domain Knowledge

### What is a Claim?
A claim is a formal request sent by a clinic to an insurance company asking to be paid for a service delivered to a patient.

```
Doctor treats patient
       ↓
Coder assigns CPT code (what was done) + ICD code (why / diagnosis)
       ↓
Billing person creates a CLAIM and sends to insurance
       ↓
Insurance pays (PAID) | ignores (PENDING) | rejects (DENIED)
       ↓
Billing team appeals or corrects and resubmits
```

### Timely Filing Deadlines (REAL, sourced)

These are legally enforced. A missed deadline = **money lost forever**.

| Payer | Initial Filing | Corrected/Resubmit | Appeal | Source |
|---|---|---|---|---|
| **Texas Medicaid (TMHP FFS)** | **95 days** from DOS | 120 days from R&S disposition | 120 days from denial | TMPPM Vol. 1 §6, Nov 2026 |
| **Texas Medicaid MCO** (Superior, Molina, BCBSTX STAR) | **95 days** from DOS | 95 days from DOS (rejection ≠ filing) | 120 days from adjudication (Superior) | TMPPM Managed Care Handbook §2.9.1 |
| **Medicare Part B (FFS)** | **365 days** (1 calendar year) from DOS | Per redetermination | 120 days from initial determination | 42 CFR §424.44; CMS |
| **Blue Cross Blue Shield TX (Commercial PPO)** | **365 days** from DOS | Same as initial | 180 days from denial | BCBSTX PPO Provider Manual §F(a) |
| **BCBSTX STAR/CHIP (Medicaid)** | **95 days** (follows TX Medicaid law) | Per contract | Per contract | TX Insurance Code §1301.102 |
| **UnitedHealthcare (Commercial)** | **90 days** from DOS | 180 days from original remittance | 180 days from denial | UHC Provider Manual 2026 |
| **Aetna (Commercial)** | **90 days** from DOS (contract-dependent) | 90 days from EOB | 180 days from denial (TX: up to 4 years by state law) | Aetna Provider Agreement; TX state law |
| **Cigna (Commercial in-network)** | **90 days** from DOS | 90 days from EOB | 180 days from denial | CignaforHCP.com, June 2026 |

> **Source links:**
> - TMHP: https://www.tmhp.com/sites/default/files/file-library/resources/provider-manuals/tmppm/pdf-chapters/2024/2024-06-june/1_06_claims_filing.pdf
> - TX Medicaid behavioral health: https://www.mightybilling.com/guides/how-to-bill-texas-medicaid-for-behavioral-health
> - Payer matrix: https://www.medprecisionbilling.com/timely-filing/
> - 2026 payer reference: https://a3medicalbilling.com/blog/timely-filing-limits-by-payer-2026/
> - Appeal deadlines: https://genmeditech.com/claim-appeal-filing-deadlines-by-payer/

### Texas MCO Payer Notes (Behavioral Health Quirks)

| MCO | Key Rule |
|---|---|
| **Superior HealthPlan** | Prior auth required for MHR/MHTCM services (eff. Mar 1 2026); PA required for ≥31 behavioral health visits/year (eff. Jan 1 2026); appeal deadline 120 days from adjudication |
| **Molina Healthcare TX** | Standard prior auth code matrix for behavioral health; ~85% approval rate; uses Texas Standardized PA Request Form |
| **BCBSTX STAR** | Removed several behavioral health PA codes Apr 1 2026; tracks separately from commercial PPO |
| **Ambetter/Superior Marketplace** | CMS Final Rule 0057-F PA requirements effective Dec 31 2025; removed PA for 90792 (psych eval) Oct 1 2026 |

### Common CPT Codes (Mental Health)

| CPT | Description | Typical Billed Amount |
|---|---|---|
| 90837 | Individual therapy 60 min | $150–$350 |
| 90834 | Individual therapy 45 min | $100–$250 |
| 90832 | Individual therapy 30 min | $75–$150 |
| 90791 | Psychiatric diagnostic eval | $300–$500 |
| 90792 | Psychiatric eval with medical services | $350–$550 |
| 90847 | Family therapy with patient 50 min | $150–$300 |
| 90853 | Group psychotherapy | $50–$100 |
| 99213 | Office visit moderate complexity | $100–$200 |
| H2014 | Skills training (Medicaid) | $80–$160 |

### Common ICD-10 Codes (Mental Health)

| ICD-10 | Diagnosis |
|---|---|
| F32.1 | Major Depressive Disorder, moderate |
| F41.1 | Generalized Anxiety Disorder |
| F20.9 | Schizophrenia, unspecified |
| F31.9 | Bipolar Disorder, unspecified |
| F43.10 | PTSD, unspecified |
| F90.0 | ADHD, inattentive type |
| F33.0 | Recurrent depressive disorder |
| F41.0 | Panic disorder |

### Denial Types

| Type | Code | Example | Fix |
|---|---|---|---|
| **CODING_ERROR** | CO-4, CO-11 | Missing modifier 95 (telehealth), wrong place-of-service | Correct code + resubmit (no appeal letter) |
| **PRIOR_AUTH** | CO-15, CO-197 | Service needed pre-approval | Retro-auth request or appeal with clinical notes |
| **ELIGIBILITY** | CO-27, CO-31 | Patient not covered on date of service | Verify eligibility, bill patient, or find secondary |
| **TIMELY_FILING** | CO-29 | Filed after deadline | Appeal with proof of timely filing |
| **DUPLICATE** | CO-18 | Same claim sent twice | Void duplicate, keep original |
| **NOT_COVERED** | CO-96 | Service not in plan benefits | Appeal with medical necessity letter |
| **MISSING_INFO** | CO-16 | Incomplete claim fields | Correct and resubmit |

### Modifiers

| Modifier | Meaning |
|---|---|
| `95` | Telehealth — live video session |
| `GT` | Interactive audio and video telehealth |
| `02` | Place of service: telehealth (patient home) |
| `11` | Place of service: office |
| `HQ` | Group setting |
| `HA` | Child/adolescent program |
| `U1` | Texas Medicaid — Medicaid-funded |

---

## 2. Project Structure

```
athon-billing/
├── app/
│   └── api/
│       ├── claims/
│       │   ├── route.ts              # GET /api/claims, POST /api/claims
│       │   └── [id]/
│       │       ├── route.ts          # GET /api/claims/:id, PATCH /api/claims/:id
│       │       ├── appeal/
│       │       │   └── route.ts      # POST /api/claims/:id/appeal
│       │       └── fix/
│       │           └── route.ts      # POST /api/claims/:id/fix
│       ├── dashboard/
│       │   └── route.ts              # GET /api/dashboard (summary stats)
│       └── ai/
│           ├── suggest/
│           │   └── route.ts          # POST /api/ai/suggest
│           ├── appeal-letter/
│           │   └── route.ts          # POST /api/ai/appeal-letter
│           └── detect-fix/
│               └── route.ts          # POST /api/ai/detect-fix
├── lib/
│   ├── db/
│   │   ├── index.ts                  # Drizzle client
│   │   └── schema.ts                 # All table definitions
│   ├── insurance/
│   │   ├── rules.ts                  # Deadline rules per payer
│   │   ├── portals.ts                # Portal URLs per payer
│   │   └── payer-notes.ts           # MCO quirks / payer intelligence
│   ├── ai/
│   │   ├── client.ts                 # Unified AI client (Gemini/GPT/Claude)
│   │   ├── prompts.ts                # All prompt templates
│   │   └── classify-denial.ts        # Denial type classifier
│   └── validators/
│       └── claim.ts                  # Zod schemas
├── tests/
│   ├── unit/
│   │   ├── insurance-rules.test.ts
│   │   ├── denial-classifier.test.ts
│   │   └── zod-validators.test.ts
│   └── integration/
│       ├── claims-api.test.ts
│       ├── dashboard-api.test.ts
│       └── ai-routes.test.ts
├── drizzle/
│   └── migrations/                   # Auto-generated by drizzle-kit
├── .github/
│   └── workflows/
│       └── ci.yaml
├── drizzle.config.ts
├── package.json
└── .env.example
```

---

## 3. Database Schema

### `lib/db/schema.ts`

```typescript
import {
  pgTable,
  text,
  numeric,
  integer,
  timestamp,
  pgEnum,
  uuid,
  boolean,
  date,
} from "drizzle-orm/pg-core";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const claimStatusEnum = pgEnum("claim_status", [
  "PENDING",
  "PAID",
  "DENIED",
  "CORRECTED",          // coding error fixed, ready to resubmit
  "APPEAL_IN_PROGRESS",
  "APPEAL_DENIED",      // final — money lost
  "RESUBMITTED",        // sent back after correction/appeal
]);

export const denialTypeEnum = pgEnum("denial_type", [
  "CODING_ERROR",
  "PRIOR_AUTH",
  "ELIGIBILITY",
  "TIMELY_FILING",
  "DUPLICATE",
  "NOT_COVERED",
  "MISSING_INFO",
]);

export const insurerEnum = pgEnum("insurer", [
  "TX_MEDICAID_TMHP",        // Texas Medicaid Fee-for-Service (TMHP)
  "TX_MEDICAID_SUPERIOR",    // Superior HealthPlan (MCO)
  "TX_MEDICAID_MOLINA",      // Molina Healthcare TX (MCO)
  "TX_MEDICAID_BCBSTX",      // BCBSTX STAR/CHIP (MCO)
  "MEDICARE",                // Medicare Part B
  "BCBSTX_COMMERCIAL",       // Blue Cross Blue Shield TX Commercial PPO
  "UNITEDHEALTHCARE",        // UnitedHealthcare Commercial
  "AETNA",                   // Aetna Commercial
  "CIGNA",                   // Cigna Commercial
]);

// ─── Claims Table ─────────────────────────────────────────────────────────────

export const claims = pgTable("claims", {
  id:                  uuid("id").primaryKey().defaultRandom(),

  // Patient
  patientName:         text("patient_name").notNull(),

  // Service
  serviceDate:         date("service_date").notNull(),
  serviceType:         text("service_type").notNull(),       // "Individual Therapy 60 min"
  cptCode:             text("cpt_code").notNull(),           // "90837"
  cptModifier:         text("cpt_modifier"),                 // "95", "GT", null
  icdCode:             text("icd_code").notNull(),           // "F32.1"
  diagnosisLabel:      text("diagnosis_label").notNull(),    // "Major Depressive Disorder"
  placeOfService:      text("place_of_service"),             // "02" or "11"
  providerName:        text("provider_name").notNull(),

  // Insurance
  insurer:             insurerEnum("insurer").notNull(),
  insurerLabel:        text("insurer_label").notNull(),      // Human-readable display name

  // Money
  amountBilled:        numeric("amount_billed", { precision: 10, scale: 2 }).notNull(),
  amountPaid:          numeric("amount_paid",   { precision: 10, scale: 2 }).default("0"),

  // Status
  status:              claimStatusEnum("status").notNull().default("PENDING"),

  // Denial info (null unless DENIED)
  denialReason:        text("denial_reason"),
  denialCode:          text("denial_code"),                  // "CO-4", "CO-197" etc.
  denialType:          denialTypeEnum("denial_type"),
  denialDate:          date("denial_date"),

  // Deadlines (computed on insert by insurance rules engine)
  filingDeadline:      date("filing_deadline").notNull(),
  appealDeadline:      date("appeal_deadline"),              // set when denied

  // Appeal / correction tracking
  appealSubmittedAt:   timestamp("appeal_submitted_at"),
  correctionApplied:   text("correction_applied"),           // e.g. "Added modifier 95"
  correctionAppliedAt: timestamp("correction_applied_at"),
  resubmittedAt:       timestamp("resubmitted_at"),

  // Timestamps
  createdAt:           timestamp("created_at").defaultNow().notNull(),
  updatedAt:           timestamp("updated_at").defaultNow().notNull(),
});

// ─── AI Suggestion Cache ───────────────────────────────────────────────────────
// Cache AI responses per claim so we don't re-call the AI on every page load

export const aiSuggestions = pgTable("ai_suggestions", {
  id:          uuid("id").primaryKey().defaultRandom(),
  claimId:     uuid("claim_id").notNull().references(() => claims.id, { onDelete: "cascade" }),

  // Type of suggestion stored
  suggestionType: text("suggestion_type").notNull(), // "DENIAL_ANALYSIS" | "APPEAL_LETTER" | "CODE_FIX"

  // The AI response content
  content:     text("content").notNull(),

  // Which AI model generated this
  modelUsed:   text("model_used").notNull(),         // "gemini-2.0-flash", "gpt-4o", "claude-sonnet-4-6"

  createdAt:   timestamp("created_at").defaultNow().notNull(),
});

// ─── Audit Log ────────────────────────────────────────────────────────────────
// Tracks every status change on a claim for the billing person to review

export const claimAuditLog = pgTable("claim_audit_log", {
  id:          uuid("id").primaryKey().defaultRandom(),
  claimId:     uuid("claim_id").notNull().references(() => claims.id, { onDelete: "cascade" }),
  action:      text("action").notNull(),             // "STATUS_CHANGED", "APPEAL_SUBMITTED" etc.
  fromStatus:  claimStatusEnum("from_status"),
  toStatus:    claimStatusEnum("to_status"),
  note:        text("note"),                         // e.g. "Modifier 95 applied"
  createdAt:   timestamp("created_at").defaultNow().notNull(),
});
```

### `lib/db/index.ts`

```typescript
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
});

export const db = drizzle(pool, { schema });
export type DB = typeof db;
```

### `drizzle.config.ts`

```typescript
import type { Config } from "drizzle-kit";

export default {
  schema: "./lib/db/schema.ts",
  out: "./drizzle/migrations",
  driver: "pg",
  dbCredentials: {
    connectionString: process.env.DATABASE_URL!,
  },
} satisfies Config;
```

---

## 4. Insurance Rules Engine

### `lib/insurance/rules.ts`

```typescript
// All deadlines are in calendar days from the reference date.
// Sources: TMHP Vol.1 §6 (Nov 2026), UHC/Aetna/Cigna/BCBSTX provider manuals 2026.

export interface InsuranceRule {
  label: string;                   // Human-readable payer name
  filingDeadlineDays: number;      // Days from date of service
  correctedClaimDays: number;      // Days from remittance/denial date
  appealDeadlineDays: number;      // Days from denial date
  requiresPriorAuth: boolean;
  retroAuthAllowed: boolean;       // Can you get auth retroactively?
  portalUrl: string;
  portalName: string;
  payerNote: string;               // Billing intelligence note shown in UI
}

export const INSURANCE_RULES: Record<string, InsuranceRule> = {
  TX_MEDICAID_TMHP: {
    label: "Texas Medicaid (TMHP)",
    filingDeadlineDays: 95,
    correctedClaimDays: 120,
    appealDeadlineDays: 120,
    requiresPriorAuth: true,
    retroAuthAllowed: true,
    portalUrl: "https://www.tmhp.com/portal",
    portalName: "TMHP Provider Portal",
    payerNote:
      "One of the strictest deadlines nationally — 95 days. Retro-authorization is allowed within the appeal window. File corrected claims as 'new day claims' if within 95 days. Source: TMPPM §6.1.4.",
  },

  TX_MEDICAID_SUPERIOR: {
    label: "Superior HealthPlan (TX Medicaid MCO)",
    filingDeadlineDays: 95,
    correctedClaimDays: 95,
    appealDeadlineDays: 120,
    requiresPriorAuth: true,
    retroAuthAllowed: false,
    portalUrl: "https://www.superiorhealthplan.com/providers",
    portalName: "Superior HealthPlan Provider Portal",
    payerNote:
      "Prior auth required for MHR/MHTCM services (eff. Mar 2026) and ≥31 behavioral health visits/year (eff. Jan 2026). Appeal deadline is 120 days from adjudication date on EOP. Rejection ≠ timely filing — a rejected claim must be corrected and resubmitted within the original 95 days.",
  },

  TX_MEDICAID_MOLINA: {
    label: "Molina Healthcare TX (Medicaid MCO)",
    filingDeadlineDays: 95,
    correctedClaimDays: 95,
    appealDeadlineDays: 120,
    requiresPriorAuth: true,
    retroAuthAllowed: false,
    portalUrl: "https://www.molinahealthcare.com/providers/tx",
    portalName: "Molina Provider Portal TX",
    payerNote:
      "Use the Texas Standardized Prior Authorization Request Form for behavioral health services. PA approval rate ~85%. Urgent PA turnaround is 72 hours; standard is 3 business days. Source: molinahealthcare.com/providers/tx/medicaid/forms/PA.aspx",
  },

  TX_MEDICAID_BCBSTX: {
    label: "BCBSTX STAR/CHIP (Medicaid MCO)",
    filingDeadlineDays: 95,
    correctedClaimDays: 95,
    appealDeadlineDays: 120,
    requiresPriorAuth: true,
    retroAuthAllowed: false,
    portalUrl: "https://www.availity.com",
    portalName: "Availity (BCBSTX Portal)",
    payerNote:
      "Several behavioral health PA codes removed April 2026 — verify current list before assuming auth is needed. STAR/CHIP claims follow the 95-day TX Medicaid rule, not the commercial 365-day window. Source: bcbstx.com/provider-medicaid.",
  },

  MEDICARE: {
    label: "Medicare Part B",
    filingDeadlineDays: 365,
    correctedClaimDays: 365,
    appealDeadlineDays: 120,
    requiresPriorAuth: false,
    retroAuthAllowed: false,
    portalUrl: "https://www.cms.gov/medicare/provider-enrollment-and-certification",
    portalName: "Medicare Provider Portal (CMS)",
    payerNote:
      "Longest filing window — 1 full calendar year from date of service (42 CFR §424.44). Redetermination (first appeal) must be filed within 120 days of initial determination. Timely-filing denials themselves cannot be appealed.",
  },

  BCBSTX_COMMERCIAL: {
    label: "Blue Cross Blue Shield TX (Commercial PPO)",
    filingDeadlineDays: 365,
    correctedClaimDays: 365,
    appealDeadlineDays: 180,
    requiresPriorAuth: true,
    retroAuthAllowed: false,
    portalUrl: "https://www.availity.com",
    portalName: "Availity (BCBSTX Portal)",
    payerNote:
      "Commercial PPO allows 365 days — much more lenient than the STAR/CHIP plans. All claims and corrected submissions go through Availity. Source: BCBSTX PPO Provider Manual §F(a).",
  },

  UNITEDHEALTHCARE: {
    label: "UnitedHealthcare",
    filingDeadlineDays: 90,
    correctedClaimDays: 180,
    appealDeadlineDays: 180,
    requiresPriorAuth: true,
    retroAuthAllowed: false,
    portalUrl: "https://www.uhcprovider.com",
    portalName: "UHC Provider Portal",
    payerNote:
      "90-day filing window — one of the shortest among commercial payers. Corrected claims can be submitted within 180 days from the original remittance date. Full reconsideration + appeal must be completed within 12 months of original EOB.",
  },

  AETNA: {
    label: "Aetna",
    filingDeadlineDays: 90,
    correctedClaimDays: 90,
    appealDeadlineDays: 180,
    requiresPriorAuth: true,
    retroAuthAllowed: false,
    portalUrl: "https://www.aetna.com/health-care-professionals",
    portalName: "Aetna Provider Portal",
    payerNote:
      "Filing deadline is set by your individual Aetna contract — often 90 days but verify. Texas state law extends appeal rights up to 4 years for certain disputes. First-level reconsideration: 180 days. Second-level appeal: 60 days from reconsideration decision.",
  },

  CIGNA: {
    label: "Cigna",
    filingDeadlineDays: 90,
    correctedClaimDays: 90,
    appealDeadlineDays: 180,
    requiresPriorAuth: true,
    retroAuthAllowed: false,
    portalUrl: "https://cignaforhcp.cigna.com",
    portalName: "CignaforHCP Provider Portal",
    payerNote:
      "90 days in-network, 180 days out-of-network. Appeals due within 180 calendar days of payment or denial notice. If dispute concerns an adjusted payment, the clock runs from the last payment adjustment date.",
  },
};

// ─── Helper: compute deadlines from service date ──────────────────────────────

export function computeFilingDeadline(
  serviceDateStr: string,
  insurer: string
): Date {
  const rule = INSURANCE_RULES[insurer];
  if (!rule) throw new Error(`Unknown insurer: ${insurer}`);
  const serviceDate = new Date(serviceDateStr);
  const deadline = new Date(serviceDate);
  deadline.setDate(deadline.getDate() + rule.filingDeadlineDays);
  return deadline;
}

export function computeAppealDeadline(
  denialDateStr: string,
  insurer: string
): Date {
  const rule = INSURANCE_RULES[insurer];
  if (!rule) throw new Error(`Unknown insurer: ${insurer}`);
  const denialDate = new Date(denialDateStr);
  const deadline = new Date(denialDate);
  deadline.setDate(deadline.getDate() + rule.appealDeadlineDays);
  return deadline;
}

export function daysUntil(deadlineStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadline = new Date(deadlineStr);
  return Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function urgencyLevel(daysLeft: number): "RED" | "YELLOW" | "GREEN" | "EXPIRED" {
  if (daysLeft < 0)  return "EXPIRED";
  if (daysLeft <= 10) return "RED";
  if (daysLeft <= 20) return "YELLOW";
  return "GREEN";
}
```

---

## 5. API Routes

### `GET /api/claims`

Returns all claims, sorted by deadline urgency (soonest first).

**Query params:**

| Param | Type | Description |
|---|---|---|
| `status` | `PENDING\|PAID\|DENIED\|...` | Filter by status |
| `insurer` | insurer enum value | Filter by payer |
| `urgency` | `RED\|YELLOW\|GREEN` | Filter by deadline urgency |
| `search` | string | Search patient name |

**Response:**

```json
{
  "claims": [
    {
      "id": "uuid",
      "patientName": "Maria Rodriguez",
      "serviceDate": "2026-10-15",
      "insurer": "TX_MEDICAID_TMHP",
      "insurerLabel": "Texas Medicaid (TMHP)",
      "cptCode": "90837",
      "cptModifier": null,
      "icdCode": "F32.1",
      "diagnosisLabel": "Major Depressive Disorder",
      "amountBilled": "320.00",
      "amountPaid": "0.00",
      "status": "DENIED",
      "denialReason": "Prior Authorization Not Obtained",
      "denialCode": "CO-197",
      "denialType": "PRIOR_AUTH",
      "denialDate": "2026-11-20",
      "filingDeadline": "2027-01-18",
      "appealDeadline": "2027-02-18",
      "daysUntilFilingDeadline": 42,
      "daysUntilAppealDeadline": 7,
      "urgency": "RED",
      "providerName": "Dr. Sarah Mitchell",
      "createdAt": "2026-10-20T10:00:00Z"
    }
  ],
  "total": 30
}
```

**Implementation:** `app/api/claims/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { claims } from "@/lib/db/schema";
import { createClaimSchema } from "@/lib/validators/claim";
import { computeFilingDeadline, daysUntil, urgencyLevel } from "@/lib/insurance/rules";
import { eq, asc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status  = searchParams.get("status");
  const insurer = searchParams.get("insurer");

  let query = db.select().from(claims);

  if (status)  query = query.where(eq(claims.status,  status  as any));
  if (insurer) query = query.where(eq(claims.insurer, insurer as any));

  const rows = await query.orderBy(asc(claims.filingDeadline));

  const enriched = rows.map((c) => {
    const daysToFiling = daysUntil(c.filingDeadline);
    const daysToAppeal = c.appealDeadline ? daysUntil(c.appealDeadline) : null;
    return {
      ...c,
      daysUntilFilingDeadline: daysToFiling,
      daysUntilAppealDeadline: daysToAppeal,
      urgency: urgencyLevel(daysToAppeal ?? daysToFiling),
    };
  });

  return NextResponse.json({ claims: enriched, total: enriched.length });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = createClaimSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  const filingDeadline = computeFilingDeadline(data.serviceDate, data.insurer);

  const [inserted] = await db.insert(claims).values({
    ...data,
    filingDeadline: filingDeadline.toISOString().split("T")[0],
  }).returning();

  return NextResponse.json(inserted, { status: 201 });
}
```

---

### `GET /api/claims/:id`

Returns one claim with full detail including insurer rules and payer note.

**Response adds:**

```json
{
  "payerNote": "One of the strictest deadlines nationally — 95 days...",
  "portalUrl": "https://www.tmhp.com/portal",
  "portalName": "TMHP Provider Portal",
  "requiresPriorAuth": true,
  "retroAuthAllowed": true,
  "auditLog": [
    { "action": "STATUS_CHANGED", "fromStatus": "PENDING", "toStatus": "DENIED", "note": "CO-197 denial received", "createdAt": "..." }
  ]
}
```

---

### `PATCH /api/claims/:id`

Update claim status manually (e.g. mark as paid, mark resubmitted).

**Body:**

```json
{
  "status": "PAID",
  "amountPaid": "320.00",
  "note": "Payment received Dec 7"
}
```

---

### `POST /api/claims/:id/fix`

Apply a coding correction (CODING_ERROR denial type).

**Body:**

```json
{
  "correction": "Added modifier 95 for telehealth",
  "updatedCptModifier": "95",
  "updatedPlaceOfService": "02"
}
```

**What it does:**
1. Validates denial type is `CODING_ERROR`
2. Updates `cptModifier`, `placeOfService` on the claim
3. Sets `status = CORRECTED`
4. Writes audit log entry
5. Returns updated claim

---

### `POST /api/claims/:id/appeal`

Mark appeal as submitted.

**Body:**

```json
{
  "note": "Appeal letter sent via TMHP portal"
}
```

**What it does:**
1. Sets `status = APPEAL_IN_PROGRESS`
2. Sets `appealSubmittedAt = now()`
3. Writes audit log
4. Returns updated claim

---

### `GET /api/dashboard`

Summary stats for the dashboard header.

**Response:**

```json
{
  "totalClaims": 30,
  "paid": 15,
  "pending": 8,
  "denied": 7,
  "appealInProgress": 2,
  "corrected": 1,
  "totalBilled": "48320.00",
  "totalPaid": "24150.00",
  "atRisk": "12840.00",
  "urgentToday": 3
}
```

---

### `POST /api/ai/suggest`

Get AI denial analysis for a claim.

**Body:**

```json
{
  "claimId": "uuid"
}
```

Checks cache (`ai_suggestions`) first. If miss, calls AI and caches result.

---

### `POST /api/ai/appeal-letter`

Generate an appeal letter for a denied claim.

**Body:**

```json
{
  "claimId": "uuid"
}
```

---

### `POST /api/ai/detect-fix`

Detect if denial is a simple coding error and suggest the fix.

**Body:**

```json
{
  "claimId": "uuid"
}
```

---

## 6. AI Integration

### `lib/ai/client.ts` — Unified AI Client

Uses the **Vercel AI SDK** (`ai` package) which supports Google Gemini, OpenAI, and Anthropic Claude through a single unified interface.

```typescript
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI }             from "@ai-sdk/openai";
import { createAnthropic }          from "@ai-sdk/anthropic";
import { generateText }             from "ai";

type AIProvider = "gemini" | "openai" | "claude";

function getModel(provider: AIProvider) {
  switch (provider) {
    case "gemini":
      return createGoogleGenerativeAI({
        apiKey: process.env.GOOGLE_AI_API_KEY!,
      })("gemini-2.0-flash");

    case "openai":
      return createOpenAI({
        apiKey: process.env.OPENAI_API_KEY!,
      })("gpt-4o-mini");

    case "claude":
      return createAnthropic({
        apiKey: process.env.ANTHROPIC_API_KEY!,
      })("claude-sonnet-4-6");

    default:
      throw new Error(`Unknown AI provider: ${provider}`);
  }
}

export async function callAI(
  prompt: string,
  provider: AIProvider = "gemini"   // default to Gemini (cheapest + fast)
): Promise<string> {
  const model = getModel(provider);
  const { text } = await generateText({ model, prompt, maxTokens: 1000 });
  return text;
}
```

> **Why Vercel AI SDK?**  
> One package. Same `generateText()` call regardless of provider. Swap models by changing one env var. No need to rewrite prompt logic.

---

### `lib/ai/prompts.ts` — All Prompt Templates

```typescript
import type { InferSelectModel } from "drizzle-orm";
import type { claims } from "@/lib/db/schema";
import { INSURANCE_RULES } from "@/lib/insurance/rules";

type Claim = InferSelectModel<typeof claims>;

// ─── 1. Denial Analysis ───────────────────────────────────────────────────────

export function buildDenialAnalysisPrompt(claim: Claim): string {
  const rule = INSURANCE_RULES[claim.insurer];
  return `
You are an expert medical billing specialist for a Texas community behavioral health center.

A claim has been denied. Analyze the denial and provide actionable guidance.

CLAIM DETAILS:
- Patient: ${claim.patientName}
- Service: ${claim.serviceType} (CPT ${claim.cptCode}${claim.cptModifier ? `-${claim.cptModifier}` : ""})
- Diagnosis: ${claim.diagnosisLabel} (ICD-10: ${claim.icdCode})
- Service Date: ${claim.serviceDate}
- Amount: $${claim.amountBilled}
- Insurance: ${claim.insurerLabel}
- Denial Reason: ${claim.denialReason}
- Denial Code: ${claim.denialCode ?? "Not provided"}
- Appeal Deadline: ${claim.appealDeadline ?? "Unknown"}

PAYER RULES:
- Filing deadline: ${rule.filingDeadlineDays} days from date of service
- Appeal deadline: ${rule.appealDeadlineDays} days from denial
- Prior auth required: ${rule.requiresPriorAuth}
- Retro-authorization allowed: ${rule.retroAuthAllowed}

Respond in this exact format:
EXPLANATION: [1-2 sentences explaining why this was denied in plain English for a billing person]
STEPS:
1. [First action to take]
2. [Second action to take]
3. [Third action to take]
SUCCESS_CHANCE: [HIGH / MEDIUM / LOW]
SUCCESS_REASON: [One sentence why]
`.trim();
}

// ─── 2. Appeal Letter ─────────────────────────────────────────────────────────

export function buildAppealLetterPrompt(claim: Claim): string {
  return `
You are a medical billing specialist. Write a professional appeal letter for a denied insurance claim.

CLAIM DETAILS:
- Patient: ${claim.patientName}
- Claim ID: ${claim.id}
- Service: ${claim.serviceType} (CPT ${claim.cptCode})
- Diagnosis: ${claim.diagnosisLabel} (ICD-10: ${claim.icdCode})
- Service Date: ${claim.serviceDate}
- Provider: ${claim.providerName}
- Amount: $${claim.amountBilled}
- Insurance: ${claim.insurerLabel}
- Denial Reason: ${claim.denialReason}
- Denial Code: ${claim.denialCode ?? ""}

Write a formal appeal letter. Use today's date. Address it to "[Insurance Name] Appeals Department".
Include: patient info, claim reference, denial reason, clinical justification, and a polite but firm request for reconsideration.
Keep it under 300 words. Use professional tone. Do not include a signature block — the billing person will add that.
`.trim();
}

// ─── 3. Code Fix Detection ────────────────────────────────────────────────────

export function buildCodeFixPrompt(claim: Claim): string {
  return `
You are a medical billing coding expert. Analyze this denied claim and determine if it can be fixed with a simple code correction instead of a formal appeal.

CLAIM:
- CPT Code: ${claim.cptCode}
- Modifier on file: ${claim.cptModifier ?? "None"}
- Place of Service: ${claim.placeOfService ?? "Not specified"}
- Service Type: ${claim.serviceType}
- Denial Reason: ${claim.denialReason}
- Denial Code: ${claim.denialCode ?? "Not provided"}

Common fixable errors:
- Missing modifier 95 or GT for telehealth sessions
- Wrong place of service (02=telehealth home, 11=office)
- Missing modifier HQ for group therapy
- Missing modifier HA for child/adolescent services

Respond ONLY in this JSON format (no markdown):
{
  "isCodeFix": true or false,
  "fixDescription": "What needs to be changed",
  "updatedCptModifier": "95" or null,
  "updatedPlaceOfService": "02" or null,
  "confidence": "HIGH" or "MEDIUM" or "LOW"
}
`.trim();
}
```

---

### `lib/ai/classify-denial.ts`

```typescript
import { denialTypeEnum } from "@/lib/db/schema";

type DenialType = (typeof denialTypeEnum.enumValues)[number];

// Rule-based classifier — no AI needed for this.
// Maps denial codes and reason keywords to denial types.

const CODE_MAP: Record<string, DenialType> = {
  "CO-4":   "CODING_ERROR",
  "CO-11":  "CODING_ERROR",
  "CO-15":  "PRIOR_AUTH",
  "CO-197": "PRIOR_AUTH",
  "CO-27":  "ELIGIBILITY",
  "CO-31":  "ELIGIBILITY",
  "CO-29":  "TIMELY_FILING",
  "CO-18":  "DUPLICATE",
  "CO-96":  "NOT_COVERED",
  "CO-16":  "MISSING_INFO",
};

const KEYWORD_MAP: Array<[RegExp, DenialType]> = [
  [/modifier|place.of.service|cpt|code/i, "CODING_ERROR"],
  [/prior.auth|authorization|pre.?approval/i, "PRIOR_AUTH"],
  [/not.eligible|eligibility|coverage|inactive/i, "ELIGIBILITY"],
  [/timely.filing|filing.deadline|time.?limit/i, "TIMELY_FILING"],
  [/duplicate/i, "DUPLICATE"],
  [/not.covered|benefit|exclusion/i, "NOT_COVERED"],
  [/missing|incomplete|invalid.info/i, "MISSING_INFO"],
];

export function classifyDenial(
  denialCode: string | null,
  denialReason: string
): DenialType {
  if (denialCode && CODE_MAP[denialCode]) {
    return CODE_MAP[denialCode];
  }
  for (const [pattern, type] of KEYWORD_MAP) {
    if (pattern.test(denialReason)) return type;
  }
  return "MISSING_INFO"; // safe fallback
}
```

---

## 7. Validation (Zod)

### `lib/validators/claim.ts`

```typescript
import { z } from "zod";

const insurerValues = [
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

const statusValues = [
  "PENDING", "PAID", "DENIED", "CORRECTED",
  "APPEAL_IN_PROGRESS", "APPEAL_DENIED", "RESUBMITTED",
] as const;

const denialTypeValues = [
  "CODING_ERROR", "PRIOR_AUTH", "ELIGIBILITY",
  "TIMELY_FILING", "DUPLICATE", "NOT_COVERED", "MISSING_INFO",
] as const;

// ISO date string validator
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD");

// ─── Create Claim ─────────────────────────────────────────────────────────────

export const createClaimSchema = z.object({
  patientName:    z.string().min(2).max(100),
  serviceDate:    isoDate,
  serviceType:    z.string().min(2).max(200),
  cptCode:        z.string().regex(/^\d{5}$|^[A-Z]\d{4}$/, "Invalid CPT code"),
  cptModifier:    z.string().max(2).optional(),
  icdCode:        z.string().regex(/^[A-Z]\d{2}(\.\d+)?$/, "Invalid ICD-10 code"),
  diagnosisLabel: z.string().min(2).max(200),
  placeOfService: z.string().max(2).optional(),
  providerName:   z.string().min(2).max(100),
  insurer:        z.enum(insurerValues),
  insurerLabel:   z.string().min(2).max(100),
  amountBilled:   z.number().positive().max(99999),
});

// ─── Update Claim (PATCH) ─────────────────────────────────────────────────────

export const updateClaimSchema = z.object({
  status:       z.enum(statusValues).optional(),
  amountPaid:   z.number().nonnegative().optional(),
  denialReason: z.string().optional(),
  denialCode:   z.string().optional(),
  denialType:   z.enum(denialTypeValues).optional(),
  denialDate:   isoDate.optional(),
  note:         z.string().optional(),
});

// ─── Apply Code Fix ───────────────────────────────────────────────────────────

export const codeFixSchema = z.object({
  correction:            z.string().min(5).max(500),
  updatedCptModifier:    z.string().max(2).optional(),
  updatedPlaceOfService: z.string().max(2).optional(),
});

// ─── Submit Appeal ────────────────────────────────────────────────────────────

export const appealSchema = z.object({
  note: z.string().max(1000).optional(),
});

export type CreateClaimInput = z.infer<typeof createClaimSchema>;
export type UpdateClaimInput = z.infer<typeof updateClaimSchema>;
export type CodeFixInput     = z.infer<typeof codeFixSchema>;
export type AppealInput      = z.infer<typeof appealSchema>;
```

---

## 8. Environment Variables

### `.env.example`

```env
# ─── Database ─────────────────────────────────────────────────────────────────
DATABASE_URL=postgresql://postgres:password@localhost:5432/athon_billing

# ─── AI Providers (use at least one) ─────────────────────────────────────────
# Default provider used: gemini (fastest + cheapest for demo)
AI_DEFAULT_PROVIDER=gemini

GOOGLE_AI_API_KEY=your_google_ai_api_key_here
OPENAI_API_KEY=your_openai_api_key_here
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# ─── App ──────────────────────────────────────────────────────────────────────
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 9. CI/CD — GitHub Actions

### `.github/workflows/ci.yaml`

```yaml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    name: Lint, Type-check & Test
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: password
          POSTGRES_DB: athon_billing_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    env:
      DATABASE_URL: postgresql://postgres:password@localhost:5432/athon_billing_test
      GOOGLE_AI_API_KEY: ${{ secrets.GOOGLE_AI_API_KEY }}
      OPENAI_API_KEY:    ${{ secrets.OPENAI_API_KEY }}
      ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
      AI_DEFAULT_PROVIDER: gemini
      NODE_ENV: test

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "npm"

      - name: Install dependencies
        run: npm ci

      - name: Type check
        run: npx tsc --noEmit

      - name: Lint
        run: npx eslint . --ext .ts,.tsx

      - name: Run migrations
        run: npx drizzle-kit push:pg

      - name: Run unit tests
        run: npx vitest run tests/unit

      - name: Run integration tests
        run: npx vitest run tests/integration

      - name: Upload coverage
        uses: codecov/codecov-action@v4
        if: always()
        with:
          token: ${{ secrets.CODECOV_TOKEN }}
```

---

## 10. Tests

### `tests/unit/insurance-rules.test.ts`

```typescript
import { describe, it, expect } from "vitest";
import {
  computeFilingDeadline,
  computeAppealDeadline,
  daysUntil,
  urgencyLevel,
  INSURANCE_RULES,
} from "@/lib/insurance/rules";

describe("computeFilingDeadline", () => {
  it("Texas Medicaid: 95 days from service date", () => {
    const deadline = computeFilingDeadline("2026-10-01", "TX_MEDICAID_TMHP");
    expect(deadline.toISOString().split("T")[0]).toBe("2027-01-04");
  });

  it("Medicare: 365 days from service date", () => {
    const deadline = computeFilingDeadline("2026-01-01", "MEDICARE");
    expect(deadline.toISOString().split("T")[0]).toBe("2027-01-01");
  });

  it("UnitedHealthcare: 90 days from service date", () => {
    const deadline = computeFilingDeadline("2026-10-01", "UNITEDHEALTHCARE");
    expect(deadline.toISOString().split("T")[0]).toBe("2026-12-30");
  });

  it("throws for unknown insurer", () => {
    expect(() => computeFilingDeadline("2026-10-01", "UNKNOWN")).toThrow();
  });
});

describe("computeAppealDeadline", () => {
  it("TX Medicaid: 120 days from denial", () => {
    const deadline = computeAppealDeadline("2026-11-20", "TX_MEDICAID_TMHP");
    expect(deadline.toISOString().split("T")[0]).toBe("2027-03-20");
  });

  it("Cigna: 180 days from denial", () => {
    const deadline = computeAppealDeadline("2026-11-01", "CIGNA");
    expect(deadline.toISOString().split("T")[0]).toBe("2027-04-30");
  });
});

describe("urgencyLevel", () => {
  it("returns RED for <= 10 days", () => {
    expect(urgencyLevel(5)).toBe("RED");
    expect(urgencyLevel(10)).toBe("RED");
  });

  it("returns YELLOW for 11–20 days", () => {
    expect(urgencyLevel(11)).toBe("YELLOW");
    expect(urgencyLevel(20)).toBe("YELLOW");
  });

  it("returns GREEN for > 20 days", () => {
    expect(urgencyLevel(21)).toBe("GREEN");
    expect(urgencyLevel(100)).toBe("GREEN");
  });

  it("returns EXPIRED for negative days", () => {
    expect(urgencyLevel(-1)).toBe("EXPIRED");
  });
});

describe("INSURANCE_RULES completeness", () => {
  const requiredPayers = [
    "TX_MEDICAID_TMHP", "TX_MEDICAID_SUPERIOR", "TX_MEDICAID_MOLINA",
    "TX_MEDICAID_BCBSTX", "MEDICARE", "BCBSTX_COMMERCIAL",
    "UNITEDHEALTHCARE", "AETNA", "CIGNA",
  ];

  requiredPayers.forEach((payer) => {
    it(`${payer} has all required fields`, () => {
      const rule = INSURANCE_RULES[payer];
      expect(rule).toBeDefined();
      expect(rule.filingDeadlineDays).toBeGreaterThan(0);
      expect(rule.appealDeadlineDays).toBeGreaterThan(0);
      expect(rule.portalUrl).toMatch(/^https:\/\//);
      expect(rule.payerNote).toBeTruthy();
    });
  });
});
```

---

### `tests/unit/denial-classifier.test.ts`

```typescript
import { describe, it, expect } from "vitest";
import { classifyDenial } from "@/lib/ai/classify-denial";

describe("classifyDenial — by denial code", () => {
  it("CO-4 → CODING_ERROR", () => {
    expect(classifyDenial("CO-4", "Invalid modifier")).toBe("CODING_ERROR");
  });

  it("CO-197 → PRIOR_AUTH", () => {
    expect(classifyDenial("CO-197", "Authorization required")).toBe("PRIOR_AUTH");
  });

  it("CO-29 → TIMELY_FILING", () => {
    expect(classifyDenial("CO-29", "Late submission")).toBe("TIMELY_FILING");
  });

  it("CO-18 → DUPLICATE", () => {
    expect(classifyDenial("CO-18", "Duplicate claim")).toBe("DUPLICATE");
  });
});

describe("classifyDenial — by keyword fallback", () => {
  it("detects ELIGIBILITY from reason text", () => {
    expect(classifyDenial(null, "Patient not eligible on date of service")).toBe("ELIGIBILITY");
  });

  it("detects CODING_ERROR from modifier mention", () => {
    expect(classifyDenial(null, "Missing modifier for telehealth service")).toBe("CODING_ERROR");
  });

  it("detects NOT_COVERED from benefit mention", () => {
    expect(classifyDenial(null, "Service not covered under plan benefits")).toBe("NOT_COVERED");
  });

  it("falls back to MISSING_INFO for unknown reason", () => {
    expect(classifyDenial(null, "Unknown error xyz")).toBe("MISSING_INFO");
  });
});
```

---

### `tests/unit/zod-validators.test.ts`

```typescript
import { describe, it, expect } from "vitest";
import { createClaimSchema, codeFixSchema, updateClaimSchema } from "@/lib/validators/claim";

describe("createClaimSchema", () => {
  const validClaim = {
    patientName:    "Maria Rodriguez",
    serviceDate:    "2026-10-15",
    serviceType:    "Individual Therapy 60 min",
    cptCode:        "90837",
    icdCode:        "F32.1",
    diagnosisLabel: "Major Depressive Disorder",
    providerName:   "Dr. Sarah Mitchell",
    insurer:        "TX_MEDICAID_TMHP",
    insurerLabel:   "Texas Medicaid (TMHP)",
    amountBilled:   320,
  };

  it("accepts a valid claim", () => {
    expect(createClaimSchema.safeParse(validClaim).success).toBe(true);
  });

  it("rejects invalid CPT code", () => {
    const result = createClaimSchema.safeParse({ ...validClaim, cptCode: "9083" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid ICD code", () => {
    const result = createClaimSchema.safeParse({ ...validClaim, icdCode: "F321" });
    expect(result.success).toBe(false);
  });

  it("rejects negative amount", () => {
    const result = createClaimSchema.safeParse({ ...validClaim, amountBilled: -10 });
    expect(result.success).toBe(false);
  });

  it("rejects unknown insurer", () => {
    const result = createClaimSchema.safeParse({ ...validClaim, insurer: "FAKE_CO" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid date format", () => {
    const result = createClaimSchema.safeParse({ ...validClaim, serviceDate: "10/15/2026" });
    expect(result.success).toBe(false);
  });
});
```

---

### `tests/integration/claims-api.test.ts`

```typescript
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db } from "@/lib/db";
import { claims } from "@/lib/db/schema";

// Use Next.js test helpers or a lightweight fetch against the running server.
// Here we test the DB layer directly for integration.

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

const testClaim = {
  patientName:    "Integration Test Patient",
  serviceDate:    "2026-11-01",
  serviceType:    "Individual Therapy 60 min",
  cptCode:        "90837",
  icdCode:        "F41.1",
  diagnosisLabel: "Generalized Anxiety Disorder",
  providerName:   "Dr. Test Provider",
  insurer:        "TX_MEDICAID_TMHP",
  insurerLabel:   "Texas Medicaid (TMHP)",
  amountBilled:   280,
};

let createdId: string;

describe("POST /api/claims", () => {
  it("creates a claim and returns 201", async () => {
    const res = await fetch(`${BASE_URL}/api/claims`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(testClaim),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.id).toBeDefined();
    expect(body.status).toBe("PENDING");
    // Filing deadline should be 95 days from 2026-11-01 = 2027-02-04
    expect(body.filingDeadline).toBe("2027-02-04");
    createdId = body.id;
  });

  it("rejects invalid CPT code with 400", async () => {
    const res = await fetch(`${BASE_URL}/api/claims`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...testClaim, cptCode: "INVALID" }),
    });
    expect(res.status).toBe(400);
  });
});

describe("GET /api/claims", () => {
  it("returns array of claims", async () => {
    const res = await fetch(`${BASE_URL}/api/claims`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.claims)).toBe(true);
    expect(body.total).toBeGreaterThan(0);
  });

  it("filters by status", async () => {
    const res = await fetch(`${BASE_URL}/api/claims?status=PENDING`);
    const body = await res.json();
    body.claims.forEach((c: any) => expect(c.status).toBe("PENDING"));
  });
});

describe("GET /api/claims/:id", () => {
  it("returns claim with payer note and portal URL", async () => {
    const res = await fetch(`${BASE_URL}/api/claims/${createdId}`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.payerNote).toBeTruthy();
    expect(body.portalUrl).toMatch(/^https:\/\//);
  });

  it("returns 404 for unknown id", async () => {
    const res = await fetch(`${BASE_URL}/api/claims/00000000-0000-0000-0000-000000000000`);
    expect(res.status).toBe(404);
  });
});

describe("GET /api/dashboard", () => {
  it("returns valid summary stats", async () => {
    const res = await fetch(`${BASE_URL}/api/dashboard`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(typeof body.totalClaims).toBe("number");
    expect(typeof body.atRisk).toBe("string");
    expect(typeof body.urgentToday).toBe("number");
  });
});

// Cleanup
afterAll(async () => {
  if (createdId) {
    await db.delete(claims).where(/* eq(claims.id, createdId) */ undefined as any);
  }
});
```

### Sumup

Claims APIs: Complete create, read, update, and delete functionality for claims.



Database seeding: Add realistic synthetic claims and payer data through seed scripts.



Deadline engine: Retain researched official payer rules; store deadline, source URL, and last-verified date. Add unit tests.



Deadline urgency: Calculate urgency using all applicable outstanding deadlines, not just the appeal deadline.



AI denial analysis: Return structured, schema-validated results containing denial reason, evidence, recommended actions, required documents, official links, and uncertainties.



AI caching: Cache responses using relevant claim data and prompt/model version.



PDF generation: Add a backend endpoint to generate downloadable PDFs containing AI analysis and official references.



Audit history: Record important claim updates and human-reviewed actions. Use database transactions for claim updates and audit entries.



Pagination: Implement pagination alongside existing search and filtering.



Validation: Validate actual calendar dates, request payloads, and AI responses.



Testing: Add unit and integration tests for claims, deadline calculations, AI caching, PDF generation, and audit history.

---

## 11. Sources & References

| Topic | Source | URL |
|---|---|---|
| TX Medicaid 95-day rule | TMPPM Vol. 1 §6.1.4, Nov 2026 | https://www.tmhp.com |
| TX Medicaid behavioral health billing guide | MightyBilling, Nov 2026 | https://www.mightybilling.com/guides/how-to-bill-texas-medicaid-for-behavioral-health |
| TX Medicaid MCO (Superior) appeal 120 days | Superior HealthPlan Provider Billing Clinic 2026 | https://www.superiorhealthplan.com |
| Superior HealthPlan PA requirements 2026 | Superior HealthPlan News, Mar 2026 | https://www.superiorhealthplan.com/newsroom/eff-03012026-new-pa-req-for-mhr-mhtcm-services-12052025.html |
| Molina TX prior auth | Molina Provider Portal TX | https://www.molinahealthcare.com/providers/tx/medicaid/forms/PA.aspx |
| BCBSTX PA code changes Apr 2026 | BCBSTX Provider News | https://www.bcbstx.com/provider-medicaid/education-and-reference/news/2026/01-30-2026-prior-authorization-code-updates-medicaid-04-01-2026 |
| Medicare 365-day rule | 42 CFR §424.44 | https://www.cms.gov |
| UHC 90-day + 180-day appeal | UHC Provider Manual 2026 | https://www.uhcprovider.com |
| Aetna 90-day + TX 4-year appeal | Aetna provider manual; bilnow.com 2026 | https://bilnow.com/timely-filing-limits/ |
| Cigna 90-day + 180-day appeal | CignaforHCP.com June 2026 | https://cignaforhcp.cigna.com |
| Payer matrix 2026 | A3 Medical Billing | https://a3medicalbilling.com/blog/timely-filing-limits-by-payer-2026/ |
| Appeal deadlines 2026 | GenMeditech | https://genmeditech.com/claim-appeal-filing-deadlines-by-payer/ |
| All-payer timely filing calculator | MedPrecisionBilling | https://www.medprecisionbilling.com/timely-filing/ |