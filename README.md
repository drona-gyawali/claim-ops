# Athon Billing

Claims operations and payment reconciliation workspace for Texas community behavioral health centers.

**Stack:** Next.js 15 App Router (React 19 UI + API route handlers) · PostgreSQL 16 · Drizzle ORM · Zod · TanStack Query · Tailwind CSS · Vercel AI SDK

Athon Billing gives a billing team one place to answer four questions:

1. **What needs attention now?** — claims are ranked by the earliest filing, correction, or appeal deadline that applies to their current status.
2. **What does the payer require?** — payer rules, prior-authorization requirements, portals, appeal windows, and source URLs are stored with the claim.
3. **What should we do next?** — run a simulated ERA 835 status check, correct a code, resubmit, appeal, or record a payment.
4. **What money is actually recoverable?** — payment reconciliation separates contractual write-offs and patient responsibility from denied amounts, underpayments, and unexplained differences.

> **Demo application.** Payer responses, appeal receipts, and payment traces are simulated locally. No live payer, clearinghouse, or bank is contacted. The app uses synthetic data and has no authentication. Do not use it with real PHI.

---
# Architecture

<img width="2770" height="1220" alt="image" src="https://github.com/user-attachments/assets/6740f6f3-e6b2-4132-91e2-ca578c503070" />

---

## Contents

- [What we do](#what-we-do)
- [Product surfaces](#product-surfaces)
- [Endpoint index](#endpoint-index)
- [Quick start](#quick-start)
- [Demo walkthrough](#demo-walkthrough)
- [Environment variables](#environment-variables)
- [API conventions](#api-conventions)
- [Claims API](#claims-api)
- [Admin API](#admin-api)
- [Mock ERA 835 simulator](#mock-era-835-simulator)
- [Payment reconciliation](#payment-reconciliation)
- [Dashboard API](#dashboard-api)
- [AI API](#ai-api)
- [Deadline engine and payer rules](#deadline-engine-and-payer-rules)
- [Payer deadline reference](#payer-deadline-reference)
- [Data reference](#data-reference)
- [AI caching and fallback behavior](#ai-caching-and-fallback-behavior)
- [Seed data](#seed-data)
- [Testing and CI](#testing-and-ci)
- [Operational notes and design decisions](#operational-notes-and-design-decisions)

---

## What we do

Athon Billing is a revenue-cycle workspace for small behavioral health billing teams. It is built around the real constraints of Texas Medicaid and commercial behavioral health claims:

- **Deadline-first triage.** A 95-day Texas Medicaid filing window, a 120-day appeal window, and a shorter correction window can all be running at once. The queue always opens on the most urgent applicable clock.
- **Payer-specific rules.** The app stores filing, corrected-claim, and appeal windows per payer, along with prior-auth requirements, retro-auth policy, payer portals, and official source links.
- **Denial resolution.** Denials are classified into coding, prior auth, eligibility, timely filing, duplicate, not covered, or missing information. Each type gets a different next action.
- **Payer response simulation.** Billing staff can run an ERA 835-style status check that returns Paid, Denied, or still Processing using a realistic per-payer denial mix.
- **Payment reconciliation.** A payment is not just "paid" or "not paid." The app tracks the contractual adjustment, patient responsibility, denied amount, underpayment, and unexplained remainder so only genuinely recoverable money is treated as at risk.
- **Auditability.** Claim creation, status changes, corrections, appeals, ERA checks, and reconciliation reviews are written to an audit log with an actor and timestamp.
- **Decision support.** Denial analysis and appeal letters are grounded in the claim record. A deterministic rule-based engine works without any AI key.

### Who it is for

- Behavioral health billing specialists working denials and aging claims
- Revenue-cycle leads who need a daily work queue and recoverable-revenue view
- Practice managers who need payer-specific deadline context without maintaining a spreadsheet

### What this is not

- Not a production clearinghouse or payer gateway
- Not a substitute for payer portals, contracts, or clinical documentation
- Not a system of record for PHI
- Not legal, medical, or billing advice

---

## Product surfaces

| Route | Surface | What it does |
|---|---|---|
| `/` | Product homepage | Hero, workflow previews, demo videos, payer scenarios, and resource links |
| `/dashboard` | Claims dashboard | KPI cards, searchable/filterable claim queue sorted by deadline, inline ERA check, PDF report download |
| `/dashboard?claim=<uuid>` | Claim detail sheet | Deadline strip, next best action, denial analysis, code fix, appeal packet, payment reconciliation, payer intelligence, audit timeline |
| `/admin` | Admin console | Queue/manual update, create claim, and payer status check tabs |
| `/docs` | Documentation | Product overview, architecture, workflow, and developer reference |

### Claims dashboard

- KPI cards for total claims, paid, pending, denied, in-appeal, corrected, resubmitted, appeal denied, total billed, total paid, recoverable at risk, urgent, and expired.
- Claims sort by earliest applicable deadline by default, with column sorting available.
- Filters: patient search, status, insurer, and urgency.
- Payer status can be checked directly from a Pending or Resubmitted row.
- Opening a claim is URL-addressable through `?claim=<uuid>`, so a claim can be bookmarked or shared.
- The claim sheet supports previous/next navigation with the arrow keys (or `j`/`k`) and an expanded layout.

### Claim detail sheet

- **Next best action** chosen from the claim status and denial type: check payer status, fix the code, resubmit, appeal, open the payer portal, void a duplicate with an audit note, or download the report.
- **Deadline strip** showing the primary deadline, days remaining, urgency, source URL, and verification date.
- **Denial analysis** with evidence, recommended actions, required documents, success likelihood, uncertainties, and official payer references.
- **Code fix card** for coding-error and missing-information denials, including a member-ID field for CO-16 denials.
- **Appeal packet** with a generated letter, edit/copy/download controls, simulated in-app submission, receipt numbers, and an audit entry.
- **Payment reconciliation** with the five money buckets, recoverable amount, classification source, reviewer, and note.
- **Payer intelligence**: prior-auth stance, retro-auth stance, portal, and payer-specific guidance.
- **Audit timeline** for every action on the claim.

### Admin console

- **Queue** — manually update status, payment, or denial details when a human decision overrides the simulated payer response.
- **New claim** — create a claim with server-derived payer label and filing deadline.
- **Status check** — select a Pending or Resubmitted claim and run the mock ERA 835 response.

---

## Endpoint index

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/claims` | List, search, filter, and paginate claims |
| `POST` | `/api/claims` | Create a claim |
| `GET` | `/api/claims/:id` | Claim detail, payer intelligence, and audit history |
| `PATCH` | `/api/claims/:id` | Update status, denial details, or amount paid |
| `DELETE` | `/api/claims/:id` | Delete a claim and its related records |
| `PATCH` | `/api/claims/:id/reconciliation` | Save a payment-reconciliation classification |
| `POST` | `/api/claims/:id/fix` | Apply a correction (code or missing information) |
| `POST` | `/api/claims/:id/appeal` | Record a submitted appeal |
| `POST` | `/api/claims/:id/duplicate` | Void a duplicate denial and archive the claim |
| `GET` | `/api/claims/:id/pdf` | Download a claim report PDF |
| `POST` | `/api/admin/claims` | Create a claim from the admin form |
| `POST` | `/api/admin/claims/:id/check` | Run the mock ERA 835 insurance status check |
| `PATCH` | `/api/admin/claims/:id` | Manually update or override a claim |
| `GET` | `/api/dashboard` | Dashboard totals and urgency counts |
| `POST` | `/api/ai/suggest` | Structured denial analysis |
| `POST` | `/api/ai/appeal-letter` | Generate an appeal letter |
| `POST` | `/api/ai/detect-fix` | Detect a code-based correction |

All endpoints except the PDF return JSON. The PDF endpoint returns
`application/pdf` as an attachment.

The reconciliation classification is embedded in every claim response under the
`reconciliation*` fields. The dedicated endpoint only writes a new review; there
is no separate GET.

---

## Quick start

### Prerequisites

- Docker Desktop (recommended), or Node.js 20+ with PostgreSQL 16

### Run with Docker (one command)

Everything — PostgreSQL, migrations, the build, and the app — runs in
containers:

```bash
./run.sh app
```

| Command | What it does |
|---|---|
| `./run.sh app` | Builds and starts the **production** app with PostgreSQL and applies migrations. The database is not seeded. |
| `./run.sh -dev app` | Starts the hot-reload **development** server against the containerized database and seeds the 30-claim demo data. |
| `./run.sh logs` | Follows logs from all containers. Pass a service to narrow it: `./run.sh logs app`. |
| `./run.sh close` | Stops and removes all containers. The database and seeded data are kept. |
| `./run.sh delete` | Deletes all containers **and volumes**, including the database. Add `-y` for non-interactive use. |

The app is available at `http://localhost:3000`, `/dashboard` for the claims
dashboard, and `/admin` and `/docs` as before. The Docker stack uses its own
PostgreSQL container; `DATABASE_URL` from `.env.local` (for example a hosted
Neon database) is ignored. AI keys are read from `.env` / `.env.local` when
present, and the deterministic fallback is used when no key is configured.

Useful overrides:

```bash
APP_PORT=4000 ./run.sh app
SEED_RESET=1 ./run.sh -dev app   # replace existing demo claims
```

PostgreSQL is private to the Compose network. To connect from the host or run
host-side integration tests, publish it with the optional override:

```bash
docker compose -f docker-compose.yml -f docker-compose.db-port.yml up -d postgres
# or pick a free port: POSTGRES_PORT=5433 docker compose -f docker-compose.yml -f docker-compose.db-port.yml up -d postgres
```

`./run.sh -dev app` seeds only when the database has no claims, so restarts
keep any work you have added. The Postgres volume survives `./run.sh close`;
use `./run.sh delete` for a completely clean slate.

### Run locally with Node.js

```bash
npm install
cp .env.example .env.local
# If you don't already have PostgreSQL 16 on localhost:5432:
docker compose -f docker-compose.yml -f docker-compose.db-port.yml up -d postgres
npm run db:migrate
npm run db:seed
npm run dev
```

Open:

- `http://localhost:3000` — product homepage
- `http://localhost:3000/dashboard` — claims dashboard
- `http://localhost:3000/admin` — admin console
- `http://localhost:3000/docs` — product and developer documentation

If you already have PostgreSQL running, set `DATABASE_URL` in `.env.local` and
skip the optional database container command above.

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

## Demo walkthrough

A good five-minute tour:

1. Open `/dashboard` and look at the KPI cards. **At risk** is not simply billed minus paid; it includes only recoverable money once a payment has been classified.
2. Filter urgency to **RED** and sort by deadline to see the work queue.
3. Open a Pending claim. The next action is **Check status**. Run the simulated ERA 835 check.
4. If the response is **Paid**, open the claim and review **Payment reconciliation**. The contractual adjustment from the mock 835 is shown separately from recoverable amounts.
5. If the response is **Denied**, review the denial analysis, apply a code fix when appropriate, or generate and submit an appeal packet.
6. Open `/admin` and try the **New claim** and **Status check** tabs. Every write appears in the claim audit timeline.
7. Download the PDF report to see deadlines, payer guidance, AI analysis, and the reconciliation breakdown in one document.

---

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `AI_PROVIDER_CHAIN` | No | Comma-separated provider order of your choice. Defaults to `gemini,groq,openrouter` |
| `AI_DEFAULT_PROVIDER` | No | Legacy alias for the first provider when `AI_PROVIDER_CHAIN` is unset |
| `OPENROUTER_API_KEY` | For OpenRouter | OpenRouter API key |
| `OPENROUTER_MODEL` | No | OpenRouter model ID. Defaults to `openrouter/free` |
| `GOOGLE_AI_API_KEY` | For Gemini | Google AI Studio API key |
| `GEMINI_MODEL` | No | Gemini model ID. Defaults to `gemini-3.5-flash-lite` |
| `GROQ_AI_API_KEY` | For Groq | Groq API key |
| `GROQ_MODEL` | No | Groq model ID. Defaults to `openai/gpt-oss-120b` |
| `OPENAI_API_KEY` | For OpenAI | OpenAI API key |
| `ANTHROPIC_API_KEY` | For Claude | Anthropic API key |
| `AI_PROVIDER_TIMEOUT_MS` | No | Per-provider timeout before trying the next one. Defaults to `25000` |
| `AI_DISABLE_EXTERNAL` | No | `true` or `1` forces the deterministic rule-based fallback |
| `NEXT_PUBLIC_APP_URL` | No | Public app URL, useful for links and deployment |
| `NODE_ENV` | No | Standard Node environment |

AI calls are tried in the `AI_PROVIDER_CHAIN` order you configure (the default is Gemini, then Groq, then OpenRouter), and finally the deterministic rules engine. Gemini is preferred by default because the free models selected by OpenRouter's free router can produce noticeably weaker billing analysis. Groq's fast inference endpoint is the next fallback, and `OPENROUTER_MODEL=openrouter/free` routes across free models, so a live demo does not require paid credits. Without any provider key, or with `AI_DISABLE_EXTERNAL=true`, the AI endpoints still work using the rules engine. This is the recommended setup for CI, so no paid API key is required.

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

Audit entries use the optional `x-user-name` request header as the actor. When the header is absent, the actor is `system`. The web UI sends `Adi · Billing` as the demo actor.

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
    "memberId": "TX-123456789",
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

# Save a payment reconciliation review (paid claims only)
curl -X PATCH "http://localhost:3000/api/claims/$CLAIM_ID/reconciliation" \
  -H "content-type: application/json" \
  -H "x-user-name: billing-reviewer" \
  -d '{
    "contractualAdjustment": 100.00,
    "patientResponsibility": 40.00,
    "deniedAmount": 50.00,
    "underpayment": 30.00,
    "expectedAllowed": 1710.00,
    "note": "Checked against the ERA 835."
  }'

# Run the mock payer status check (Pending or Resubmitted claims only)
curl -X POST "http://localhost:3000/api/admin/claims/$CLAIM_ID/check" \
  -H "content-type: application/json" \
  -d '{}'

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

Creates a claim with status `PENDING`, calculates the filing deadline, stores the deadline source URL and payer-rule verification date, and writes a `CLAIM_CREATED` audit entry in the same database transaction. `amountPaid` starts at `0.00`; no payment classification is created.

#### Request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `patientName` | string | Yes | 2–100 characters |
| `memberId` | string or null | No | Payer-assigned member ID, maximum 50 characters |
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
- all reconciliation fields, initially `null`

Validation failures return `400`.

---

### List claims

`GET /api/claims`

Returns claims sorted by the earliest applicable deadline, most urgent first. Terminal claims with no active deadline sort last. Ties are broken by newest claim first.

Voided duplicate claims are archived: they are excluded from the default queue and its totals unless the caller explicitly requests `status=VOID`.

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

The claim also carries the persisted reconciliation fields:

- `reconciliationContractualAdjustment`
- `reconciliationPatientResponsibility`
- `reconciliationDeniedAmount`
- `reconciliationUnderpayment`
- `reconciliationExpectedAllowed`
- `reconciliationSource`
- `reconciliationNote`
- `reconciliationReviewedBy`
- `reconciliationReviewedAt`

Use `paymentReconciliation()` on the server (or the claim sheet/PDF) to derive the
standard breakdown. The API stores the raw classification fields, not a nested
computed object.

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
| `memberId` | string or null | Payer-assigned member ID, maximum 50 characters |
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
- Updating `amountPaid` does **not** create a reconciliation classification. A paid claim without one uses the recorded-payment fallback described in [Payment reconciliation](#payment-reconciliation)

Returns `200` with the enriched claim, `400` for validation errors, or `404` if the claim does not exist.

---

### Save a payment reconciliation

`PATCH /api/claims/:id/reconciliation`

Saves a billing review of how the unpaid portion of a **paid** claim should be classified. This is the write endpoint behind the Payment reconciliation panel.

The endpoint:

- Requires the claim status to be `PAID`; any other status returns `400`
- Locks the claim row and writes the classification and audit entry in one transaction
- Rejects negative amounts and classification totals above the remaining balance
- Computes the unexplained remainder server-side
- Stores the source as `MANUAL`, with the current actor and timestamp
- Writes a `RECONCILIATION_UPDATED` audit entry containing the full breakdown and note

#### Request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `contractualAdjustment` | number or numeric string | Yes | Contract write-off / allowed-amount difference; ≥ 0 |
| `patientResponsibility` | number or numeric string | Yes | Deductible, copay, or coinsurance; ≥ 0 |
| `deniedAmount` | number or numeric string | Yes | Payer-denied amount; ≥ 0 |
| `underpayment` | number or numeric string | Yes | Paid below the allowed amount; ≥ 0 |
| `expectedAllowed` | number, numeric string, or null | No | Optional ERA 835 reference amount |
| `note` | string | No | Maximum 500 characters; stored as the review note |

All money fields are limited to `9,999,999.99`.

```json
{
  "contractualAdjustment": 100.0,
  "patientResponsibility": 40.0,
  "deniedAmount": 50.0,
  "underpayment": 30.0,
  "expectedAllowed": 1710.0,
  "note": "Checked against the ERA 835."
}
```

#### Response

`200 OK` with the enriched claim. Relevant fields after a successful save:

```json
{
  "id": "uuid",
  "status": "PAID",
  "amountBilled": "1900.00",
  "amountPaid": "1659.47",
  "reconciliationContractualAdjustment": "100.00",
  "reconciliationPatientResponsibility": "40.00",
  "reconciliationDeniedAmount": "50.00",
  "reconciliationUnderpayment": "30.00",
  "reconciliationExpectedAllowed": "1710.00",
  "reconciliationSource": "MANUAL",
  "reconciliationNote": "Checked against the ERA 835.",
  "reconciliationReviewedBy": "billing-reviewer",
  "reconciliationReviewedAt": "2026-12-09T10:00:00.000Z"
}
```

For the same numbers, the derived breakdown is:

| Bucket | Amount |
|---|---:|
| Billed | $1,900.00 |
| Paid | $1,659.47 |
| Remaining balance | $240.53 |
| Contractual adjustment | $100.00 |
| Patient responsibility | $40.00 |
| Denied amount | $50.00 |
| Underpayment | $30.00 |
| Unexplained difference | $20.53 |
| Classified total | $220.00 |
| **Recoverable at risk** | **$100.53** |

Returns:

- `400` for validation errors, a non-paid claim, or a classification total above the remaining balance
- `404` if the claim does not exist
- `200` with the enriched claim on success

---

### Delete a claim

`DELETE /api/claims/:id`

Deletes the claim and cascades to its AI cache entries and audit history. Returns `204 No Content` on success and `404` if the claim does not exist.

Deletion is an administrative escape hatch, not the duplicate workflow. Duplicate denials should be voided through `POST /api/claims/:id/duplicate` so the claim and its audit trail stay on file.

---

### Apply a correction

`POST /api/claims/:id/fix`

Applies a correction to a `CODING_ERROR` or `MISSING_INFO` denial, updates the claim to `CORRECTED`, and writes a `CORRECTION_APPLIED` audit entry in one transaction.

#### Request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `correction` | string | Yes | 5–500 characters |
| `updatedCptModifier` | string or null | No | Maximum 2 characters; empty string clears the field |
| `updatedPlaceOfService` | string or null | No | Maximum 2 characters; empty string clears the field |
| `updatedMemberId` | string or null | No | Maximum 50 characters; empty string clears the field |

#### Constraints

- The denial must resolve to `CODING_ERROR` or `MISSING_INFO`
- Claims with status `PAID` or `APPEAL_DENIED` cannot be corrected
- Returns `409` when the workflow does not allow a correction

Returns `200` with the enriched corrected claim.

---

### Record an appeal submission

`POST /api/claims/:id/appeal`

Marks an appeal as submitted, sets `appealSubmittedAt`, updates the status to `APPEAL_IN_PROGRESS`, and writes an `APPEAL_SUBMITTED` audit entry in one transaction.

The web UI wraps this route in the appeal packet flow: generate or edit a letter,
download it, simulate transmission, then post the submission with a generated
reference note. The route itself only records the submission state.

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

### Void a duplicate claim

`POST /api/claims/:id/duplicate`

Marks a claim that the payer denied as a duplicate with status `VOID`. The claim is archived rather than deleted: its denial details, audit history, AI analysis, and report remain available, but it leaves the active queue and no longer counts toward billed, collected, or at-risk totals. No new claim is submitted to the payer.

#### Request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `note` | string | No | Maximum 1000 characters; useful for recording the original claim reference |

#### Constraints

- Only claims with status `DENIED` and denial type `DUPLICATE` can be voided
- Repeating the request is idempotent: an already-voided claim is returned without another audit entry
- Returns `409` when the claim is not an actionable duplicate denial

Returns `200` with the enriched voided claim. The action writes a `DUPLICATE_VOIDED` audit entry in the same transaction.

---

### Download a claim PDF

`GET /api/claims/:id/pdf`

Generates a downloadable PDF containing:

- Claim and patient summary
- Denial details
- Filing, correction, and appeal deadlines with days remaining
- Deadline source URLs and verification date
- Payer guidance and portal details
- Payment reconciliation: remaining balance, contractual adjustment, patient responsibility, denied amount, underpayment, unexplained difference, recoverable amount, source, reviewer, and note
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
  "memberId": "TX-123456789",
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

Runs the mock ERA 835 engine described in [Mock ERA 835 simulator](#mock-era-835-simulator).

Only `PENDING` or `RESUBMITTED` claims can be checked; other statuses return `400`. A paid or denied result is persisted automatically. Denials set `denialReason`, `denialCode`, `denialType`, `denialDate`, and the correction and appeal deadlines. Payments set `amountPaid` plus the ERA 835 reconciliation fields. Every check writes an `INSURANCE_STATUS_CHECKED` audit entry.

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
| `memberId` | string or null | Payer-assigned member ID; maximum 50 characters |
| `denialReason` | string | Required when `status` is `DENIED`; 5–500 characters |
| `denialCode` | string | Maximum 10 characters |
| `denialDate` | date | Defaults to today for a new denial |
| `note` | string | Audit note only; not stored on the claim row |

Recording a denial computes `denialType` and the correction/appeal deadlines from the denial date. Each update writes a `MANUAL_UPDATE` audit entry.

Returns `200` with the updated claim, `400` for validation errors, or `404` if the claim does not exist.

---

## Mock ERA 835 simulator

The demo needs payer decisions without sending claims to real payers. The mock engine simulates an electronic remittance advice (ERA 835) response locally and persists the outcome as if a payer had adjudicated the claim.

### How to run it

- Dashboard: hover a Pending or Resubmitted claim row and click the refresh icon.
- Claim detail: use **Check status** when the next best action is a payer check.
- Admin console: open **Status check**, select a claim, and run the check.
- API: `POST /api/admin/claims/:id/check`.

The UI adds a short simulated connection sequence and displays generated ERA
reference and payment trace numbers. Those reference numbers are display-only
demo identifiers; they are not persisted or sent to a payer.

### Eligibility

Only claims in `PENDING` or `RESUBMITTED` status can be checked. This prevents
overwriting a paid, corrected, appealed, or closed claim.

### Outcome distribution

Each check makes one primary random roll:

| Outcome | Probability | Behavior |
|---|---:|---|
| `PAID` | 50% | Payment at 80–95% of billed amount |
| `PENDING` | 10% | No status change; payer is still processing |
| `DENIED` | 40% | Payer-specific weighted denial reason and code |

These probabilities create a realistic demo mix. They are not actuarial or
contractual rates.

### Paid response

For a paid result, the engine calculates:

```text
amountPaid          = billed × random rate between 0.80 and 0.95 (2 decimals)
contractualAdjustment = billed − amountPaid
patientResponsibility = 0.00
deniedAmount          = 0.00
underpayment          = 0.00
expectedAllowed       = amountPaid
```

The route then:

- Sets status `PAID`
- Persists `amountPaid`
- Persists the reconciliation fields with source `ERA_835`
- Stores an ERA note and marks the review as `ERA 835`
- Writes the `INSURANCE_STATUS_CHECKED` audit entry

Because the mock 835 has no patient responsibility or denied lines, those
buckets start at zero. A billing reviewer can refine the classification later
with the reconciliation endpoint.

### Denied response

A denial picks a weighted, payer-specific reason. Every scenario uses a real
claim adjustment reason code:

| Payer | Weighted denial scenarios (code — reason — weight) |
|---|---|
| Texas Medicaid (TMHP) | CO-197 prior auth — 35 · CO-27 eligibility — 25 · CO-4 missing telehealth modifier — 20 · CO-29 timely filing — 10 · CO-96 not covered — 10 |
| Superior HealthPlan | CO-197 prior auth for >31 visits — 40 · CO-27 eligibility — 25 · CO-4 missing telehealth modifier — 20 · CO-18 duplicate — 15 |
| Molina Healthcare TX | CO-197 prior auth — 40 · CO-27 eligibility — 25 · CO-11 invalid diagnosis — 20 · CO-16 missing information — 15 |
| BCBSTX STAR/CHIP | CO-197 prior auth — 30 · CO-96 not covered under STAR — 25 · CO-27 eligibility — 25 · CO-4 missing telehealth modifier — 20 |
| Medicare Part B | CO-50 not medically necessary — 30 · CO-11 invalid diagnosis — 25 · CO-27 eligibility — 25 · CO-18 duplicate — 20 |
| BCBSTX Commercial PPO | CO-197 prior auth — 35 · CO-96 not covered — 25 · CO-27 eligibility — 25 · CO-4 missing telehealth modifier — 15 |
| UnitedHealthcare | CO-197 prior auth — 40 · CO-27 eligibility — 20 · CO-29 timely filing — 20 · CO-4 missing telehealth modifier — 20 |
| Aetna | CO-197 prior auth — 35 · CO-96 not covered — 25 · CO-27 eligibility — 25 · CO-11 invalid CPT/diagnosis — 15 |
| Cigna | CO-197 prior auth — 35 · CO-4 missing telehealth modifier — 25 · CO-27 eligibility — 25 · CO-96 not covered — 15 |

Unknown payers fall back to the Texas Medicaid (TMHP) scenario table. Every
denial is also classified into a denial type and gets correction and appeal
deadlines starting from the denial date.

Before picking, the engine drops scenarios that contradict the claim's own
data: CO-4 unless the claim is a telehealth service that is missing a telehealth
modifier (`95`, `GT`, `93`, `FQ`, `GQ`), CO-197 when the payer's rules do not
require prior authorization, and CO-29 while the claim's filing deadline is
still open. Remaining weights are preserved and re-normalized; if every
scenario were excluded, the full payer table is used. The 50/10/40 outcome
split is unchanged.

### Pending response

A pending response leaves the claim status unchanged except for `updatedAt`. The
audit entry records that the payer is still processing. The user can run the
check again later.

### Persistence and audit

All outcomes are written in one transaction with the claim row locked:

- Claim state changes
- Reconciliation fields for payments
- Denial fields and deadline provenance for denials
- `INSURANCE_STATUS_CHECKED` audit entry

The engine is deterministic when a random function is injected, which lets unit
tests exercise Paid, Pending, Denied, payer-specific denial, and unknown-payer
paths without flaky tests.

### Limitations

- It does not parse a real X12 835 file
- It does not store line-level 835 adjustments
- It does not contact a payer, clearinghouse, or bank
- It only models one claim-level decision per check

---

## Payment reconciliation

Payment reconciliation answers a narrower and more important question than "how
much is left?":

> Of the unpaid balance, how much is actually recoverable revenue?

A billed amount is split into categories that are not interchangeable:

```text
billed = paid
       + contractual adjustment
       + patient responsibility
       + denied amount
       + underpayment
       + unexplained difference
```

### Bucket definitions

| Bucket | Meaning | Recoverable? |
|---|---|---|
| `contractualAdjustment` | Difference between billed and the payer's contracted allowed amount; a write-off | No |
| `patientResponsibility` | Deductible, copay, or coinsurance owed by the patient | No (not payer revenue) |
| `deniedAmount` | Services or lines denied by the payer | Yes |
| `underpayment` | Paid below the expected allowed amount | Yes |
| `unexplainedDifference` | Unclassified remainder of the balance | Yes, pending review |
| `paid` | Amount already received | N/A |

### Source precedence

The `paymentReconciliation()` function selects a source in this order:

| Source | When used | Behavior |
|---|---|---|
| `ERA_835` | A saved classification came from a mock ERA payment | Uses saved buckets; unexplained remainder is computed |
| `MANUAL` | A billing reviewer saved a classification | Uses saved buckets; unexplained remainder is computed |
| `OPEN_BALANCE` | Claim is not paid | Treats the full unpaid balance as denied/open; not recoverable if the appeal is closed |
| `RECORDED_PAYMENT` | Paid claim has no saved classification | Treats the unpaid difference as a contractual adjustment |

A saved `ERA_835` or `MANUAL` classification is only honored while the claim is
`PAID`. The reconciliation endpoint always writes `MANUAL`; the mock ERA check
writes `ERA_835`.

### Decisions and rules

These are deliberate product and accounting decisions:

1. **Contractual adjustments are never at risk.** A contractual write-off is not lost revenue. Counting it would inflate the dashboard and send the team chasing money that was never owed.
2. **Patient responsibility is never at risk.** It is a patient balance, not a payer recovery opportunity.
3. **Only denied, underpaid, and unexplained amounts are recoverable.** The service exposes this as `recoverableAtRisk`.
4. **No invented contract rate.** If a paid claim has no ERA 835 classification, the app does not guess an allowed amount. It treats the remaining difference as a contractual adjustment and returns `RECORDED_PAYMENT`. This is conservative: it avoids claiming recoverable revenue the app cannot prove.
5. **The unexplained remainder is computed server-side.** A reviewer can classify only four buckets. The API calculates `unexplained = remaining − classified` and never lets the client supply it.
6. **Over-classification is blocked.** The four input buckets may not exceed `billed − paid`. The UI disables save and shows the excess; the API returns `400` if the rule is bypassed.
7. **Classification is a human review workflow.** Only paid claims can be reviewed. Each save records the actor, timestamp, note, and an audit entry.
8. **Appeal-denied balances are not recoverable.** They remain visible as an unrecovered open balance, but the dashboard does not count them as at risk.
9. **A closed appeal stays closed.** `APPEAL_DENIED` is terminal in the current model. The reconciliation display explains that the balance is unrecovered, not recoverable.
10. **Money is calculated in integer cents.** Postgres numeric strings are converted to cents for arithmetic; returned values are always two-decimal strings.

### Worked example

A claim billed at **$1,900.00** is paid **$1,659.47**, leaving **$240.53**.

A reviewer classifies:

- Contractual adjustment: **$100.00**
- Patient responsibility: **$40.00**
- Denied amount: **$50.00**
- Underpayment: **$30.00**

The server computes:

```text
classified total       = 100 + 40 + 50 + 30 = 220.00
unexplained difference = 240.53 − 220.00 = 20.53
recoverable at risk    = 50 + 30 + 20.53 = 100.53
```

The contractual and patient amounts are excluded from recoverable revenue even
though they explain most of the balance.

### Dashboard at-risk behavior

`GET /api/dashboard` applies the same policy:

- **Paid claims:** add only `recoverableAtRisk` from the saved classification (or the fallback calculation).
- **Denied, corrected, resubmitted, or appeal-in-progress claims:** add the outstanding billed-minus-paid balance.
- **Pending claims:** add the outstanding balance only when the primary deadline is `RED` or `EXPIRED`.
- **Appeal denied:** add nothing.
- **Contractual adjustments and patient responsibility:** never add to at risk.

### Where it appears

- Claim detail sheet, when status is `PAID` or a payment has been recorded
- Admin console KPI cards (aggregate at-risk total)
- Dashboard KPI cards and claim-row risk subtotal
- PDF claim report
- Claim API responses through the `reconciliation*` fields

### Limitations

- Reconciliation is claim-level, not line-level
- The app does not parse an 835 file or auto-apply CARC/RARC adjustments
- Patient responsibility is tracked but not posted to a patient ledger
- `expectedAllowed` is reference metadata; it does not drive the classification
- A paid claim with a recorded payment but no ERA data is deliberately treated conservatively

---

## Dashboard API

`GET /api/dashboard`

Returns summary totals for the dashboard header and KPI cards.

| Field | Description |
|---|---|
| `totalClaims` | Total number of active claims; voided duplicates are excluded |
| `paid` | Claims with status `PAID` |
| `pending` | Claims with status `PENDING` |
| `denied` | Claims with status `DENIED` |
| `appealInProgress` | Claims with status `APPEAL_IN_PROGRESS` |
| `corrected` | Claims with status `CORRECTED` |
| `resubmitted` | Claims with status `RESUBMITTED` |
| `appealDenied` | Claims with status `APPEAL_DENIED` |
| `totalBilled` | Sum of billed amounts |
| `totalPaid` | Sum of paid amounts |
| `atRisk` | Recoverable amount on paid claims plus outstanding amounts on open risk claims; excludes contractual and patient responsibility |
| `urgentToday` | Claims whose earliest deadline is `RED` |
| `expired` | Claims whose earliest deadline is `EXPIRED` |
| `asOf` | Current local date used for deadline calculations |

Voided duplicate claims are excluded from every dashboard total, including billed, paid, and at-risk amounts.

---

## AI API

All AI endpoints accept a claim ID and return structured, schema-validated JSON. They check the AI cache first, then try the providers in your configured `AI_PROVIDER_CHAIN` order, and finally use the deterministic rules engine if no external provider returns a valid response.

### Common request body

| Field | Type | Required | Notes |
|---|---|---|---|
| `claimId` | UUID | Yes | Claim to analyze |
| `provider` | enum | No | `openrouter`, `gemini`, `groq`, `openai`, or `claude`; pins that provider instead of using the cascade |
| `refresh` | boolean | No | Bypass the cache and regenerate, defaults to `false` |

### Common response fields

| Field | Description |
|---|---|
| `claimId` | Claim UUID |
| `cached` | Whether the response came from the cache |
| `provider` | Provider that produced the response, or the primary provider when `fallback:rule-based` is returned |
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
| `VOID` | Duplicate claim voided and archived; terminal |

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

### Audit actions

| Action | Written by |
|---|---|
| `CLAIM_CREATED` | Generic or admin claim creation |
| `STATUS_CHANGED` | Generic claim update when status changes |
| `CLAIM_UPDATED` | Generic claim update without a status change |
| `CORRECTION_APPLIED` | Code fix endpoint |
| `APPEAL_SUBMITTED` | Appeal endpoint |
| `INSURANCE_STATUS_CHECKED` | Mock ERA check |
| `DUPLICATE_VOIDED` | Duplicate claim endpoint |
| `MANUAL_UPDATE` | Admin manual override |
| `RECONCILIATION_UPDATED` | Payment reconciliation endpoint |

---

## AI caching and fallback behavior

AI responses are cached in PostgreSQL per claim and suggestion type.

A cache entry is reused only when all of these match:

- Claim fingerprint (claim fields plus prompt-specific inputs)
- Suggestion type
- Prompt version
- Whether a rule-based fallback is expected
- The provider/model pair that actually generated the row is compatible with the current plan (a pinned provider must match exactly; otherwise the stored pair must be one the current provider chain could produce)

The claim fingerprint is a SHA-256 hash of the claim fields that affect the prompt, plus prompt-specific inputs such as today's date for appeal letters. Changing relevant claim data invalidates the cache automatically. Changing the configured providers or models also invalidates it: the cache stores the model that actually generated each response, so a row from a model that is no longer in the active chain (for example, a stale cascade result) is regenerated rather than served. The actual provider and model are stored with the response for provenance.

When an external provider is configured, a previous rule-based response is not reused automatically; the next request tries the AI chain again. When no provider is available, the cached rule-based response is returned. `refresh: true` bypasses the existing cache and replaces it with a new result.

### Fallback mode

With the default `AI_PROVIDER_CHAIN`, AI calls are attempted in this order:

1. Gemini (`GOOGLE_AI_API_KEY`, model `GEMINI_MODEL`)
2. Groq (`GROQ_AI_API_KEY`, model `GROQ_MODEL`)
3. OpenRouter (`OPENROUTER_API_KEY`, model `OPENROUTER_MODEL`)
4. The deterministic rules engine

Each provider gets a bounded timeout (`AI_PROVIDER_TIMEOUT_MS`). A provider is skipped when its key is missing, the request fails, the output is not valid JSON, or the response fails schema validation. The next provider is then tried.

The deterministic rules engine is used when:

- No provider API key is configured
- `AI_DISABLE_EXTERNAL` is enabled
- Every provider in the chain fails or returns invalid output

Fallback responses are schema-valid, labeled with `usedFallback: true`, and return the model name `fallback:rule-based`. When Gemini fails but a later provider such as Groq or OpenRouter succeeds, the response includes a `warning` explaining the cascade, and the model field identifies the provider that actually answered. AI-generated official links are restricted to the curated payer reference set so that the model cannot invent official-looking URLs.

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
- Paid claims that exercise the recorded-payment reconciliation fallback
- Chronological audit history for every claim

The seed refuses to overwrite an existing database unless `--reset` or `SEED_RESET=1` is used.

Seed data is synthetic. No real patient information is included.

To explore the reconciliation review flow, run a status check on a Pending claim
until it returns Paid, or open a seeded Paid claim and click **Review** in the
Payment reconciliation panel.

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

The current suite contains **148 tests across 14 files** (10 unit suites and 4
integration suites) covering:

- Deadline calculations and urgency rules
- Denial classification
- Zod request, date, money, and AI-response validation
- Claims CRUD, pagination, search, and filtering
- Duplicate voiding, idempotency, audit history, and archive filtering
- Admin claim creation, mock insurance checks, and manual overrides
- Mock ERA 835 outcomes, payer scenarios, and deterministic random injection
- Payment reconciliation bucket math, fallback policy, and recoverable amounts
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

If integration tests return `500` responses or fail on the dashboard suite, the
test database usually has not had the latest migration applied. Re-run the
command above and seed if needed.

The GitHub Actions workflow creates a PostgreSQL 16 service, applies migrations, seeds the database, runs typecheck and lint, runs unit and integration tests, reports coverage, and builds the application.

---

## Operational notes and design decisions

- The API is intentionally unauthenticated in this implementation. Add authentication and authorization before exposing it publicly.
- Send `x-user-name` to attribute audit entries to a human reviewer; the web UI sends a demo actor automatically.
- Payer rules and source URLs are snapshots of the researched rule set. Re-verify them against the payer portal before acting on a deadline.
- AI responses are decision support, not legal, medical, or billing advice.
- `AI_DISABLE_EXTERNAL=true` is recommended for demos and CI so behavior is deterministic and no paid API calls occur.
- The ERA 835 response, appeal transmission, payer acknowledgement, and payment trace are simulated. No live payer is contacted.
- Duplicate claims are voided, not deleted. Payer rules and audit requirements expect the denial and its history to stay on file; the void removes the duplicate from the active work queue without pretending it never existed.
- Payment reconciliation is conservative by design: unknown contract rates are treated as contractual adjustments rather than recoverable revenue.
- Contractual adjustments and patient responsibility are excluded from at-risk totals.
- The PDF endpoint includes AI analysis only when the claim has denial information.
- The homepage at `/` is the product front door; `/dashboard` is the primary work surface, and `/admin` contains claim creation, manual updates, and the status-check simulator.
- The app serves both the product UI and the API. Use this README or the route table above for the API surface.
