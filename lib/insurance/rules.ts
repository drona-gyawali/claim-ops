import type {
  ClaimStatus,
  DenialType,
  Insurer,
  Urgency,
} from "@/lib/domain";

// All deadlines are calendar days from the reference date.
// Sources: TMHP Vol.1 §6 (Nov 2026), UHC/Aetna/Cigna/BCBSTX provider manuals 2026.
// The source URL + lastVerified fields are stored on each claim when a deadline is
// computed so a billing person can audit exactly which rule produced the date.

export interface InsuranceRule {
  label: string;
  filingDeadlineDays: number;
  correctedClaimDays: number;
  appealDeadlineDays: number;
  requiresPriorAuth: boolean;
  retroAuthAllowed: boolean;
  portalUrl: string;
  portalName: string;
  payerNote: string;
  filingDeadlineSourceUrl: string;
  appealDeadlineSourceUrl: string;
  lastVerified: string;
}

export const INSURANCE_RULES: Record<Insurer, InsuranceRule> = {
  TX_MEDICAID_TMHP: {
    label: "Texas Medicaid (TMHP)",
    filingDeadlineDays: 95,
    correctedClaimDays: 120,
    appealDeadlineDays: 120,
    requiresPriorAuth: true,
    retroAuthAllowed: true,
    portalUrl: "https://www.tmhp.com/portal",
    portalName: "TMHP Provider Portal",
    payerNote:
      "One of the strictest deadlines nationally — 95 days. Retro-authorization is allowed within the appeal window. File corrected claims as 'new day claims' if within 95 days. Source: TMPPM §6.1.4.",
    filingDeadlineSourceUrl:
      "https://www.tmhp.com/sites/default/files/file-library/resources/provider-manuals/tmppm/pdf-chapters/2024/2024-06-june/1_06_claims_filing.pdf",
    // TMPPM §6.1.4.4 "Appeal Time Limits" (120 days) is in the same chapter
    appealDeadlineSourceUrl:
      "https://www.tmhp.com/sites/default/files/file-library/resources/provider-manuals/tmppm/pdf-chapters/2024/2024-06-june/1_06_claims_filing.pdf",
    lastVerified: "2026-12-10",
  },

  TX_MEDICAID_SUPERIOR: {
    label: "Superior HealthPlan (TX Medicaid MCO)",
    filingDeadlineDays: 95,
    correctedClaimDays: 95,
    appealDeadlineDays: 120,
    requiresPriorAuth: true,
    retroAuthAllowed: false,
    portalUrl: "https://www.superiorhealthplan.com/providers",
    portalName: "Superior HealthPlan Provider Portal",
    payerNote:
      "Prior auth required for MHR/MHTCM services (eff. Mar 2026) and ≥31 behavioral health visits/year (eff. Jan 2026). Appeal deadline is 120 days from adjudication date on EOP. Rejection ≠ timely filing — a rejected claim must be corrected and resubmitted within the original 95 days.",
    filingDeadlineSourceUrl:
      "https://www.superiorhealthplan.com/content/dam/centene/Superior/Provider/PDFs/Acute-Care-Hospital-QRG.pdf",
    appealDeadlineSourceUrl:
      "https://superiorhealthplan.com/content/dam/centene/Superior/Provider/PDFs/appeals-guidance-training-508.pdf",
    lastVerified: "2026-12-10",
  },

  TX_MEDICAID_MOLINA: {
    label: "Molina Healthcare TX (Medicaid MCO)",
    filingDeadlineDays: 95,
    correctedClaimDays: 95,
    appealDeadlineDays: 120,
    requiresPriorAuth: true,
    retroAuthAllowed: false,
    portalUrl: "https://www.molinahealthcare.com/providers/tx",
    portalName: "Molina Provider Portal TX",
    payerNote:
      "Use the Texas Standardized Prior Authorization Request Form for behavioral health services. PA approval rate ~85%. Urgent PA turnaround is 72 hours; standard is 3 business days. Source: molinahealthcare.com/providers/tx/medicaid/forms/PA.aspx",
    // Molina TX Medicaid/CHIP provider manual: "Timely Claim Filing" and "Claims Appeals/Reconsiderations" sections
    filingDeadlineSourceUrl:
      "https://molinahealthcare.com/-/media/Molina/PublicWebsite/PDF/Providers/tx/Duals/Medicaid_CHIP_MMP-Provider-Manual-2024_R.ashx",
    appealDeadlineSourceUrl:
      "https://molinahealthcare.com/-/media/Molina/PublicWebsite/PDF/Providers/tx/Duals/Medicaid_CHIP_MMP-Provider-Manual-2024_R.ashx",
    lastVerified: "2026-12-10",
  },

  TX_MEDICAID_BCBSTX: {
    label: "BCBSTX STAR/CHIP (Medicaid MCO)",
    filingDeadlineDays: 95,
    correctedClaimDays: 95,
    appealDeadlineDays: 120,
    requiresPriorAuth: true,
    retroAuthAllowed: false,
    portalUrl: "https://www.availity.com",
    portalName: "Availity (BCBSTX Portal)",
    payerNote:
      "Several behavioral health PA codes removed April 2026 — verify current list before assuming auth is needed. STAR/CHIP claims follow the 95-day TX Medicaid rule, not the commercial 365-day window. Source: bcbstx.com/provider-medicaid.",
    // One page covers both the 95-day filing rule and the 120-day appeal rule
    filingDeadlineSourceUrl: "https://bcbstx.com/provider/medicaid/claims.html",
    appealDeadlineSourceUrl: "https://bcbstx.com/provider/medicaid/claims.html",
    lastVerified: "2026-12-10",
  },

  MEDICARE: {
    label: "Medicare Part B",
    filingDeadlineDays: 365,
    correctedClaimDays: 365,
    appealDeadlineDays: 120,
    requiresPriorAuth: false,
    retroAuthAllowed: false,
    portalUrl:
      "https://www.cms.gov/medicare/provider-enrollment-and-certification",
    portalName: "Medicare Provider Portal (CMS)",
    payerNote:
      "Longest filing window — 1 full calendar year from date of service (42 CFR §424.44). Redetermination (first appeal) must be filed within 120 days of initial determination. Timely-filing denials themselves cannot be appealed.",
    // Both links below were already correct
    filingDeadlineSourceUrl:
      "https://www.ecfr.gov/current/title-42/chapter-IV/subchapter-B/part-424/subpart-C/section-424.44",
    appealDeadlineSourceUrl:
      "https://www.cms.gov/medicare/appeals-grievances/fee-for-service",
    lastVerified: "2026-12-10",
  },

  BCBSTX_COMMERCIAL: {
    label: "Blue Cross Blue Shield TX (Commercial PPO)",
    filingDeadlineDays: 365,
    correctedClaimDays: 365,
    appealDeadlineDays: 180,
    requiresPriorAuth: true,
    retroAuthAllowed: false,
    portalUrl: "https://www.availity.com",
    portalName: "Availity (BCBSTX Portal)",
    payerNote:
      "Commercial PPO allows 365 days — much more lenient than the STAR/CHIP plans. All claims and corrected submissions go through Availity. Source: BCBSTX PPO Provider Manual §F(a).",
    // BCBSTX Blue Choice PPO / BlueHPN Provider Manual, Section F(a)
    filingDeadlineSourceUrl:
      "https://eauth.bcbstx.com/docs/provider/tx/standards/manuals/ppo-provider-manual/ppo-sec-f-a-general-info.pdf",
    appealDeadlineSourceUrl:
      "https://www.bcbstx.com/provider/claims/claim_rev_process.html",
    lastVerified: "2026-12-10",
  },

  UNITEDHEALTHCARE: {
    label: "UnitedHealthcare",
    filingDeadlineDays: 90,
    correctedClaimDays: 180,
    appealDeadlineDays: 180,
    requiresPriorAuth: true,
    retroAuthAllowed: false,
    portalUrl: "https://www.uhcprovider.com",
    portalName: "UHC Provider Portal",
    payerNote:
      "90-day filing window — one of the shortest among commercial payers. Corrected claims can be submitted within 180 days from the original remittance date. Full reconsideration + appeal must be completed within 12 months of original EOB.",
    filingDeadlineSourceUrl:
      "https://www.uhcprovider.com/en/claims-payments-billing.html",
    appealDeadlineSourceUrl:
      "https://www.uhcprovider.com/en/claims-payments-billing/appeals.html",
    lastVerified: "2026-12-10",
  },

  AETNA: {
    label: "Aetna",
    filingDeadlineDays: 90,
    correctedClaimDays: 90,
    appealDeadlineDays: 180,
    requiresPriorAuth: true,
    retroAuthAllowed: false,
    portalUrl: "https://www.aetna.com/health-care-professionals",
    portalName: "Aetna Provider Portal",
    payerNote:
      "Filing deadline is set by your individual Aetna contract — often 90 days but verify. Texas state law extends appeal rights up to 4 years for certain disputes. First-level reconsideration: 180 days. Second-level appeal: 60 days from reconsideration decision.",
    // Aetna's "state exceptions to filing standard" page
    filingDeadlineSourceUrl:
      "https://www.aetna.com/health-care-professionals/disputes-appeals/provider-appeals.html",
    appealDeadlineSourceUrl:
      "https://www.aetna.com/health-care-professionals/disputes-appeals/disputes-appeals-overview.html",
    lastVerified: "2026-12-10",
  },

  CIGNA: {
    label: "Cigna",
    filingDeadlineDays: 90,
    correctedClaimDays: 90,
    appealDeadlineDays: 180,
    requiresPriorAuth: true,
    retroAuthAllowed: false,
    portalUrl: "https://cignaforhcp.cigna.com",
    portalName: "CignaforHCP Provider Portal",
    payerNote:
      "90 days in-network, 180 days out-of-network. Appeals due within 180 calendar days of payment or denial notice. If dispute concerns an adjusted payment, the clock runs from the last payment adjustment date.",
    filingDeadlineSourceUrl:
      "https://www.cigna.com/health-care-providers/coverage-and-claims/submit-claims/when-to-file-claims",
    appealDeadlineSourceUrl:
      "https://www.cigna.com/health-care-providers/coverage-and-claims/appeals-disputes/how-to-submit",
    lastVerified: "2026-12-10",
  },
};

export function getInsuranceRule(insurer: string): InsuranceRule {
  const rule = INSURANCE_RULES[insurer as Insurer];
  if (!rule) throw new Error(`Unknown insurer: ${insurer}`);
  return rule;
}

// ─── ISO date helpers (calendar dates, no timezone drift) ─────────────────────

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidISODate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function parseISODateUTC(value: string): Date {
  if (!isValidISODate(value)) {
    throw new Error(`Invalid calendar date: ${value}. Expected YYYY-MM-DD.`);
  }
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatISODateUTC(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Today as a local calendar date (deadlines are local-date concepts). */
export function todayISO(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDaysToISODate(value: string, days: number): string {
  const date = parseISODateUTC(value);
  date.setUTCDate(date.getUTCDate() + days);
  return formatISODateUTC(date);
}

// ─── Deadline computation ─────────────────────────────────────────────────────

export function computeFilingDeadline(
  serviceDateStr: string,
  insurer: string,
): Date {
  const rule = getInsuranceRule(insurer);
  return parseISODateUTC(
    addDaysToISODate(serviceDateStr, rule.filingDeadlineDays),
  );
}

export function computeCorrectionDeadline(
  denialDateStr: string,
  insurer: string,
): Date {
  const rule = getInsuranceRule(insurer);
  return parseISODateUTC(
    addDaysToISODate(denialDateStr, rule.correctedClaimDays),
  );
}

export function computeAppealDeadline(
  denialDateStr: string,
  insurer: string,
): Date {
  const rule = getInsuranceRule(insurer);
  return parseISODateUTC(
    addDaysToISODate(denialDateStr, rule.appealDeadlineDays),
  );
}

/**
 * Calendar days from today until a deadline. Negative means the deadline passed.
 */
export function daysUntil(deadlineStr: string): number {
  if (!isValidISODate(deadlineStr)) {
    throw new Error(`Invalid deadline: ${deadlineStr}`);
  }
  const [year, month, day] = deadlineStr.split("-").map(Number);
  const deadline = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round(
    (deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );
}

export function urgencyLevel(daysLeft: number): Urgency {
  if (daysLeft < 0) return "EXPIRED";
  if (daysLeft <= 10) return "RED";
  if (daysLeft <= 20) return "YELLOW";
  return "GREEN";
}

// ─── Applicable deadlines ─────────────────────────────────────────────────────
// A claim can have a filing, correction and appeal clock. Only the clocks that
// are actually running for the claim's current status should drive urgency.

export type DeadlineKind = "FILING" | "CORRECTION" | "APPEAL";

export interface DeadlineClaim {
  insurer: Insurer;
  status: ClaimStatus;
  denialType?: DenialType | null;
  filingDeadline: string;
  correctionDeadline?: string | null;
  appealDeadline?: string | null;
  filingDeadlineSourceUrl?: string | null;
  correctionDeadlineSourceUrl?: string | null;
  appealDeadlineSourceUrl?: string | null;
  payerRulesVerifiedAt?: string | null;
}

export interface ApplicableDeadline {
  kind: DeadlineKind;
  date: string;
  daysLeft: number;
  urgency: Urgency;
  sourceUrl: string | null;
  verifiedAt: string | null;
}

export function getApplicableDeadlines(
  claim: DeadlineClaim,
): ApplicableDeadline[] {
  const rule = getInsuranceRule(claim.insurer);
  const verifiedAt =
    claim.payerRulesVerifiedAt ?? rule.lastVerified ?? null;

  const make = (
    kind: DeadlineKind,
    date: string | null | undefined,
    sourceUrl: string | null | undefined,
    fallbackSource: string,
  ): ApplicableDeadline | null => {
    if (!date) return null;
    const daysLeft = daysUntil(date);
    return {
      kind,
      date,
      daysLeft,
      urgency: urgencyLevel(daysLeft),
      sourceUrl: sourceUrl ?? fallbackSource,
      verifiedAt,
    };
  };

  const filing = () =>
    make(
      "FILING",
      claim.filingDeadline,
      claim.filingDeadlineSourceUrl,
      rule.filingDeadlineSourceUrl,
    );
  const correction = () =>
    make(
      "CORRECTION",
      claim.correctionDeadline,
      claim.correctionDeadlineSourceUrl,
      rule.filingDeadlineSourceUrl,
    );
  const appeal = () =>
    make(
      "APPEAL",
      claim.appealDeadline,
      claim.appealDeadlineSourceUrl,
      rule.appealDeadlineSourceUrl,
    );

  const deadlines: Array<ApplicableDeadline | null> = [];

  switch (claim.status) {
    case "PENDING":
      deadlines.push(filing());
      break;

    case "CORRECTED": {
      const correctionDeadline = correction();
      deadlines.push(
        correctionDeadline,
        correctionDeadline ? null : filing(),
      );
      break;
    }

    case "DENIED":
      // A coding-error denial can be fixed on the correction clock *or* appealed.
      if (claim.denialType === "CODING_ERROR") {
        deadlines.push(correction());
      }
      deadlines.push(appeal(), appeal() ? null : filing());
      break;

    case "APPEAL_IN_PROGRESS":
      deadlines.push(appeal(), appeal() ? null : filing());
      break;

    case "RESUBMITTED":
      // Already resubmitted; no active filing/appeal clock is modeled.
      break;

    case "PAID":
    case "APPEAL_DENIED":
    case "VOID":
      // Terminal statuses — nothing actionable.
      break;

    default:
      deadlines.push(filing());
  }

  // De-duplicate by kind/date and sort most urgent first.
  const seen = new Set<string>();
  return deadlines
    .filter((deadline): deadline is ApplicableDeadline => deadline !== null)
    .filter((deadline) => {
      const key = `${deadline.kind}:${deadline.date}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

export function getPrimaryDeadline(
  claim: DeadlineClaim,
): ApplicableDeadline | null {
  return getApplicableDeadlines(claim)[0] ?? null;
}

export function getClaimUrgency(claim: DeadlineClaim): Urgency {
  return getPrimaryDeadline(claim)?.urgency ?? "GREEN";
}

export function urgencyRank(urgency: Urgency): number {
  switch (urgency) {
    case "EXPIRED":
      return 0;
    case "RED":
      return 1;
    case "YELLOW":
      return 2;
    case "GREEN":
      return 3;
    default:
      return 4;
  }
}

export function isTerminalStatus(status: ClaimStatus): boolean {
  return status === "PAID" || status === "APPEAL_DENIED" || status === "VOID";
}
