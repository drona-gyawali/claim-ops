import { afterAll, describe, expect, it } from "vitest";
import { GET as dashboard } from "@/app/api/dashboard/route";
import { POST as createClaim } from "@/app/api/claims/route";
import { PATCH as patchClaim } from "@/app/api/claims/[id]/route";
import { PATCH as patchReconciliation } from "@/app/api/claims/[id]/reconciliation/route";
import {
  cleanupClaims,
  closeDatabase,
  describeIfDatabase,
  idContext,
  jsonRequest,
  uniqueRunId,
} from "./helpers";

describeIfDatabase("dashboard API", () => {
  const createdIds: string[] = [];
  const runId = uniqueRunId();

  afterAll(async () => {
    await cleanupClaims(createdIds);
    await closeDatabase();
  });

  it("returns internally consistent summary stats", async () => {
    const res = await dashboard();
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(typeof body.totalClaims).toBe("number");
    expect(typeof body.paid).toBe("number");
    expect(typeof body.pending).toBe("number");
    expect(typeof body.denied).toBe("number");
    expect(typeof body.appealInProgress).toBe("number");
    expect(typeof body.corrected).toBe("number");
    expect(typeof body.resubmitted).toBe("number");
    expect(typeof body.appealDenied).toBe("number");
    expect(typeof body.urgentToday).toBe("number");
    expect(typeof body.expired).toBe("number");
    expect(typeof body.atRisk).toBe("string");
    expect(body.totalBilled).toMatch(/^\d+\.\d{2}$/);
    expect(body.totalPaid).toMatch(/^\d+\.\d{2}$/);
    expect(body.atRisk).toMatch(/^\d+\.\d{2}$/);
    expect(body.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    const statusSum =
      body.paid +
      body.pending +
      body.denied +
      body.appealInProgress +
      body.corrected +
      body.resubmitted +
      body.appealDenied;
    expect(statusSum).toBe(body.totalClaims);
    expect(body.urgentToday).toBeLessThanOrEqual(body.totalClaims);
    expect(body.expired).toBeLessThanOrEqual(body.totalClaims);
  });

  it("adds only the classified recoverable portion to at-risk revenue", async () => {
    const before = await (await dashboard()).json();
    const baseline = Math.round(Number.parseFloat(before.atRisk) * 100);

    const createRes = await createClaim(
      jsonRequest("/api/claims", "POST", {
        patientName: `IT Dashboard ${runId}`,
        serviceDate: "2026-11-01",
        serviceType: "Individual Therapy 60 min",
        cptCode: "90837",
        icdCode: "F41.1",
        diagnosisLabel: "Generalized Anxiety Disorder",
        providerName: "Dr. Test Provider",
        insurer: "TX_MEDICAID_TMHP",
        insurerLabel: "Texas Medicaid (TMHP)",
        amountBilled: 300,
        cptModifier: null,
        placeOfService: "11",
      }),
    );
    const created = await createRes.json();
    createdIds.push(created.id);

    await patchClaim(
      jsonRequest(`/api/claims/${created.id}`, "PATCH", {
        status: "PAID",
        amountPaid: 200,
      }),
      idContext(created.id),
    );

    await patchReconciliation(
      jsonRequest(`/api/claims/${created.id}/reconciliation`, "PATCH", {
        contractualAdjustment: 40,
        patientResponsibility: 10,
        deniedAmount: 20,
        underpayment: 10,
      }),
      idContext(created.id),
    );

    const after = await (await dashboard()).json();
    const atRisk = Math.round(Number.parseFloat(after.atRisk) * 100);
    expect(atRisk - baseline).toBe(5_000);
  });

  it("cleans up test claims without affecting the dashboard contract", async () => {
    await cleanupClaims([]);
    const res = await dashboard();
    expect(res.status).toBe(200);
  });
});
