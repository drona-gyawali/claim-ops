import { and, eq } from "drizzle-orm";
import type { z } from "zod";
import { db } from "@/lib/db";
import { aiSuggestions, type AISuggestion } from "@/lib/db/schema";
import type { AISuggestionType, AIProvider } from "@/lib/domain";

export interface CacheIdentity {
  claimId: string;
  suggestionType: AISuggestionType;
  claimFingerprint: string;
  promptVersion: string;
  provider: AIProvider;
  modelUsed: string;
}

export interface CacheReadResult<T> {
  row: AISuggestion;
  data: T;
}

export async function readAISuggestion<S extends z.ZodTypeAny>(
  identity: CacheIdentity,
  schema: S,
): Promise<CacheReadResult<z.infer<S>> | null> {
  const [row] = await db
    .select()
    .from(aiSuggestions)
    .where(
      and(
        eq(aiSuggestions.claimId, identity.claimId),
        eq(aiSuggestions.suggestionType, identity.suggestionType),
      ),
    )
    .limit(1);

  if (!row) return null;

  const identityMatches =
    row.claimFingerprint === identity.claimFingerprint &&
    row.promptVersion === identity.promptVersion &&
    row.provider === identity.provider &&
    row.modelUsed === identity.modelUsed;

  if (!identityMatches) return null;

  try {
    const parsed = schema.safeParse(JSON.parse(row.content));
    if (!parsed.success) {
      // Corrupt/stale cache entry — remove it so the next write can heal it.
      await db.delete(aiSuggestions).where(eq(aiSuggestions.id, row.id));
      return null;
    }
    return { row, data: parsed.data };
  } catch {
    await db.delete(aiSuggestions).where(eq(aiSuggestions.id, row.id));
    return null;
  }
}

export interface CacheWriteInput extends CacheIdentity {
  content: unknown;
  usedFallback: boolean;
}

export async function writeAISuggestion(input: CacheWriteInput): Promise<void> {
  const now = new Date();
  await db
    .insert(aiSuggestions)
    .values({
      claimId: input.claimId,
      suggestionType: input.suggestionType,
      content: JSON.stringify(input.content),
      claimFingerprint: input.claimFingerprint,
      promptVersion: input.promptVersion,
      provider: input.provider,
      modelUsed: input.modelUsed,
      usedFallback: input.usedFallback,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [aiSuggestions.claimId, aiSuggestions.suggestionType],
      set: {
        content: JSON.stringify(input.content),
        claimFingerprint: input.claimFingerprint,
        promptVersion: input.promptVersion,
        provider: input.provider,
        modelUsed: input.modelUsed,
        usedFallback: input.usedFallback,
        updatedAt: now,
      },
    });
}
