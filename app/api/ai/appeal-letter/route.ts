import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { apiError, notFound, readJson } from "@/lib/api/errors";
import { getAppealLetter } from "@/lib/ai/service";
import { db } from "@/lib/db";
import { claims } from "@/lib/db/schema";
import { aiSuggestionRequestSchema } from "@/lib/validators/claim";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const parsed = aiSuggestionRequestSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const [claim] = await db
      .select()
      .from(claims)
      .where(eq(claims.id, parsed.data.claimId))
      .limit(1);

    if (!claim) throw notFound("Claim not found");

    const result = await getAppealLetter(claim, {
      provider: parsed.data.provider,
      refresh: parsed.data.refresh,
    });

    return NextResponse.json({
      claimId: claim.id,
      letter: result.data.letter,
      cached: result.cached,
      provider: result.provider,
      model: result.model,
      promptVersion: result.promptVersion,
      generatedAt: result.generatedAt,
      usedFallback: result.usedFallback,
      warning: result.warning,
    });
  } catch (error) {
    return apiError(error);
  }
}
