# Athon Billing — Backend API

AI-powered claims management for Texas community behavioral health centers.

**Stack:** Next.js 15 App Router API routes · PostgreSQL · Drizzle ORM · Zod · Vercel AI SDK

The backend manages the full claim lifecycle, calculates payer-specific filing and appeal deadlines, records an audit history, generates downloadable PDF reports, and provides structured AI-assisted denial guidance with deterministic fallbacks.

---

## Contents

- [Endpoint index](#endpoint-index)
- [Quick start](#quick-start)
- [Environment variables](#environment-variables)
- [API conventions](#api-conventions)
- [Claims API](#claims-api)
- [Admin API](#admin-api)
- [Dashboard API](#dashboard-api)
- [AI API](#ai-api)
- [Deadline engine and payer rules](#deadline-engine-and-payer-rules)
- [Payer deadline reference](#payer-deadline-reference)
- [Data reference](#data-reference)
- [AI caching and fallback behavior](#ai-caching-and-fallback-behavior)
- [Seed data](#seed-data)
- [Testing and CI](#testing-and-ci)
- [Operational notes](#operational-notes)

---

## Endpoint index

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/claims` | List, search, filter, and paginate claims |
| `POST` | `/api/claims` | Create a claim |
| `GET` | `/api/claims/:id` | Claim detail, payer intelligence, and audit history |
| `PATCH` | `/api/claims/:id` | Update status, denial details, or amount paid |
| `DELETE` | `/api/claims/:id` | Delete a claim and its related records |
| `POST` | `/api/claims/:id/fix` | Apply a coding correction |
| `POST` | `/api/claims/:id/appeal` | Record a submitted appeal |
| `GET` | `/api/claims/:id/pdf` | Download a claim report PDF |
| `POST` | `/api/admin/claims` | Create a claim from the admin form |
| `POST` | `/api/admin/claims/:id/check` | Run the mock insurance status check |
| `PATCH` | `/api/admin/claims/:id` | Manually update or override a claim |
| `GET` | `/api/dashboard` | Dashboard totals and urgency counts |
| `POST` | `/api/ai/suggest` | Structured denial analysis |
| `POST` | `/api/ai/appeal-letter` | Generate an appeal letter |
| `POST` | `/api/ai/detect-fix` | Detect a code-based correction |

All endpoints except the PDF return JSON. The PDF endpoint returns
`application/pdf` as an attachment.

---

## Quick start

### Prerequisites

- Node.js 20+
- PostgreSQL 16, or Docker

### Run locally

```bash
npm install
cp .env.example .env.local
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev
```

The API runs at `http://localhost:3000`. The root page lists the available endpoints.

If you already have PostgreSQL running, set `DATABASE_URL` in `.env.local` and skip `docker compose up -d`.

### Database setup

| Command | Purpose |
|---|---|
| `npm run db:generate` | Generate a new Drizzle migration after schema changes |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:seed` | Insert 30 synthetic claims and audit history |
| `npm run db:seed -- --reset` | Delete existing claims, then reseed |
| `npm run db:push` | Push the schema directly to the database (development only) |

`SEED_RESET=1` is equivalent to `--reset`.

---

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `AI_DEFAULT_PROVIDER` | No | `gemini`, `openai`, or `claude`. Defaults to `gemini` |
| `GOOGLE_AI_API_KEY` | For Gemini | Google AI API key |
| `OPENAI_API_KEY` | For OpenAI | OpenAI API key |
| `ANTHROPIC_API_KEY` | For Claude | Anthropic API key |
| `AI_DISABLE_EXTERNAL` | No | `true` or `1` forces the deterministic rule-based fallback |
| `NEXT_PUBLIC_APP_URL` | No | Public app URL, useful for links and deployment |
| `NODE_ENV` | No | Standard Node environment |

Without an API key, or with `AI_DISABLE_EXTERNAL=true`, the AI endpoints still work using a deterministic rules engine. This is the default for local development and CI, so no paid API key is required.

---

## API conventions

- Base URL: `http://localhost:3000`
- Request and response format: JSON, except the PDF endpoint
- Claim IDs are UUIDs
- Dates use `YYYY-MM-DD` and must be real calendar dates. For example, `2026-02-30` is rejected
- Money values are returned as two-decimal strings, such as `"320.00"`
- Money fields accept numbers or numeric strings on input
- Unknown or malformed claim IDs in `/api/claims/:id` paths return `404`
- A malformed `claimId` in an AI request body fails validation with `400`
- Invalid payloads return `400` with Zod validation details
- Conflicting workflow actions return `409`
- Unexpected failures return `500`

Error responses use this shape; `details` is included for validation failures:

```json
{
  "error": "Validation failed",
  "details": {}
}
```

Audit entries use the optional `x-user-name` request header as the actor. When the header is absent, the actor is `system`.

### Pagination

`GET /api/claims` supports:

| Parameter | Default | Rules |
|---|---|---|
| `page` | `1` | Integer, minimum 1 |
| `pageSize` | `20` | Integer, 1–100 |

Paginated responses include `total`, `page`, `pageSize`, `totalPages`, and `hasMore`.

### Urgency

| Urgency | Meaning |
|---|---|
| `EXPIRED` | The earliest applicable deadline is in the past |
| `RED` | 0–10 calendar days remaining |
| `YELLOW` | 11–20 calendar days remaining |
| `GREEN` | More than 20 calendar days remaining |

Urgency is based on the earliest deadline that is applicable to the claim's current status, not only the appeal deadline. Responses also include every applicable deadline in a `deadlines` array and identify the earliest one as `primaryDeadline`.

### Request examples

```bash
# List denied claims, most urgent first
curl "http://localhost:3000/api/claims?status=DENIED&pageSize=10"

# Search patients by name
curl "http://localhost:3000/api/claims?search=garcia"

# Create a claim (x-user-name is recorded in the audit log)
curl -X POST "http://localhost:3000/api/claims" \
  -H "content-type: application/json" \
  -H "x-user-name: billing-reviewer" \
  -d '{
    "patientName": "Jordan Reyes",
    "serviceDate": "2026-10-01",
    "serviceType": "Individual psychotherapy, 45 minutes",
    "cptCode": "90837",
    "cptModifier": null,
    "icdCode": "F32.1",
    "diagnosisLabel": "Major depressive disorder, moderate, single episode",
    "placeOfService": "11",
    "providerName": "Dr. Elena Morales",
    "insurer": "TX_MEDICAID_TMHP",
    "insurerLabel": "Texas Medicaid (TMHP)",
    "amountBilled": "125.00"
  }'

# Record a denial; deadlines are recomputed from the denial date
curl -X PATCH "http://localhost:3000/api/claims/$CLAIM_ID" \
  -H "content-type: application/json" \
  -d '{
    "status": "DENIED",
    "denialCode": "CO-4",
    "denialReason": "Missing modifier 95 for telehealth service",
    "denialDate": "2026-11-20"
  }'

# Post a payment; numeric strings are accepted
curl -X PATCH "http://localhost:3000/api/claims/$CLAIM_ID" \
  -H "content-type: application/json" \
  -d '{"amountPaid": "320.00"}'

# Analyze a denial (uses cache unless refresh is true)
curl -X POST "http://localhost:3000/api/ai/suggest" \
  -H "content-type: application/json" \
  -d '{"claimId": "'"$CLAIM_ID"'"}'

# Download a PDF report
curl -o "claim-report.pdf" \
  "http://localhost:3000/api/claims/$CLAIM_ID/pdf"
```

Set `CLAIM_ID` to a UUID returned by the list or create endpoint. On macOS or
Linux, `export CLAIM_ID="..."` before running the examples.

---

## Claims API

### Create a claim

`POST /api/claims`

Creates a claim with status `PENDING`, calculates the filing deadline, stores the deadline source URL and payer-rule verification date, and writes a `CLAIM_CREATED` audit entry in the same database transaction.

#### Request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `patientName` | string | Yes | 2–100 characters |
| `serviceDate` | date | Yes | Real calendar date |
| `serviceType` | string | Yes | 2–200 characters |
| `cptCode` | string | Yes | Five digits, or one letter followed by four digits, e.g. `90837` or `H2014` |
| `cptModifier` | string or null | No | Maximum 2 characters |
| `icdCode` | string | Yes | ICD-10 format, e.g. `F32.1` |
| `diagnosisLabel` | string | Yes | 2–200 characters |
| `placeOfService` | string or null | No | Maximum 2 characters |
| `providerName` | string | Yes | 2–100 characters |
| `insurer` | enum | Yes | See [insurers](#insurers) |
| `insurerLabel` | string | Yes | Human-readable payer name |
| `amountBilled` | number or numeric string | Yes | Greater than zero |

#### Response

`201 Created` with the enriched claim, including:

- `filingDeadline`
- `filingDeadlineSourceUrl`
- `payerRulesVerifiedAt`
- `daysUntilFilingDeadline`
- `daysUntilCorrectionDeadline`
- `daysUntilAppealDeadline`
- `urgency`
- `primaryDeadline`
- `deadlines`

Validation failures return `400`.

---

### List claims

`GET /api/claims`

Returns claims sorted by the earliest applicable deadline, most urgent first. Terminal claims with no active deadline sort last. Ties are broken by newest claim first.

#### Query parameters

| Parameter | Description |
|---|---|
| `status` | Filter by claim status |
| `insurer` | Filter by insurer enum value |
| `urgency` | Filter by `RED`, `YELLOW`, `GREEN`, or `EXPIRED` |
| `search` | Case-insensitive patient-name search |
| `page` | Page number |
| `pageSize` | Page size, 1–100 |

#### Response

```json
{
  "claims": [],
  "total": 30,
  "page": 1,
  "pageSize": 20,
  "totalPages": 2,
  "hasMore": true
}
```

Each claim includes the stored claim fields plus:

- `daysUntilFilingDeadline`
- `daysUntilCorrectionDeadline`
- `daysUntilAppealDeadline`
- `urgency`
- `primaryDeadline`
- `deadlines`

Each deadline object includes `kind`, `date`, `daysLeft`, `urgency`, `sourceUrl`, and `verifiedAt`.

---

### Get claim detail

`GET /api/claims/:id`

Returns one claim with all list fields plus payer intelligence and audit history.

#### Additional fields

| Field | Description |
|---|---|
| `payerNote` | Payer-specific billing guidance |
| `portalUrl` | Payer/provider portal URL |
| `portalName` | Human-readable portal name |
| `requiresPriorAuth` | Whether prior authorization is generally required under the rule set |
| `retroAuthAllowed` | Whether the payer allows retroactive authorization |
| `officialReferences` | Official payer links with `label`, `url`, and `lastVerified` |
| `auditLog` | Audit entries, newest first |

Each audit entry includes `action`, `fromStatus`, `toStatus`, `note`, `actor`, and `createdAt`.

Returns `404` if the claim does not exist.

---

### Update a claim

`PATCH /api/claims/:id`

Updates claim state and denial information inside a database transaction. The claim row is locked while the update and audit entry are written.

#### Request body

At least one field is required.

| Field | Type | Notes |
|---|---|---|
| `status` | enum | New claim status |
| `amountPaid` | number or numeric string | Must not be negative |
| `denialReason` | string or null | Maximum 500 characters |
| `denialCode` | string or null | Maximum 20 characters |
| `denialType` | enum or null | See [denial types](#denial-types) |
| `denialDate` | date or null | Real calendar date |
| `note` | string | Maximum 1000 characters, included in the audit note |

#### Behavior

- Changing to `DENIED`, or changing denial fields, recalculates the correction and appeal deadlines
- If a denial is recorded without a denial date, today's date is used
- Denial type is classified from the denial code and reason when it is not supplied
- Changing status to `RESUBMITTED` sets `resubmittedAt`
- Status changes write `STATUS_CHANGED`; other updates write `CLAIM_UPDATED`
- The claim update and audit entry commit or roll back together

Returns `200` with the enriched claim, `400` for validation errors, or `404` if the claim does not exist.

---

### Delete a claim

`DELETE /api/claims/:id`

Deletes the claim and cascades to its AI cache entries and audit history. Returns `204 No Content` on success and `404` if the claim does not exist.

---

### Apply a coding correction

`POST /api/claims/:id/fix`

Applies a coding correction to a `CODING_ERROR` denial, updates the claim to `CORRECTED`, and writes a `CORRECTION_APPLIED` audit entry in one transaction.

#### Request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `correction` | string | Yes | 5–500 characters |
| `updatedCptModifier` | string or null | No | Maximum 2 characters; empty string clears the field |
| `updatedPlaceOfService` | string or null | No | Maximum 2 characters; empty string clears the field |

#### Constraints

- The denial must resolve to `CODING_ERROR`
- Claims with status `PAID` or `APPEAL_DENIED` cannot be corrected
- Returns `409` when the workflow does not allow a correction

Returns `200` with the enriched corrected claim.

---

### Record an appeal submission

`POST /api/claims/:id/appeal`

Marks an appeal as submitted, sets `appealSubmittedAt`, updates the status to `APPEAL_IN_PROGRESS`, and writes an `APPEAL_SUBMITTED` audit entry in one transaction.

#### Request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `note` | string | No | Maximum 1000 characters |

#### Constraints

- Only claims with status `DENIED` can be appealed
- Appeals already in progress return `409`
- If the stored appeal deadline has passed, the response includes a `warning`
- If a legacy claim is missing its appeal deadline, it is derived from the denial date

Returns `200` with the enriched claim.

---

### Download a claim PDF

`GET /api/claims/:id/pdf`

Generates a downloadable PDF containing:

- Claim and patient summary
- Denial details
- Filing, correction, and appeal deadlines with days remaining
- Deadline source URLs and verification date
- Payer guidance and portal details
- AI-assisted denial analysis, when denial information exists
- Recommended actions, required documents, evidence, and uncertainties
- Official payer references

Optional query:

| Parameter | Description |
|---|---|
| `refresh=true` | Regenerate the AI analysis instead of using the cache |

Response headers include:

- `Content-Type: application/pdf`
- `Content-Disposition: attachment`
- `X-AI-Model`
- `X-AI-Cached`
- `X-AI-Fallback`

Returns `404` if the claim does not exist.

---

## Admin API

Admin workflow endpoints used by the billing portal. Every write is transactional and writes an audit entry with the optional `x-user-name` actor.

### Create a claim from the admin form

`POST /api/admin/claims`

Accepts the same claim payload as `POST /api/claims` but does **not** require `insurerLabel`. The payer label and filing deadline are derived server-side from the insurer rules, `placeOfService` is restricted to `02` or `11`, the status is set to `PENDING`, and a `CLAIM_CREATED` audit entry is written in the same transaction.

```json
{
  "patientName": "Maria Rodriguez",
  "serviceDate": "2026-10-15",
  "serviceType": "Individual Therapy 60 min",
  "cptCode": "90837",
  "cptModifier": "95",
  "icdCode": "F32.1",
  "diagnosisLabel": "Major Depressive Disorder",
  "placeOfService": "02",
  "providerName": "Dr. Sarah Mitchell",
  "insurer": "TX_MEDICAID_TMHP",
  "amountBilled": 320
}
```

Returns `201` with the saved claim, including the derived `insurerLabel`, `filingDeadline`, and deadline provenance.

---

### Check insurance status

`POST /api/admin/claims/:id/check`

Runs the deterministic mock insurance engine, which simulates an ERA 835 response:

- 50% `PAID` at 80–95% of the billed amount
- 10% `PENDING` (still processing)
- 40% `DENIED`, using weighted, payer-specific denial reasons

Only `PENDING` or `RESUBMITTED` claims can be checked; other statuses return `400`. A paid or denied result is persisted automatically. Denials set `denialReason`, `denialCode`, `denialType`, `denialDate`, and the correction and appeal deadlines. Every check writes an `INSURANCE_STATUS_CHECKED` audit entry.

```json
{
  "message": "Insurance responded: DENIED",
  "mockResult": {
    "status": "DENIED",
    "denialReason": "Prior Authorization Not Obtained",
    "denialCode": "CO-197",
    "note": "Claim denied by Texas Medicaid (TMHP)"
  },
  "claim": {
    "id": "uuid",
    "status": "DENIED",
    "denialType": "PRIOR_AUTH",
    "appealDeadline": "2027-04-07"
  }
}
```

---

### Manually update a claim

`PATCH /api/admin/claims/:id`

Manual override for cases where staff need to correct a status or record a human decision without running the mock check.

| Field | Type | Notes |
|---|---|---|
| `status` | enum | New claim status |
| `amountPaid` | number or numeric string | Required when `status` is `PAID` |
| `denialReason` | string | Required when `status` is `DENIED`; 5–500 characters |
| `denialCode` | string | Maximum 10 characters |
| `denialDate` | date | Defaults to today for a new denial |
| `note` | string | Audit note only; not stored on the claim row |

Recording a denial computes `denialType` and the correction/appeal deadlines from the denial date. Each update writes a `MANUAL_UPDATE` audit entry.

Returns `200` with the updated claim, `400` for validation errors, or `404` if the claim does not exist.

---

## Dashboard API

`GET /api/dashboard`

Returns summary totals for the dashboard header.

| Field | Description |
|---|---|
| `totalClaims` | Total number of claims |
| `paid` | Claims with status `PAID` |
| `pending` | Claims with status `PENDING` |
| `denied` | Claims with status `DENIED` |
| `appealInProgress` | Claims with status `APPEAL_IN_PROGRESS` |
| `corrected` | Claims with status `CORRECTED` |
| `resubmitted` | Claims with status `RESUBMITTED` |
| `appealDenied` | Claims with status `APPEAL_DENIED` |
| `totalBilled` | Sum of billed amounts |
| `totalPaid` | Sum of paid amounts |
| `atRisk` | Outstanding amount on open denials, corrections, resubmissions, appeals, and red/expired pending claims |
| `urgentToday` | Claims whose earliest deadline is `RED` |
| `expired` | Claims whose earliest deadline is `EXPIRED` |
| `asOf` | Current local date used for deadline calculations |

---

## AI API

All AI endpoints accept a claim ID and return structured, schema-validated JSON. They check the AI cache first and use the deterministic rules engine when an external provider is unavailable.

### Common request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `claimId` | UUID | Yes | Claim to analyze |
| `provider` | enum | No | `gemini`, `openai`, or `claude`; overrides the default |
| `refresh` | boolean | No | Bypass the cache and regenerate, defaults to `false` |

### Common response fields

| Field | Description |
|---|---|
| `claimId` | Claim UUID |
| `cached` | Whether the response came from the cache |
| `provider` | Requested or default provider |
| `model` | Model that produced the response, or `fallback:rule-based` |
| `promptVersion` | Version of the prompt used |
| `generatedAt` | ISO timestamp of generation or last cache update |
| `usedFallback` | Whether the deterministic fallback was used |
| `warning` | Present when using the fallback |

---

### Analyze a denial

`POST /api/ai/suggest`

Returns `analysis` with:

| Field | Description |
|---|---|
| `denialReason` | Concise restatement of the payer's denial |
| `denialType` | Classified denial type |
| `explanation` | Plain-English explanation |
| `evidence` | Claim and payer facts supporting the analysis |
| `recommendedActions` | Ordered actions, including human-review flags |
| `requiredDocuments` | Documents the billing team should gather |
| `officialLinks` | Curated official payer links only |
| `successChance` | `HIGH`, `MEDIUM`, or `LOW` |
| `successReason` | Explanation of the likelihood |
| `uncertainties` | Facts that must be verified manually |
| `disclaimer` | Decision-support disclaimer |

Returns `400` if the claim has no denial information, and `404` if the claim does not exist.

---

### Generate an appeal letter

`POST /api/ai/appeal-letter`

Returns a `letter` field containing a formal appeal letter for human review and signature. The letter uses the claim facts, denial reason, diagnosis, and payer deadlines. Letters are validated to 80–8,000 characters.

Returns `400` if the claim has no denial information, and `404` if the claim does not exist.

---

### Detect a code fix

`POST /api/ai/detect-fix`

Returns a `fix` object with:

| Field | Description |
|---|---|
| `isCodeFix` | Whether a specific code-based correction is available |
| `fixDescription` | What should be changed and why |
| `updatedCptModifier` | Proposed modifier, or `null` |
| `updatedPlaceOfService` | Proposed place of service, or `null` |
| `confidence` | `HIGH`, `MEDIUM`, or `LOW` |
| `denialType` | Classified denial type |
| `canAutoApply` | Whether the fix is a coding error that can use the correction workflow |

The fallback rules engine recognizes common telehealth, group-therapy, and child/adolescent modifier issues. It declines to invent fixes when no rule matches.

---

## Deadline engine and payer rules

All deadlines are calculated in **calendar days**.

| Deadline | Reference date |
|---|---|
| Filing | Date of service |
| Corrected claim | Remittance or denial date |
| Appeal | Denial date |

### Applicable deadlines by status

| Status | Deadline clocks used |
|---|---|
| `PENDING` | Filing |
| `DENIED` | Appeal, plus correction for coding-error denials; falls back to filing when no appeal deadline exists |
| `CORRECTED` | Correction, falling back to filing when no correction deadline exists |
| `APPEAL_IN_PROGRESS` | Appeal, falling back to filing when no appeal deadline exists |
| `RESUBMITTED` | No active clock in the current model |
| `PAID` | None |
| `APPEAL_DENIED` | None |

Each claim stores the deadline date, its source URL, and the date the payer rules were last verified. That provenance is returned by the API, included in the PDF, and included in each applicable deadline object.

> Payer rules and deadlines change. The dates below reflect the rule set bundled with this backend and should be re-verified before relying on them for a live claim.

---

## Payer deadline reference

**Last verified for all payers: 2026-11-30**

| Payer | Filing | Corrected claim | Appeal | Prior auth | Retro auth |
|---|---:|---:|---:|---|---|
| Texas Medicaid (TMHP) | 95 | 120 | 120 | Required | Allowed |
| Superior HealthPlan (TX Medicaid MCO) | 95 | 95 | 120 | Required | Not allowed |
| Molina Healthcare TX (Medicaid MCO) | 95 | 95 | 120 | Required | Not allowed |
| BCBSTX STAR/CHIP (Medicaid MCO) | 95 | 95 | 120 | Required | Not allowed |
| Medicare Part B | 365 | 365 | 120 | Not required | Not allowed |
| Blue Cross Blue Shield TX (Commercial PPO) | 365 | 365 | 180 | Required | Not allowed |
| UnitedHealthcare | 90 | 180 | 180 | Required | Not allowed |
| Aetna | 90 | 90 | 180 | Required | Not allowed |
| Cigna | 90 | 90 | 180 | Required | Not allowed |

### Payer-specific notes

**Texas Medicaid (TMHP)** — One of the strictest filing deadlines nationally at 95 days. Retro-authorization is allowed within the appeal window. Corrected claims can be filed as “new day claims” if still within the 95-day window.

**Superior HealthPlan** — Prior auth required for MHR/MHTCM services effective March 2026, and for 31 or more behavioral health visits per year effective January 2026. Appeal deadline is 120 days from the adjudication date on the EOP. A rejected claim is not the same as a timely-filing denial: correct and resubmit it within the original 95 days.

**Molina Healthcare TX** — Use the Texas Standardized Prior Authorization Request Form for behavioral health services. Urgent prior-auth turnaround is 72 hours; standard is 3 business days.

**BCBSTX STAR/CHIP** — Follows the 95-day Texas Medicaid rule, not the commercial 365-day window. Several behavioral health prior-auth codes were removed in April 2026; verify the current list before assuming authorization is required.

**Medicare Part B** — Filing deadline is one full calendar year from the date of service under 42 CFR §424.44. Redetermination must be filed within 120 days of the initial determination. Timely-filing denials themselves generally cannot be appealed.

**BCBSTX Commercial PPO** — Allows 365 days, significantly longer than the STAR/CHIP plans. Claims and corrected submissions go through Availity.

**UnitedHealthcare** — 90-day filing window, one of the shortest among commercial payers. Corrected claims can be submitted within 180 days of the original remittance date. Full reconsideration and appeal must be completed within 12 months of the original EOB.

**Aetna** — Filing deadlines are often 90 days but are set by the individual contract. Texas law extends appeal rights for certain disputes. First-level reconsideration is 180 days; second-level appeal is 60 days from the reconsideration decision.

**Cigna** — 90 days in-network and 180 days out-of-network. Appeals are due within 180 calendar days of payment or denial notice. If the dispute concerns an adjusted payment, the clock runs from the last payment adjustment date.

### Deadline source URLs

| Payer | Filing deadline source | Appeal deadline source |
|---|---|---|
| TX Medicaid (TMHP) | https://www.tmhp.com/sites/default/files/file-library/resources/provider-manuals/tmppm/pdf-chapters/2024/2024-06-june/1_06_claims_filing.pdf | https://www.tmhp.com/resources/provider-resources/appeals |
| Superior HealthPlan | https://www.superiorhealthplan.com/providers/claims | https://www.superiorhealthplan.com/providers/claims/appeals |
| Molina TX | https://www.molinahealthcare.com/providers/tx/medicaid/claims | https://www.molinahealthcare.com/providers/tx/medicaid/claims/appeals |
| BCBSTX STAR/CHIP | https://www.bcbstx.com/provider-medicaid/claims-and-reimbursement | https://www.bcbstx.com/provider-medicaid/claims-and-reimbursement/appeals |
| Medicare Part B | https://www.ecfr.gov/current/title-42/chapter-IV/subchapter-B/part-424/subpart-C/section-424.44 | https://www.cms.gov/medicare/appeals-grievances/fee-for-service |
| BCBSTX Commercial | https://www.bcbstx.com/provider/claims | https://www.bcbstx.com/provider/claims/appeals |
| UnitedHealthcare | https://www.uhcprovider.com/en/claims-payments/claims.html | https://www.uhcprovider.com/en/claims-payments/appeals.html |
| Aetna | https://www.aetna.com/health-care-professionals/claims-payments/claims.html | https://www.aetna.com/health-care-professionals/claims-payments/appeals.html |
| Cigna | https://cignaforhcp.cigna.com/public/content/pdf/provider/claims | https://cignaforhcp.cigna.com/public/content/pdf/provider/appeals |

### Additional research references

| Topic | Source | URL |
|---|---|---|
| TX Medicaid 95-day rule | TMPPM Vol. 1 §6.1.4, Nov 2026 | https://www.tmhp.com |
| TX Medicaid behavioral health billing guide | MightyBilling, Nov 2026 | https://www.mightybilling.com/guides/how-to-bill-texas-medicaid-for-behavioral-health |
| Superior HealthPlan appeal deadline | Superior HealthPlan Provider Billing Clinic 2026 | https://www.superiorhealthplan.com |
| Superior HealthPlan PA requirements 2026 | Superior HealthPlan News, Mar 2026 | https://www.superiorhealthplan.com/newsroom/eff-03012026-new-pa-req-for-mhr-mhtcm-services-12052025.html |
| Molina TX prior authorization | Molina Provider Portal TX | https://www.molinahealthcare.com/providers/tx/medicaid/forms/PA.aspx |
| BCBSTX PA code changes April 2026 | BCBSTX Provider News | https://www.bcbstx.com/provider-medicaid/education-and-reference/news/2026/01-30-2026-prior-authorization-code-updates-medicaid-04-01-2026 |
| Medicare 365-day rule | 42 CFR §424.44 | https://www.cms.gov |
| UnitedHealthcare filing and appeals | UHC Provider Manual 2026 | https://www.uhcprovider.com |
| Aetna filing and Texas appeal rights | Aetna provider manual; bilnow.com 2026 | https://bilnow.com/timely-filing-limits/ |
| Cigna filing and appeals | CignaforHCP.com, June 2026 | https://cignaforhcp.cigna.com |
| Payer matrix 2026 | A3 Medical Billing | https://a3medicalbilling.com/blog/timely-filing-limits-by-payer-2026/ |
| Appeal deadlines 2026 | GenMeditech | https://genmeditech.com/claim-appeal-filing-deadlines-by-payer/ |
| All-payer timely filing calculator | MedPrecisionBilling | https://www.medprecisionbilling.com/timely-filing/ |

---

## Data reference

### Claim statuses

| Status | Meaning |
|---|---|
| `PENDING` | Submitted and awaiting adjudication |
| `PAID` | Paid by the payer |
| `DENIED` | Denied and awaiting correction or appeal |
| `CORRECTED` | Corrected claim prepared but not yet resubmitted |
| `APPEAL_IN_PROGRESS` | Appeal submitted and awaiting a decision |
| `APPEAL_DENIED` | Appeal denied; terminal in the current model |
| `RESUBMITTED` | Corrected claim resubmitted |

### Denial types

| Type | Typical cause | Typical action |
|---|---|---|
| `CODING_ERROR` | Modifier, CPT, diagnosis, or place-of-service mismatch | Correct and resubmit |
| `PRIOR_AUTH` | Missing or mismatched authorization | Verify auth, request retro-auth, or appeal |
| `ELIGIBILITY` | Patient not covered on the service date | Verify coverage and rebill the correct payer |
| `TIMELY_FILING` | Claim received after the filing deadline | Appeal with proof of timely submission |
| `DUPLICATE` | Claim duplicates an existing claim | Void the duplicate and track the original |
| `NOT_COVERED` | Service or diagnosis excluded by the plan | Review benefits and appeal with medical necessity |
| `MISSING_INFO` | Payer needs additional information | Supply the missing data and resubmit |

Denial classification uses payer denial codes first and reason-text keywords second. Unclassified denials fall back to `MISSING_INFO`.

### Insurers

| Value | Display name |
|---|---|
| `TX_MEDICAID_TMHP` | Texas Medicaid (TMHP) |
| `TX_MEDICAID_SUPERIOR` | Superior HealthPlan (TX Medicaid MCO) |
| `TX_MEDICAID_MOLINA` | Molina Healthcare TX (Medicaid MCO) |
| `TX_MEDICAID_BCBSTX` | BCBSTX STAR/CHIP (Medicaid MCO) |
| `MEDICARE` | Medicare Part B |
| `BCBSTX_COMMERCIAL` | Blue Cross Blue Shield TX (Commercial PPO) |
| `UNITEDHEALTHCARE` | UnitedHealthcare |
| `AETNA` | Aetna |
| `CIGNA` | Cigna |

### Common denial codes

| Code | Typical classification |
|---|---|
| `CO-4` | `CODING_ERROR` |
| `CO-11` | `CODING_ERROR` |
| `CO-15` | `PRIOR_AUTH` |
| `CO-197` | `PRIOR_AUTH` |
| `CO-27` | `ELIGIBILITY` |
| `CO-31` | `ELIGIBILITY` |
| `CO-29` | `TIMELY_FILING` |
| `CO-18` | `DUPLICATE` |
| `CO-96` | `NOT_COVERED` |
| `CO-16` | `MISSING_INFO` |

---

## AI caching and fallback behavior

AI responses are cached in PostgreSQL per claim and suggestion type.

A cache entry is reused only when all of these match:

- Claim fingerprint
- Suggestion type
- Prompt version
- Provider
- Model

The claim fingerprint is a SHA-256 hash of the claim fields that affect the prompt, plus prompt-specific inputs such as today's date for appeal letters. Changing relevant claim data invalidates the cache automatically.

`refresh: true` bypasses the existing cache and replaces it with a new result.

### Fallback mode

The deterministic rules engine is used when:

- No provider API key is configured
- `AI_DISABLE_EXTERNAL` is enabled
- The external AI call fails
- The AI response fails schema validation

Fallback responses are schema-valid, labeled with `usedFallback: true`, and return the model name `fallback:rule-based`. AI-generated official links are restricted to the curated payer reference set so that the model cannot invent official-looking URLs.

AI output is decision support only. Billing staff must verify payer policy and clinical documentation before submitting a claim or appeal.

---

## Seed data

`npm run db:seed` creates 30 synthetic claims covering:

- Every supported insurer
- Every claim status
- Denials with all denial types
- Filing, correction, and appeal deadlines
- Coding-error claims with active correction windows
- Appeals, corrections, and resubmissions
- Chronological audit history for every claim

The seed refuses to overwrite an existing database unless `--reset` or `SEED_RESET=1` is used.

Seed data is synthetic. No real patient information is included.

---

## Testing and CI

```bash
npm run typecheck
npm run lint
npm run test:unit
npm run test:integration
npm test
npm run test:coverage
npm run build
```

### Test coverage

The current suite contains **131 tests across 12 files** (8 unit suites and 4
integration suites) covering:

- Deadline calculations and urgency rules
- Denial classification
- Zod request, date, money, and AI-response validation
- Claims CRUD, pagination, search, and filtering
- Admin claim creation, mock insurance checks, and manual overrides
- Audit history and transactional workflow updates
- AI caching, cache invalidation, and fallback behavior
- PDF generation
- Dashboard totals

Integration tests run against a PostgreSQL database. When `DATABASE_URL` ends in `/athon_billing`, the test setup automatically switches to `/athon_billing_test`. Tests skip if no database is configured. External AI calls are always disabled during tests.

The Docker Compose setup creates both databases, but migrations must be
applied to each one. Apply them to the test database once after first setup:

```bash
DATABASE_URL=postgresql://postgres:password@localhost:5432/athon_billing_test \
  npx drizzle-kit migrate
```

The GitHub Actions workflow creates a PostgreSQL 16 service, applies migrations, seeds the database, runs typecheck and lint, runs unit and integration tests, reports coverage, and builds the application.

---

## Operational notes

- The API is intentionally unauthenticated in this implementation. Add authentication and authorization before exposing it publicly.
- Send `x-user-name` to attribute audit entries to a human reviewer.
- Payer rules and source URLs are snapshots of the researched rule set. Re-verify them against the payer portal before acting on a deadline.
- AI responses are decision support, not legal, medical, or billing advice.
- `AI_DISABLE_EXTERNAL=true` is recommended for demos and CI so behavior is deterministic and no paid API calls occur.
- The PDF endpoint includes AI analysis only when the claim has denial information.
- The root page at `/` provides a short endpoint index.
