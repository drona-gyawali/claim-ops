import type { Claim } from "@/lib/db/schema";
import {
  daysUntil,
  formatISODateUTC,
  getApplicableDeadlines,
  getClaimUrgency,
  getPrimaryDeadline,
} from "@/lib/insurance/rules";

export interface EnrichedClaim extends Claim {
  daysUntilFilingDeadline: number;
  daysUntilCorrectionDeadline: number | null;
  daysUntilAppealDeadline: number | null;
  urgency: ReturnType<typeof getClaimUrgency>;
  primaryDeadline: ReturnType<typeof getPrimaryDeadline>;
  deadlines: ReturnType<typeof getApplicableDeadlines>;
}

function safeDaysUntil(value: string | null): number | null {
  if (!value) return null;
  try {
    return daysUntil(value);
  } catch {
    return null;
  }
}

export function enrichClaim(claim: Claim): EnrichedClaim {
  const deadlines = getApplicableDeadlines(claim);
  const primaryDeadline = getPrimaryDeadline(claim);

  return {
    ...claim,
    daysUntilFilingDeadline: safeDaysUntil(claim.filingDeadline) ?? 0,
    daysUntilCorrectionDeadline: safeDaysUntil(claim.correctionDeadline),
    daysUntilAppealDeadline: safeDaysUntil(claim.appealDeadline),
    urgency: getClaimUrgency(claim),
    primaryDeadline,
    deadlines,
  };
}

export function claimDeadlineSortValue(claim: Claim): number {
  const primary = getPrimaryDeadline(claim);
  return primary ? primary.daysLeft : Number.MAX_SAFE_INTEGER;
}

export { formatISODateUTC };
