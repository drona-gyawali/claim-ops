import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { POST as suggest } from "@/app/api/ai/suggest/route";
import { POST as appealLetter } from "@/app/api/ai/appeal-letter/route";
import { POST as detectFix } from "@/app/api/ai/detect-fix/route";
import { GET as claimPdf } from "@/app/api/claims/[id]/pdf/route";
import { POST as createClaim } from "@/app/api/claims/route";
import { PATCH as patchClaim } from "@/app/api/claims/[id]/route";
import { db } from "@/lib/db";
import { aiSuggestions } from "@/lib/db/schema";
import {
  cleanupClaims,
  closeDatabase,
  describeIfDatabase,
  getRequest,
  idContext,
  jsonRequest,
  uniqueRunId,
} from "./helpers";

describeIfDatabase("AI routes", () => {
  const createdIds: string[] = [];
  let claimId: string;
  const runId = uniqueRunId();

  beforeAll(async () => {
    const createRes = await createClaim(
      jsonRequest("/api/claims", "POST", {
        patientName: `IT AI ${runId} Patient`,
        serviceDate: "2026-11-01",
        serviceType: "Individual Therapy 60 min (Telehealth)",
        cptCode: "90837",
        icdCode: "F32.1",
        diagnosisLabel: "Major Depressive Disorder",
        providerName: "Dr. AI Test",
        insurer: "TX_MEDICAID_TMHP",
        insurerLabel: "Texas Medicaid (TMHP)",
        amountBilled: 320,
        cptModifier: null,
        placeOfService: "11",
      }),
    );
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    claimId = created.id;
    createdIds.push(claimId);

    const denyRes = await patchClaim(
      jsonRequest(`/api/claims/${claimId}`, "PATCH", {
        status: "DENIED",
        denialReason: "Missing modifier 95 for telehealth service",
        denialCode: "CO-4",
        denialDate: "2026-11-20",
      }),
      idContext(claimId),
    );
    expect(denyRes.status).toBe(200);
    const denied = await denyRes.json();
    expect(denied.denialType).toBe("CODING_ERROR");
    expect(denied.appealDeadline).toBe("2027-03-20");
  });

  afterAll(async () => {
    await cleanupClaims(createdIds);
    await closeDatabase();
  });

  it("returns structured, schema-valid denial analysis and caches it", async () => {
    const first = await suggest(
      jsonRequest("/api/ai/suggest", "POST", { claimId }),
    );
    expect(first.status).toBe(200);
    const firstBody = await first.json();

    expect(firstBody.cached).toBe(false);
    expect(firstBody.usedFallback).toBe(true);
    expect(firstBody.model).toBe("fallback:rule-based");
    expect(firstBody.promptVersion).toBe("denial-analysis.v2");
    expect(firstBody.warning).toBeTruthy();
    expect(firstBody.analysis.denialType).toBe("CODING_ERROR");
    expect(firstBody.analysis.denialReason).toBeTruthy();
    expect(firstBody.analysis.evidence.length).toBeGreaterThan(0);
    expect(firstBody.analysis.recommendedActions.length).toBeGreaterThan(0);
    expect(Array.isArray(firstBody.analysis.requiredDocuments)).toBe(true);
    expect(firstBody.analysis.officialLinks.length).toBeGreaterThan(0);
    expect(
      firstBody.analysis.officialLinks.every(
        (link: { url: string }) => link.url.startsWith("https://"),
      ),
    ).toBe(true);
    expect(Array.isArray(firstBody.analysis.uncertainties)).toBe(true);
    expect(firstBody.analysis.disclaimer).toBeTruthy();

    const second = await suggest(
      jsonRequest("/api/ai/suggest", "POST", { claimId }),
    );
    const secondBody = await second.json();
    expect(secondBody.cached).toBe(true);
    expect(secondBody.analysis).toEqual(firstBody.analysis);
    expect(secondBody.generatedAt).toBeTruthy();

    const refreshed = await suggest(
      jsonRequest("/api/ai/suggest", "POST", { claimId, refresh: true }),
    );
    const refreshedBody = await refreshed.json();
    expect(refreshedBody.cached).toBe(false);
  });

  it("invalidates the cache when prompt-relevant claim data changes", async () => {
    const before = await suggest(
      jsonRequest("/api/ai/suggest", "POST", { claimId }),
    );
    expect((await before.json()).cached).toBe(true);

    const patchRes = await patchClaim(
      jsonRequest(`/api/claims/${claimId}`, "PATCH", {
        denialReason: "Missing modifier 95 for a live video telehealth visit",
      }),
      idContext(claimId),
    );
    expect(patchRes.status).toBe(200);

    const after = await suggest(
      jsonRequest("/api/ai/suggest", "POST", { claimId }),
    );
    const afterBody = await after.json();
    expect(afterBody.cached).toBe(false);
    expect(afterBody.analysis.denialReason).toBe(
      "Missing modifier 95 for a live video telehealth visit",
    );
  });

  it("validates AI request bodies and unknown claims", async () => {
    const invalid = await suggest(
      jsonRequest("/api/ai/suggest", "POST", { claimId: "nope" }),
    );
    expect(invalid.status).toBe(400);

    const unknown = await suggest(
      jsonRequest("/api/ai/suggest", "POST", {
        claimId: "00000000-0000-0000-0000-000000000000",
      }),
    );
    expect(unknown.status).toBe(404);
  });

  it("generates and caches an appeal letter", async () => {
    const first = await appealLetter(
      jsonRequest("/api/ai/appeal-letter", "POST", { claimId }),
    );
    expect(first.status).toBe(200);
    const firstBody = await first.json();
    expect(firstBody.cached).toBe(false);
    expect(firstBody.usedFallback).toBe(true);
    expect(firstBody.letter).toContain("IT AI");
    expect(firstBody.letter).toContain("Appeals");
    expect(firstBody.letter.length).toBeGreaterThan(200);

    const second = await appealLetter(
      jsonRequest("/api/ai/appeal-letter", "POST", { claimId }),
    );
    const secondBody = await second.json();
    expect(secondBody.cached).toBe(true);
    expect(secondBody.letter).toBe(firstBody.letter);
  });

  it("detects a code fix and stores all three cache entries", async () => {
    const res = await detectFix(
      jsonRequest("/api/ai/detect-fix", "POST", { claimId }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.fix.isCodeFix).toBe(true);
    expect(body.fix.updatedCptModifier).toBe("95");
    expect(body.fix.updatedPlaceOfService).toBe("02");
    expect(body.fix.denialType).toBe("CODING_ERROR");
    expect(body.fix.canAutoApply).toBe(true);
    expect(body.cached).toBe(false);

    const cached = await detectFix(
      jsonRequest("/api/ai/detect-fix", "POST", { claimId }),
    );
    expect((await cached.json()).cached).toBe(true);

    const rows = await db
      .select()
      .from(aiSuggestions)
      .where(eq(aiSuggestions.claimId, claimId));
    expect(rows).toHaveLength(3);
    const analysisRow = rows.find(
      (row) => row.suggestionType === "DENIAL_ANALYSIS",
    );
    expect(analysisRow).toBeDefined();
    expect(analysisRow?.promptVersion).toBe("denial-analysis.v2");
    expect(analysisRow?.claimFingerprint).toHaveLength(64);
    expect(analysisRow?.usedFallback).toBe(true);
    expect(JSON.parse(analysisRow?.content ?? "{}").denialType).toBe(
      "CODING_ERROR",
    );
  });

  it("generates a downloadable PDF with AI analysis and references", async () => {
    const res = await claimPdf(
      getRequest(`/api/claims/${claimId}/pdf`),
      idContext(claimId),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toContain("attachment");
    expect(res.headers.get("x-ai-model")).toBeTruthy();

    const buffer = await res.arrayBuffer();
    expect(buffer.byteLength).toBeGreaterThan(4_000);
    expect(
      new TextDecoder().decode(new Uint8Array(buffer).slice(0, 5)),
    ).toBe("%PDF-");
  });

  it("returns 404 for a PDF for an unknown claim", async () => {
    const id = "00000000-0000-0000-0000-000000000000";
    const res = await claimPdf(
      getRequest(`/api/claims/${id}/pdf`),
      idContext(id),
    );
    expect(res.status).toBe(404);
  });
});
