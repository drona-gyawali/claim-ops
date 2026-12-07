import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

// Tests must never call paid AI providers, even if developer keys are present.
process.env.AI_DISABLE_EXTERNAL = "true";

// Keep local integration tests on the dedicated test database.
const databaseUrl = process.env.DATABASE_URL;
if (databaseUrl && /\/athon_billing$/.test(databaseUrl)) {
  process.env.DATABASE_URL = databaseUrl.replace(
    /\/athon_billing$/,
    "/athon_billing_test",
  );
}
