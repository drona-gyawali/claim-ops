import { createHash } from "node:crypto";
import type { Claim } from "@/lib/db/schema";

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, child]) => [key, stableValue(child)]),
    );
  }
  return value;
}

function promptRelevantClaim(claim: Claim) {
  return {
    id: claim.id,
    patientName: claim.patientName,
    serviceDate: claim.serviceDate,
    serviceType: claim.serviceType,
    cptCode: claim.cptCode,
    cptModifier: claim.cptModifier,
    icdCode: claim.icdCode,
    diagnosisLabel: claim.diagnosisLabel,
    placeOfService: claim.placeOfService,
    providerName: claim.providerName,
    insurer: claim.insurer,
    insurerLabel: claim.insurerLabel,
    amountBilled: claim.amountBilled,
    amountPaid: claim.amountPaid,
    status: claim.status,
    denialReason: claim.denialReason,
    denialCode: claim.denialCode,
    denialType: claim.denialType,
    denialDate: claim.denialDate,
    filingDeadline: claim.filingDeadline,
    correctionDeadline: claim.correctionDeadline,
    appealDeadline: claim.appealDeadline,
    payerRulesVerifiedAt: claim.payerRulesVerifiedAt,
  };
}

/**
 * Fingerprint of all claim inputs that affect a prompt plus any extra inputs
 * (today's date for appeal letters, etc.). A changed claim invalidates cache.
 * Provider/model selection is deliberately excluded: the cache entry stores the
 * model that actually generated it, and reads compare that against the models
 * the current execution plan could use (see CacheIdentity.allowedCandidates).
 */
export function buildClaimFingerprint(
  claim: Claim,
  extra: Record<string, unknown> = {},
): string {
  const payload = stableValue({
    schemaVersion: 2,
    claim: promptRelevantClaim(claim),
    extra,
  });
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}
