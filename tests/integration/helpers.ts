import { NextRequest } from "next/server";
import { describe } from "vitest";
import { inArray } from "drizzle-orm";
import { closeDb, db } from "@/lib/db";
import { claims } from "@/lib/db/schema";

export const hasDatabase = Boolean(process.env.DATABASE_URL);
export const describeIfDatabase = hasDatabase ? describe : describe.skip;

export const API_BASE = "http://localhost:3000";

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export function jsonRequest(
  path: string,
  method: string,
  body?: unknown,
): NextRequest {
  return new NextRequest(apiUrl(path), {
    method,
    headers:
      body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function getRequest(path: string): NextRequest {
  return new NextRequest(apiUrl(path));
}

export function idContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

export async function cleanupClaims(ids: string[]): Promise<void> {
  if (!hasDatabase || ids.length === 0) return;
  try {
    await db.delete(claims).where(inArray(claims.id, ids));
  } catch (error) {
    console.warn("Integration cleanup failed", error);
  }
}

export async function closeDatabase(): Promise<void> {
  if (!hasDatabase) return;
  try {
    await closeDb();
  } catch (error) {
    console.warn("Database close failed", error);
  }
}

export function uniqueRunId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
