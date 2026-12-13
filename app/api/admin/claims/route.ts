import { NextRequest, NextResponse } from "next/server";
import { apiError, readJson, requestActor } from "@/lib/api/errors";
import { toMoneyString } from "@/lib/claims/money";
import { db } from "@/lib/db";
import { claimAuditLog, claims } from "@/lib/db/schema";
import { filingDeadlineSnapshot } from "@/lib/insurance/deadline-snapshot";
import { getInsuranceRule } from "@/lib/insurance/rules";
import { adminCreateClaimSchema } from "@/lib/validators/claim";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/claims
 *
 * Billing staff create a claim from the admin form. The payer label and filing
 * deadline are derived server-side so the client cannot submit stale rules.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await readJson(request);
    const parsed = adminCreateClaimSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const rule = getInsuranceRule(data.insurer);
    const deadline = filingDeadlineSnapshot(data.insurer, data.serviceDate);
    const actor = requestActor(request);

    const inserted = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(claims)
        .values({
          patientName: data.patientName,
          memberId: data.memberId || null,
          serviceDate: data.serviceDate,
          serviceType: data.serviceType,
          cptCode: data.cptCode,
          cptModifier: data.cptModifier || null,
          icdCode: data.icdCode,
          diagnosisLabel: data.diagnosisLabel,
          placeOfService: data.placeOfService || null,
          providerName: data.providerName,
          insurer: data.insurer,
          insurerLabel: rule.label,
          amountBilled: toMoneyString(data.amountBilled),
          amountPaid: "0.00",
          status: "PENDING",
          ...deadline,
        })
        .returning();

      await tx.insert(claimAuditLog).values({
        claimId: created.id,
        action: "CLAIM_CREATED",
        fromStatus: null,
        toStatus: "PENDING",
        note: `Claim created for ${data.patientName}. Filing deadline: ${deadline.filingDeadline}`,
        actor,
      });

      return created;
    });

    return NextResponse.json(inserted, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
