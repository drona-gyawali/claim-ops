import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { apiError, notFound } from "@/lib/api/errors";
import { getDenialAnalysis } from "@/lib/ai/service";
import { db } from "@/lib/db";
import { claims } from "@/lib/db/schema";
import { buildClaimReportPdf, type PdfAnalysisContext } from "@/lib/pdf/claim-report";
import { claimIdSchema } from "@/lib/validators/claim";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const parsedId = claimIdSchema.safeParse((await context.params).id);
    if (!parsedId.success) throw notFound("Claim not found");

    const [claim] = await db
      .select()
      .from(claims)
      .where(eq(claims.id, parsedId.data))
      .limit(1);

    if (!claim) throw notFound("Claim not found");

    let analysis: PdfAnalysisContext | null = null;
    const hasDenialInfo =
      claim.denialReason || claim.denialCode || claim.denialDate;

    if (hasDenialInfo) {
      const refresh =
        new URL(request.url).searchParams.get("refresh") === "true";
      const result = await getDenialAnalysis(claim, { refresh });
      analysis = {
        analysis: result.data,
        model: result.model,
        cached: result.cached,
        usedFallback: result.usedFallback,
      };
    }

    const pdf = await buildClaimReportPdf(claim, { analysis });
    const filename = `claim-${claim.id.slice(0, 8)}-report.pdf`;

    return new NextResponse(Buffer.from(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
        "X-AI-Model": analysis?.model ?? "none",
        "X-AI-Cached": analysis ? String(analysis.cached) : "false",
        "X-AI-Fallback": analysis ? String(analysis.usedFallback) : "false",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
