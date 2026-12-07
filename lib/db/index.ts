import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  __athonBillingPool?: Pool;
};

export const pool =
  globalForDb.__athonBillingPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30_000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__athonBillingPool = pool;
}

export const db = drizzle(pool, { schema });
export type DB = typeof db;

/**
 * Close the pool. Used by scripts and test teardown so the process can exit.
 */
export async function closeDb(): Promise<void> {
  await pool.end();
  if (globalForDb.__athonBillingPool === pool) {
    delete globalForDb.__athonBillingPool;
  }
}
