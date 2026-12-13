import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { apiError, readJson, requestActor } from "@/lib/api/errors";
import { parseClaimId } from "@/lib/api/params";
import { classifyDenial } from "@/lib/ai/classify-denial";
import { toMoneyString } from "@/lib/claims/money";
import { db } from "@/lib/db";
import {
  claimAuditLog,
  claims,
  type NewClaim,
} from "@/lib/db/schema";
import { denialDeadlineSnapshot } from "@/lib/insurance/deadline-snapshot";
import { todayISO } from "@/lib/insurance/rules";
import { adminUpdateClaimSchema } from "@/lib/validators/claim";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * PATCH /api/admin/claims/:id
 *
 * Manual override by a billing person. Denials automatically get an appeal
 * deadline and denial classification; `note` is recorded in the audit log only.
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const id = parseClaimId((await context.params).id);
    const body = await readJson(request);
    const parsed = adminUpdateClaimSchema.safeParse(body);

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

      if (!existing) {
        return null;
      }

      const updates: Partial<NewClaim> = { updatedAt: new Date() };
      const noteParts: string[] = [];

      if (data.note) noteParts.push(data.note);
      if (data.status !== undefined) updates.status = data.status;
      if (data.amountPaid !== undefined) {
        updates.amountPaid = toMoneyString(data.amountPaid);
      }
      if (data.memberId !== undefined) {
        updates.memberId = data.memberId;
        noteParts.push(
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

      if (data.status === "DENIED" && data.denialReason) {
        const denialDate = data.denialDate ?? todayISO();
        const denialType = classifyDenial(
          data.denialCode ?? existing.denialCode ?? null,
          data.denialReason,
        );

        updates.denialDate = denialDate;
        updates.denialType = denialType;
        Object.assign(updates, denialDeadlineSnapshot(existing.insurer, denialDate));
        noteParts.push(`Denial deadlines recomputed from ${denialDate}.`);
      }

      const [claim] = await tx
        .update(claims)
        .set(updates)
        .where(eq(claims.id, id))
        .returning();

      await tx.insert(claimAuditLog).values({
        claimId: id,
        action: "MANUAL_UPDATE",
        fromStatus: existing.status,
        toStatus: claim.status,
        note:
          noteParts.length > 0
            ? noteParts.join(" ")
            : "Manual update by billing person",
        actor,
      });

      return claim;
    });

    if (!updated) {
      return NextResponse.json({ error: "Claim not found" }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (error) {
    return apiError(error);
  }
}
