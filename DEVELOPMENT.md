# Local development

## Prerequisites

- Node.js 20+
- Docker (or a local PostgreSQL 16 instance)

## Setup

### Docker (one command)

```bash
./run.sh app          # production build + PostgreSQL + migrations
./run.sh -dev app     # hot-reload dev server + seeded demo data
./run.sh logs         # follow container logs
./run.sh close        # stop containers, keep database volume
./run.sh delete       # delete containers and all volumes
```

Docker always uses the bundled PostgreSQL container. AI keys from `.env` or
`.env.local` are passed through; without keys the deterministic fallback is
used. See the README for ports and `SEED_RESET=1`.

### Local Node.js

```bash
npm install
cp .env.example .env.local
# If you don't already have PostgreSQL 16 on localhost:5432:
docker compose -f docker-compose.yml -f docker-compose.db-port.yml up -d postgres
npm run db:migrate
npm run db:seed
npm run dev
```

The API is available at `http://localhost:3000`. Open `/` for the product
homepage, `/dashboard` for the claims dashboard, and `/docs` for product and
developer documentation.

`npm run db:seed` loads 30 synthetic claims across Texas Medicaid MCOs,
Medicare, and commercial payers. Re-run it with `-- --reset` to replace the
data. The seed creates both claims and audit history.

## Environment

- `DATABASE_URL` defaults to the Docker credentials in `.env.example`.
- `AI_DISABLE_EXTERNAL=true` forces the deterministic rule-based AI fallback.
  This is the default for CI, so no API key is required.
- To use live models, set the provider keys and set
  `AI_DISABLE_EXTERNAL=false`. Providers are tried in `AI_PROVIDER_CHAIN`
  order; the default is `gemini,groq,openrouter`. Set `GROQ_AI_API_KEY`
  (or `GROQ_API_KEY`) for the Groq fallback, and
  `OPENROUTER_MODEL=openrouter/free` to test OpenRouter without paid credits.
  An explicit `provider` field in an AI request pins that provider instead of
  using the cascade.
- Each provider has an `AI_PROVIDER_TIMEOUT_MS` timeout (25 seconds by
  default) before the next provider in the chain is tried.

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
