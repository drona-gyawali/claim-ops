import { afterAll, describe, expect, it } from "vitest";
import { POST as checkClaim } from "@/app/api/admin/claims/[id]/check/route";
import { PATCH as patchAdminClaim } from "@/app/api/admin/claims/[id]/route";
import { POST as createAdminClaim } from "@/app/api/admin/claims/route";
import { GET as getClaim } from "@/app/api/claims/[id]/route";
import {
  cleanupClaims,
  closeDatabase,
  describeIfDatabase,
  getRequest,
  idContext,
  jsonRequest,
  uniqueRunId,
} from "./helpers";

describeIfDatabase("admin claims API", () => {
  const createdIds: string[] = [];
  const runId = uniqueRunId();
  const search = `Admin IT ${runId}`;
  let createdId = "";

  const validClaim = {
    patientName: `${search} Maria Rodriguez`,
    memberId: "TX-ADMIN-123456",
    serviceDate: "2026-11-01",
    serviceType: "Individual Therapy 60 min",
    cptCode: "90837",
    cptModifier: "95",
    icdCode: "F41.1",
    diagnosisLabel: "Generalized Anxiety Disorder",
    placeOfService: "02",
    providerName: "Dr. Admin Test",
    insurer: "TX_MEDICAID_TMHP",
    amountBilled: 280,
  };

  function createRequest(body: unknown) {
    return jsonRequest("/api/admin/claims", "POST", body);
  }

  afterAll(async () => {
    await cleanupClaims(createdIds);
    await closeDatabase();
  });

  describe("POST /api/admin/claims", () => {
    it("creates a claim with a derived label and filing deadline", async () => {
      const res = await createAdminClaim(createRequest(validClaim));
      expect(res.status).toBe(201);

      const body = await res.json();
      expect(body.id).toBeDefined();
      expect(body.status).toBe("PENDING");
      expect(body.insurerLabel).toBe("Texas Medicaid (TMHP)");
      // 95 days after 2026-11-01.
      expect(body.filingDeadline).toBe("2027-02-04");
      expect(body.amountBilled).toBe("280.00");
      expect(body.amountPaid).toBe("0.00");
      expect(body.memberId).toBe("TX-ADMIN-123456");
      expect(body.filingDeadlineSourceUrl).toMatch(/^https:\/\//);
      expect(body.payerRulesVerifiedAt).toBe("2026-12-10");

      createdId = body.id;
      createdIds.push(body.id);
    });

    it("rejects missing required fields", async () => {
      const res = await createAdminClaim(
        createRequest({ patientName: "Missing Fields" }),
      );
      expect(res.status).toBe(400);

      const body = await res.json();
      expect(body.error).toBe("Validation failed");
      expect(body.details.fieldErrors).toBeDefined();
    });

    it("rejects an invalid CPT code", async () => {
      const res = await createAdminClaim(
        createRequest({ ...validClaim, cptCode: "INVALID" }),
      );
      expect(res.status).toBe(400);
    });

    it("rejects a negative amount", async () => {
      const res = await createAdminClaim(
        createRequest({ ...validClaim, amountBilled: -100 }),
      );
      expect(res.status).toBe(400);
    });

    it("records CLAIM_CREATED in the audit log", async () => {
      const res = await getClaim(
        getRequest(`/api/claims/${createdId}`),
        idContext(createdId),
      );
      expect(res.status).toBe(200);

      const body = await res.json();
      const created = body.auditLog.find(
        (entry: { action: string }) => entry.action === "CLAIM_CREATED",
      );
      expect(created).toBeDefined();
      expect(created.toStatus).toBe("PENDING");
      expect(created.note).toContain("Filing deadline: 2027-02-04");
    });
  });

  describe("POST /api/admin/claims/:id/check", () => {
    it("returns PAID, DENIED, or PENDING and persists the result", async () => {
      const res = await checkClaim(
        jsonRequest(`/api/admin/claims/${createdId}/check`, "POST"),
        idContext(createdId),
      );
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(["PAID", "DENIED", "PENDING"]).toContain(body.mockResult.status);
      expect(body.message).toContain("Insurance responded");
      expect(body.claim.id).toBe(createdId);
      expect(body.claim.status).toBe(body.mockResult.status);

      if (body.mockResult.status === "PAID") {
        expect(Number.parseFloat(body.claim.amountPaid)).toBeGreaterThan(0);
      }
      if (body.mockResult.status === "DENIED") {
        expect(body.claim.denialReason).toBeTruthy();
        expect(body.claim.denialCode).toBeTruthy();
        expect(body.claim.denialType).toBeTruthy();
        expect(body.claim.appealDeadline).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    });

    it("returns 404 for an unknown claim", async () => {
      const unknownId = "00000000-0000-0000-0000-000000000000";
      const res = await checkClaim(
        jsonRequest(`/api/admin/claims/${unknownId}/check`, "POST"),
        idContext(unknownId),
      );
      expect(res.status).toBe(404);
    });
  });

  describe("PATCH /api/admin/claims/:id", () => {
    it("manually marks a claim as PAID", async () => {
      const res = await patchAdminClaim(
        jsonRequest(`/api/admin/claims/${createdId}`, "PATCH", {
          status: "PAID",
          amountPaid: 280,
          note: "Test payment received",
        }),
        idContext(createdId),
      );
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.status).toBe("PAID");
      expect(body.amountPaid).toBe("280.00");
    });

    it("rejects checking a claim that is no longer pending", async () => {
      const res = await checkClaim(
        jsonRequest(`/api/admin/claims/${createdId}/check`, "POST"),
        idContext(createdId),
      );
      expect(res.status).toBe(400);

      const body = await res.json();
      expect(body.error).toContain("Only PENDING or RESUBMITTED");
    });

    it("requires denialReason when status is DENIED", async () => {
      const res = await patchAdminClaim(
        jsonRequest(`/api/admin/claims/${createdId}`, "PATCH", {
          status: "DENIED",
        }),
        idContext(createdId),
      );
      expect(res.status).toBe(400);

      const body = await res.json();
      expect(body.error).toBe("Validation failed");
      expect(body.details.fieldErrors.denialReason).toBeDefined();
    });

    it("computes appeal deadline and denial type for a manual denial", async () => {
      const res = await patchAdminClaim(
        jsonRequest(`/api/admin/claims/${createdId}`, "PATCH", {
          status: "DENIED",
          denialReason: "Prior Authorization Not Obtained",
          denialCode: "CO-197",
          denialDate: "2026-11-20",
          note: "Denial entered by billing staff",
        }),
        idContext(createdId),
      );
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.status).toBe("DENIED");
      expect(body.denialReason).toBe("Prior Authorization Not Obtained");
      expect(body.denialCode).toBe("CO-197");
      expect(body.denialType).toBe("PRIOR_AUTH");
      expect(body.denialDate).toBe("2026-11-20");
      expect(body.appealDeadline).toBe("2027-03-20");
      expect(body.correctionDeadline).toBe("2027-03-20");
      expect(body.appealDeadlineSourceUrl).toMatch(/^https:\/\//);
    });

    it("records admin actions in the audit log", async () => {
      const res = await getClaim(
        getRequest(`/api/claims/${createdId}`),
        idContext(createdId),
      );
      const body = await res.json();
      const actions = body.auditLog.map(
        (entry: { action: string }) => entry.action,
      );

      expect(actions).toContain("INSURANCE_STATUS_CHECKED");
      expect(actions).toContain("MANUAL_UPDATE");

      const manual = body.auditLog.find(
        (entry: { action: string }) => entry.action === "MANUAL_UPDATE",
      );
      expect(manual.fromStatus).toBeDefined();
      expect(manual.toStatus).toBeDefined();
    });
  });
});
