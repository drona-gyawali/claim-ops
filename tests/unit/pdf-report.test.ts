import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { fallbackDenialAnalysis } from "@/lib/ai/fallbacks";
import { buildClaimReportPdf } from "@/lib/pdf/claim-report";
import { makeDeniedClaim } from "../fixtures/claim";

describe("claim report PDF", () => {
  it("generates a valid multi-section PDF with AI analysis and references", async () => {
    const claim = makeDeniedClaim();
    const analysis = fallbackDenialAnalysis(claim);

    const bytes = await buildClaimReportPdf(claim, {
      analysis: {
        analysis,
        model: "fallback:rule-based",
        cached: false,
        usedFallback: true,
      },
    });

    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    expect(bytes.byteLength).toBeGreaterThan(4_000);

    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(1);
    expect(pdf.getTitle()).toContain("Claim");
  });

  it("generates a summary PDF even without denial analysis", async () => {
    const claim = makeDeniedClaim();
    const bytes = await buildClaimReportPdf(claim, { analysis: null });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(1);
  });
});
