import { afterAll, describe, expect, it } from "vitest";
import {
  GET as listClaims,
  POST as createClaim,
} from "@/app/api/claims/route";
import {
  DELETE as deleteClaim,
  GET as getClaim,
  PATCH as patchClaim,
} from "@/app/api/claims/[id]/route";
import { POST as submitAppeal } from "@/app/api/claims/[id]/appeal/route";
import { POST as voidDuplicate } from "@/app/api/claims/[id]/duplicate/route";
import { POST as applyFix } from "@/app/api/claims/[id]/fix/route";
import { PATCH as patchReconciliation } from "@/app/api/claims/[id]/reconciliation/route";
import {
  cleanupClaims,
  closeDatabase,
  describeIfDatabase,
  getRequest,
  idContext,
  jsonRequest,
  uniqueRunId,
} from "./helpers";

describeIfDatabase("claims API", () => {
  const createdIds: string[] = [];
  const runId = uniqueRunId();
  const search = `IT Claims ${runId}`;

  function claimPayload(name: string) {
    return {
      patientName: `${search} ${name}`,
      memberId: `MEM-${runId}`,
      serviceDate: "2026-11-01",
      serviceType: "Individual Therapy 60 min",
      cptCode: "90837",
      icdCode: "F41.1",
      diagnosisLabel: "Generalized Anxiety Disorder",
      providerName: "Dr. Test Provider",
      insurer: "TX_MEDICAID_TMHP",
      insurerLabel: "Texas Medicaid (TMHP)",
      amountBilled: 280,
      cptModifier: null,
      placeOfService: "11",
    };
  }

  afterAll(async () => {
    await cleanupClaims(createdIds);
    await closeDatabase();
  });

  it("creates a claim with a computed filing deadline", async () => {
    const res = await createClaim(
      jsonRequest("/api/claims", "POST", claimPayload("Primary")),
    );
    expect(res.status).toBe(201);

    const body = await res.json();
    expect(body.id).toBeDefined();
    expect(body.status).toBe("PENDING");
    expect(body.filingDeadline).toBe("2027-02-04");
    expect(body.amountBilled).toBe("280.00");
    expect(body.amountPaid).toBe("0.00");
    expect(body.memberId).toBe(`MEM-${runId}`);
    expect(body.payerRulesVerifiedAt).toBe("2026-12-10");
    expect(body.filingDeadlineSourceUrl).toMatch(/^https:\/\//);
    expect(body.urgency).toBeDefined();

    createdIds.push(body.id);
  });

  it("rejects invalid CPT codes with 400", async () => {
    const res = await createClaim(
      jsonRequest("/api/claims", "POST", {
        ...claimPayload("Bad CPT"),
        cptCode: "INVALID",
      }),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });

  it("rejects impossible calendar dates with 400", async () => {
    const res = await createClaim(
      jsonRequest("/api/claims", "POST", {
        ...claimPayload("Bad Date"),
        serviceDate: "2026-02-30",
      }),
    );
    expect(res.status).toBe(400);
  });

  it("paginates and filters search results", async () => {
    for (const suffix of ["Second", "Third"]) {
      const res = await createClaim(
        jsonRequest("/api/claims", "POST", claimPayload(suffix)),
      );
      expect(res.status).toBe(201);
      const body = await res.json();
      createdIds.push(body.id);
    }

    const first = await listClaims(
      getRequest(
        `/api/claims?search=${encodeURIComponent(search)}&page=1&pageSize=2`,
      ),
    );
    expect(first.status).toBe(200);
    const firstBody = await first.json();
    expect(firstBody.total).toBe(3);
    expect(firstBody.claims).toHaveLength(2);
    expect(firstBody.page).toBe(1);
    expect(firstBody.pageSize).toBe(2);
    expect(firstBody.totalPages).toBe(2);
    expect(firstBody.hasMore).toBe(true);

    const second = await listClaims(
      getRequest(
        `/api/claims?search=${encodeURIComponent(search)}&page=2&pageSize=2`,
      ),
    );
    const secondBody = await second.json();
    expect(secondBody.claims).toHaveLength(1);
    expect(secondBody.hasMore).toBe(false);
  });

  it("filters by status and validates filters", async () => {
    const res = await listClaims(
      getRequest(
        `/api/claims?search=${encodeURIComponent(search)}&status=PENDING`,
      ),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.total).toBe(3);
    body.claims.forEach((claim: { status: string }) => {
      expect(claim.status).toBe("PENDING");
    });

    const invalid = await listClaims(
      getRequest("/api/claims?status=LOST"),
    );
    expect(invalid.status).toBe(400);
  });

  it("returns detail with payer intelligence and audit history", async () => {
    const id = createdIds[0];
    const res = await getClaim(getRequest(`/api/claims/${id}`), idContext(id));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.payerNote).toBeTruthy();
    expect(body.portalUrl).toMatch(/^https:\/\//);
    expect(body.requiresPriorAuth).toBe(true);
    expect(body.officialReferences.length).toBeGreaterThan(0);
    expect(Array.isArray(body.auditLog)).toBe(true);
    expect(
      body.auditLog.some(
        (entry: { action: string }) => entry.action === "CLAIM_CREATED",
      ),
    ).toBe(true);
  });

  it("updates denial metadata and computes both deadlines in a transaction", async () => {
    const id = createdIds[0];
    const res = await patchClaim(
      jsonRequest(`/api/claims/${id}`, "PATCH", {
        status: "DENIED",
        denialReason: "Prior Authorization Not Obtained",
        denialCode: "CO-197",
        denialDate: "2026-11-20",
        note: "Denial received",
      }),
      idContext(id),
    );
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.status).toBe("DENIED");
    expect(body.denialType).toBe("PRIOR_AUTH");
    expect(body.appealDeadline).toBe("2027-03-20");
    expect(body.correctionDeadline).toBe("2027-03-20");
    expect(body.appealDeadlineSourceUrl).toMatch(/^https:\/\//);
    expect(body.daysUntilAppealDeadline).toBeTypeOf("number");
    expect(body.urgency).toBeDefined();

    const detail = await getClaim(
      getRequest(`/api/claims/${id}`),
      idContext(id),
    );
    const detailBody = await detail.json();
    const statusEntry = detailBody.auditLog.find(
      (entry: { action: string }) => entry.action === "STATUS_CHANGED",
    );
    expect(statusEntry).toBeDefined();
    expect(statusEntry.fromStatus).toBe("PENDING");
    expect(statusEntry.toStatus).toBe("DENIED");
    expect(statusEntry.note).toContain("Denial received");
  });

  it("rejects a code fix for a non-coding denial", async () => {
    const id = createdIds[0];
    const res = await applyFix(
      jsonRequest(`/api/claims/${id}/fix`, "POST", {
        correction: "Added modifier 95",
        updatedCptModifier: "95",
        updatedPlaceOfService: "02",
      }),
      idContext(id),
    );
    expect(res.status).toBe(409);
  });

  it("records an appeal submission and audit entry", async () => {
    const id = createdIds[0];
    const res = await submitAppeal(
      jsonRequest(`/api/claims/${id}/appeal`, "POST", {
        note: "Appeal sent via TMHP portal",
      }),
      idContext(id),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("APPEAL_IN_PROGRESS");
    expect(body.appealSubmittedAt).toBeTruthy();

    const duplicate = await submitAppeal(
      jsonRequest(`/api/claims/${id}/appeal`, "POST", {}),
      idContext(id),
    );
    expect(duplicate.status).toBe(409);

    const detail = await getClaim(
      getRequest(`/api/claims/${id}`),
      idContext(id),
    );
    const audit = await detail.json();
    expect(
      audit.auditLog.some(
        (entry: { action: string }) => entry.action === "APPEAL_SUBMITTED",
      ),
    ).toBe(true);
  });

  it("saves a reconciliation classification and audits the change", async () => {
    const createRes = await createClaim(
      jsonRequest("/api/claims", "POST", claimPayload("Reconcile")),
    );
    const created = await createRes.json();
    createdIds.push(created.id);

    const paidRes = await patchClaim(
      jsonRequest(`/api/claims/${created.id}`, "PATCH", {
        status: "PAID",
        amountPaid: 240,
      }),
      idContext(created.id),
    );
    expect(paidRes.status).toBe(200);

    const res = await patchReconciliation(
      jsonRequest(`/api/claims/${created.id}/reconciliation`, "PATCH", {
        contractualAdjustment: 20,
        patientResponsibility: 10,
        deniedAmount: 5,
        underpayment: 3,
        expectedAllowed: 250,
        note: "Reviewed against the ERA 835",
      }),
      idContext(created.id),
    );
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.reconciliationSource).toBe("MANUAL");
    expect(body.reconciliationContractualAdjustment).toBe("20.00");
    expect(body.reconciliationPatientResponsibility).toBe("10.00");
    expect(body.reconciliationDeniedAmount).toBe("5.00");
    expect(body.reconciliationUnderpayment).toBe("3.00");
    expect(body.reconciliationExpectedAllowed).toBe("250.00");
    expect(body.reconciliationReviewedBy).toBe("system");
    expect(body.reconciliationReviewedAt).toBeTruthy();

    const detail = await getClaim(
      getRequest(`/api/claims/${created.id}`),
      idContext(created.id),
    );
    const detailBody = await detail.json();
    const audit = detailBody.auditLog.find(
      (entry: { action: string }) =>
        entry.action === "RECONCILIATION_UPDATED",
    );
    expect(audit).toBeDefined();
    expect(audit.note).toContain("unexplained 2.00");
    expect(audit.note).toContain("Reviewed against the ERA 835");

    const overClassified = await patchReconciliation(
      jsonRequest(`/api/claims/${created.id}/reconciliation`, "PATCH", {
        contractualAdjustment: 30,
        patientResponsibility: 20,
        deniedAmount: 0,
        underpayment: 0,
      }),
      idContext(created.id),
    );
    expect(overClassified.status).toBe(400);
  });

  it("applies a coding correction, updates fields and writes audit", async () => {
    const createRes = await createClaim(
      jsonRequest("/api/claims", "POST", claimPayload("Fixable")),
    );
    const created = await createRes.json();
    createdIds.push(created.id);

    const deniedRes = await patchClaim(
      jsonRequest(`/api/claims/${created.id}`, "PATCH", {
        status: "DENIED",
        denialReason: "Missing modifier 95 for telehealth service",
        denialCode: "CO-4",
        denialDate: "2026-11-20",
      }),
      idContext(created.id),
    );
    expect(deniedRes.status).toBe(200);
    const denied = await deniedRes.json();
    expect(denied.denialType).toBe("CODING_ERROR");

    const fixRes = await applyFix(
      jsonRequest(`/api/claims/${created.id}/fix`, "POST", {
        correction: "Added modifier 95 for telehealth",
        updatedCptModifier: "95",
        updatedPlaceOfService: "02",
      }),
      idContext(created.id),
    );
    expect(fixRes.status).toBe(200);
    const fixed = await fixRes.json();
    expect(fixed.status).toBe("CORRECTED");
    expect(fixed.cptModifier).toBe("95");
    expect(fixed.placeOfService).toBe("02");
    expect(fixed.correctionApplied).toContain("modifier 95");
    expect(fixed.correctionAppliedAt).toBeTruthy();

    const detail = await getClaim(
      getRequest(`/api/claims/${created.id}`),
      idContext(created.id),
    );
    const detailBody = await detail.json();
    expect(
      detailBody.auditLog.some(
        (entry: { action: string }) =>
          entry.action === "CORRECTION_APPLIED",
      ),
    ).toBe(true);
  });

  it("applies a missing-information correction and stores the member ID", async () => {
    const createRes = await createClaim(
      jsonRequest("/api/claims", "POST", {
        ...claimPayload("Missing Member"),
        memberId: null,
      }),
    );
    const created = await createRes.json();
    createdIds.push(created.id);

    const deniedRes = await patchClaim(
      jsonRequest(`/api/claims/${created.id}`, "PATCH", {
        status: "DENIED",
        denialReason: "Missing member ID on claim",
        denialCode: "CO-16",
        denialDate: "2026-11-20",
      }),
      idContext(created.id),
    );
    expect(deniedRes.status).toBe(200);
    const denied = await deniedRes.json();
    expect(denied.denialType).toBe("MISSING_INFO");
    expect(denied.memberId).toBeNull();

    const fixRes = await applyFix(
      jsonRequest(`/api/claims/${created.id}/fix`, "POST", {
        correction: "Member ID added from the enrollment record",
        updatedMemberId: "TX-987654321",
      }),
      idContext(created.id),
    );
    expect(fixRes.status).toBe(200);
    const fixed = await fixRes.json();
    expect(fixed.status).toBe("CORRECTED");
    expect(fixed.memberId).toBe("TX-987654321");
    expect(fixed.correctionApplied).toContain("Member ID");

    const detail = await getClaim(
      getRequest(`/api/claims/${created.id}`),
      idContext(created.id),
    );
    const detailBody = await detail.json();
    const audit = detailBody.auditLog.find(
      (entry: { action: string }) => entry.action === "CORRECTION_APPLIED",
    );
    expect(audit).toBeDefined();
    expect(audit.note).toContain("Member ID set to TX-987654321");
  });

  it("voids a duplicate once, archives it from the active queue, and audits it", async () => {
    const duplicateName = `IT Duplicate ${runId}`;
    const createRes = await createClaim(
      jsonRequest("/api/claims", "POST", {
        ...claimPayload("Duplicate"),
        patientName: duplicateName,
      }),
    );
    const created = await createRes.json();
    createdIds.push(created.id);

    const deniedRes = await patchClaim(
      jsonRequest(`/api/claims/${created.id}`, "PATCH", {
        status: "DENIED",
        denialReason: "Duplicate claim submitted",
        denialCode: "CO-18",
        denialDate: "2026-11-20",
      }),
      idContext(created.id),
    );
    expect(deniedRes.status).toBe(200);
    const denied = await deniedRes.json();
    expect(denied.denialType).toBe("DUPLICATE");

    const first = await voidDuplicate(
      jsonRequest(`/api/claims/${created.id}/duplicate`, "POST", {
        note: "Original claim reviewed in the payer portal.",
      }),
      idContext(created.id),
    );
    expect(first.status).toBe(200);
    const voided = await first.json();
    expect(voided.status).toBe("VOID");
    expect(voided.deadlines).toEqual([]);

    const detailAfterFirst = await (
      await getClaim(getRequest(`/api/claims/${created.id}`), idContext(created.id))
    ).json();
    const firstAudits = detailAfterFirst.auditLog.filter(
      (entry: { action: string }) => entry.action === "DUPLICATE_VOIDED",
    );
    expect(firstAudits).toHaveLength(1);
    expect(firstAudits[0].note).toContain(
      "Original claim reviewed in the payer portal.",
    );

    // A repeated click is idempotent and must not add another audit entry.
    const second = await voidDuplicate(
      jsonRequest(`/api/claims/${created.id}/duplicate`, "POST", {}),
      idContext(created.id),
    );
    expect(second.status).toBe(200);
    expect((await second.json()).status).toBe("VOID");

    const detailAfterSecond = await (
      await getClaim(getRequest(`/api/claims/${created.id}`), idContext(created.id))
    ).json();
    expect(
      detailAfterSecond.auditLog.filter(
        (entry: { action: string }) => entry.action === "DUPLICATE_VOIDED",
      ),
    ).toHaveLength(1);

    const active = await listClaims(
      getRequest(`/api/claims?search=${encodeURIComponent(duplicateName)}`),
    );
    expect((await active.json()).total).toBe(0);

    const archived = await listClaims(
      getRequest(
        `/api/claims?status=VOID&search=${encodeURIComponent(duplicateName)}`,
      ),
    );
    const archivedBody = await archived.json();
    expect(archivedBody.total).toBe(1);
    expect(archivedBody.claims[0].status).toBe("VOID");
  });

  it("rejects voiding a claim that was not denied as a duplicate", async () => {
    const createRes = await createClaim(
      jsonRequest("/api/claims", "POST", {
        ...claimPayload("Not a duplicate"),
        patientName: `IT Not Duplicate ${runId}`,
      }),
    );
    const created = await createRes.json();
    createdIds.push(created.id);

    await patchClaim(
      jsonRequest(`/api/claims/${created.id}`, "PATCH", {
        status: "DENIED",
        denialReason: "Prior Authorization Not Obtained",
        denialCode: "CO-197",
        denialDate: "2026-11-20",
      }),
      idContext(created.id),
    );

    const res = await voidDuplicate(
      jsonRequest(`/api/claims/${created.id}/duplicate`, "POST", {}),
      idContext(created.id),
    );
    expect(res.status).toBe(409);
  });

  it("deletes a claim and returns 404 afterwards", async () => {
    const id = createdIds[createdIds.length - 1];
    const res = await deleteClaim(
      jsonRequest(`/api/claims/${id}`, "DELETE"),
      idContext(id),
    );
    expect(res.status).toBe(204);

    const getRes = await getClaim(
      getRequest(`/api/claims/${id}`),
      idContext(id),
    );
    expect(getRes.status).toBe(404);
  });

  it("returns 404 for unknown or malformed claim ids", async () => {
    const unknown = await getClaim(
      getRequest("/api/claims/00000000-0000-0000-0000-000000000000"),
      idContext("00000000-0000-0000-0000-000000000000"),
    );
    expect(unknown.status).toBe(404);

    const malformed = await getClaim(
      getRequest("/api/claims/not-a-uuid"),
      idContext("not-a-uuid"),
    );
    expect(malformed.status).toBe(404);
  });
});
