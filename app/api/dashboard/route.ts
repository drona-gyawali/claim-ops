import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/errors";
import { centsToMoney, moneyToCents } from "@/lib/claims/money";
import { recoverableAtRiskCents } from "@/lib/claims/reconciliation";
import { enrichClaim } from "@/lib/claims/service";
import { db } from "@/lib/db";
import { claims } from "@/lib/db/schema";
import { todayISO } from "@/lib/insurance/rules";

export const dynamic = "force-dynamic";

const OPEN_RISK_STATUSES = new Set([
  "DENIED",
  "APPEAL_IN_PROGRESS",
  "CORRECTED",
  "RESUBMITTED",
]);

export async function GET() {
  try {
    const rows = await db.select().from(claims);
    const enriched = rows.map(enrichClaim);

    const counts = {
      paid: 0,
      pending: 0,
      denied: 0,
      appealInProgress: 0,
      corrected: 0,
      resubmitted: 0,
      appealDenied: 0,
    };

    let totalClaims = 0;
    let totalBilledCents = 0;
    let totalPaidCents = 0;
    let atRiskCents = 0;
    let urgentToday = 0;
    let expired = 0;

    for (const claim of enriched) {
      // Voided duplicate claims are archived. Keep them out of the active
      // queue totals so a duplicate does not inflate billed or at-risk money.
      if (claim.status === "VOID") continue;

      totalClaims += 1;
      totalBilledCents += moneyToCents(claim.amountBilled);
      totalPaidCents += moneyToCents(claim.amountPaid);

      switch (claim.status) {
        case "PAID":
          counts.paid += 1;
          break;
        case "PENDING":
          counts.pending += 1;
          break;
        case "DENIED":
          counts.denied += 1;
          break;
        case "APPEAL_IN_PROGRESS":
          counts.appealInProgress += 1;
          break;
        case "CORRECTED":
          counts.corrected += 1;
          break;
        case "RESUBMITTED":
          counts.resubmitted += 1;
          break;
        case "APPEAL_DENIED":
          counts.appealDenied += 1;
          break;
      }

      // Money is at risk when a denial/correction is open, when an unpaid claim
      // is inside the 10-day red window (or already past deadline), or when a
      // paid claim's saved reconciliation has recoverable amounts. Contractual
      // adjustments and patient responsibility never count as at-risk revenue.
      const isOpenRisk =
        OPEN_RISK_STATUSES.has(claim.status) ||
        (claim.status === "PENDING" &&
          (claim.urgency === "RED" || claim.urgency === "EXPIRED"));

      if (claim.status === "PAID") {
        atRiskCents += recoverableAtRiskCents(claim);
      } else if (isOpenRisk) {
        const outstanding =
          moneyToCents(claim.amountBilled) - moneyToCents(claim.amountPaid);
        atRiskCents += Math.max(outstanding, 0);
      }

      if (claim.primaryDeadline) {
        if (claim.primaryDeadline.urgency === "EXPIRED") {
          expired += 1;
        } else if (claim.primaryDeadline.urgency === "RED") {
          urgentToday += 1;
        }
      }
    }

    return NextResponse.json({
      totalClaims,
      ...counts,
      totalBilled: centsToMoney(totalBilledCents),
      totalPaid: centsToMoney(totalPaidCents),
      atRisk: centsToMoney(atRiskCents),
      urgentToday,
      expired,
      asOf: todayISO(),
    });
  } catch (error) {
    return apiError(error);
  }
}
