# Local development

## Prerequisites

- Node.js 20+
- Docker (or a local PostgreSQL 16 instance)

## Setup

```bash
npm install
cp .env.example .env.local
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev
```

The API is available at `http://localhost:3000`. Open `/` for a short endpoint
index.

`npm run db:seed` loads 30 synthetic claims across Texas Medicaid MCOs,
Medicare, and commercial payers. Re-run it with `-- --reset` to replace the
data. The seed creates both claims and audit history.

## Environment

- `DATABASE_URL` defaults to the Docker credentials in `.env.example`.
- `AI_DISABLE_EXTERNAL=true` forces the deterministic rule-based AI fallback.
  This is the default for local development and CI, so no API key is required.
- To use a live model, set the provider key and set
  `AI_DISABLE_EXTERNAL=false`. `AI_DEFAULT_PROVIDER` accepts `gemini`,
  `openai`, or `claude`.

## Checks

```bash
npm run typecheck
npm run lint
npm run test:unit
npm run test:integration
npm run test
npm run build
```

Integration tests use `athon_billing_test` when `DATABASE_URL` ends in
`/athon_billing`. They skip automatically when no database is configured.
External AI calls are always disabled during tests.
