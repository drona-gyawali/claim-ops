import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { apiError, notFound, readJson, requestActor } from "@/lib/api/errors";
import { classifyDenial } from "@/lib/ai/classify-denial";
import { listClaimAuditLog } from "@/lib/claims/audit";
import { toMoneyString } from "@/lib/claims/money";
import { enrichClaim } from "@/lib/claims/service";
import { db } from "@/lib/db";
import {
  claimAuditLog,
  claims,
  type NewClaim,
} from "@/lib/db/schema";
import type { ClaimStatus } from "@/lib/domain";
import { getPayerIntelligence } from "@/lib/insurance/payer-notes";
import { denialDeadlineSnapshot } from "@/lib/insurance/deadline-snapshot";
import { todayISO } from "@/lib/insurance/rules";
import { claimIdSchema, updateClaimSchema } from "@/lib/validators/claim";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

function parseId(id: string): string {
  const parsed = claimIdSchema.safeParse(id);
  if (!parsed.success) {
    throw notFound("Claim not found");
  }
  return parsed.data;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const id = parseId((await context.params).id);
    const [claim] = await db
      .select()
      .from(claims)
      .where(eq(claims.id, id))
      .limit(1);

    if (!claim) throw notFound("Claim not found");

    const payer = getPayerIntelligence(claim.insurer);
    const auditLog = await listClaimAuditLog(claim.id);

    return NextResponse.json({
      ...enrichClaim(claim),
      payerNote: payer.payerNote,
      portalUrl: payer.portalUrl,
      portalName: payer.portalName,
      requiresPriorAuth: payer.requiresPriorAuth,
      retroAuthAllowed: payer.retroAuthAllowed,
      officialReferences: payer.references,
      auditLog,
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const id = parseId((await context.params).id);
    const body = await readJson(request);
    const parsed = updateClaimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const actor = requestActor(request);

    const updated = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(claims)
        .where(eq(claims.id, id))
        .limit(1)
        .for("update");

      if (!existing) throw notFound("Claim not found");

      const effectiveStatus: ClaimStatus = data.status ?? existing.status;
      const updates: Partial<NewClaim> = { updatedAt: new Date() };
      const notes: string[] = [];

      if (data.note) notes.push(data.note);
      if (data.status !== undefined) updates.status = data.status;
      if (data.amountPaid !== undefined) {
        updates.amountPaid = toMoneyString(data.amountPaid);
      }
      if (data.memberId !== undefined) {
        updates.memberId = data.memberId;
        notes.push(
          data.memberId
            ? `Member ID set to ${data.memberId}.`
            : "Member ID cleared.",
        );
      }
      if (data.denialReason !== undefined) {
        updates.denialReason = data.denialReason;
      }
      if (data.denialCode !== undefined) {
        updates.denialCode = data.denialCode;
      }
      if (data.denialDate !== undefined) {
        updates.denialDate = data.denialDate;
      }
      if (data.denialType !== undefined) {
        updates.denialType = data.denialType;
      }

      const denialTouched =
        data.denialReason !== undefined ||
        data.denialCode !== undefined ||
        data.denialType !== undefined ||
        data.denialDate !== undefined ||
        data.status === "DENIED";

      const effectiveReason =
        data.denialReason !== undefined
          ? data.denialReason
          : existing.denialReason;
      const effectiveCode =
        data.denialCode !== undefined ? data.denialCode : existing.denialCode;

      const denialDateForDeadlines =
        data.denialDate ??
        existing.denialDate ??
        (effectiveStatus === "DENIED" ? todayISO() : null);

      if (denialTouched && denialDateForDeadlines) {
        updates.denialDate = denialDateForDeadlines;
        Object.assign(
          updates,
          denialDeadlineSnapshot(existing.insurer, denialDateForDeadlines),
        );
        notes.push(
          `Denial deadlines recomputed from ${denialDateForDeadlines}.`,
        );
      }

      if (denialTouched) {
        if (data.denialType !== undefined) {
          updates.denialType = data.denialType;
        } else if (
          !existing.denialType ||
          data.denialReason !== undefined ||
          data.denialCode !== undefined
        ) {
          updates.denialType = classifyDenial(
            effectiveCode ?? null,
            effectiveReason ?? "",
          );
        }
      }

      if (data.status === "RESUBMITTED") {
        updates.resubmittedAt = new Date();
      }

      const [claim] = await tx
        .update(claims)
        .set(updates)
        .where(eq(claims.id, id))
        .returning();

      const statusChanged =
        data.status !== undefined && data.status !== existing.status;

      if (statusChanged) {
        notes.unshift(
          `Status changed from ${existing.status} to ${effectiveStatus}.`,
        );
      }

      await tx.insert(claimAuditLog).values({
        claimId: id,
        action: statusChanged ? "STATUS_CHANGED" : "CLAIM_UPDATED",
        fromStatus: existing.status,
        toStatus: claim.status,
        note: notes.length > 0 ? notes.join(" ") : null,
        actor,
      });

      return claim;
    });

    return NextResponse.json(enrichClaim(updated));
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const id = parseId((await context.params).id);
    const [deleted] = await db
      .delete(claims)
      .where(eq(claims.id, id))
      .returning({ id: claims.id });

    if (!deleted) throw notFound("Claim not found");
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return apiError(error);
  }
}
