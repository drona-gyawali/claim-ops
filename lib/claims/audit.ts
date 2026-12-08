import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  claimAuditLog,
  type Claim,
  type ClaimAuditEntry,
  type NewClaimAuditEntry,
} from "@/lib/db/schema";
import type { ClaimStatus } from "@/lib/domain";

export function buildAuditEntry(params: {
  claimId: string;
  action: string;
  fromStatus: ClaimStatus | null;
  toStatus: ClaimStatus | null;
  note: string | null;
  actor: string;
}): NewClaimAuditEntry {
  return {
    claimId: params.claimId,
    action: params.action,
    fromStatus: params.fromStatus,
    toStatus: params.toStatus,
    note: params.note,
    actor: params.actor,
  };
}

export async function listClaimAuditLog(
  claimId: string,
  limit = 100,
): Promise<ClaimAuditEntry[]> {
  return db
    .select()
    .from(claimAuditLog)
    .where(eq(claimAuditLog.claimId, claimId))
    .orderBy(desc(claimAuditLog.createdAt))
    .limit(limit);
}

export function presentClaimDetail(
  claim: Claim,
  auditLog: ClaimAuditEntry[],
) {
  return {
    ...claim,
    auditLog,
  };
}
