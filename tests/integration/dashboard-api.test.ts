import { afterAll, describe, expect, it } from "vitest";
import { GET as dashboard } from "@/app/api/dashboard/route";
import { cleanupClaims, closeDatabase, describeIfDatabase } from "./helpers";

describeIfDatabase("dashboard API", () => {
  afterAll(async () => {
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

  it("cleans up test claims without affecting the dashboard contract", async () => {
    await cleanupClaims([]);
    const res = await dashboard();
    expect(res.status).toBe(200);
  });
});
