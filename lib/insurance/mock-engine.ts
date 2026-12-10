import type { Claim } from "@/lib/db/schema";
import { INSURANCE_RULES, todayISO } from "@/lib/insurance/rules";

export interface MockInsuranceResult {
  status: "PAID" | "DENIED" | "PENDING";
  amountPaid?: string;
  paidDate?: string;
  denialReason?: string;
  denialCode?: string;
  note: string;
  reconciliation?: {
    contractualAdjustment: string;
    patientResponsibility: string;
    deniedAmount: string;
    underpayment: string;
    expectedAllowed?: string;
  };
}

type RandomFn = () => number;

/**
 * Demo-only override so a screen recording can rely on a predictable payer
 * response instead of the 50/50 live mix. Ignored in production.
 *
 *   DEMO_ERA_OUTCOME=PAID npm run dev
 *   DEMO_ERA_PAY_RATE=0.8865   (optional, fraction of the billed amount)
 */
function forcedOutcome(): "PAID" | "PENDING" | "DENIED" | null {
  if (process.env.NODE_ENV === "production") return null;
  const value = process.env.DEMO_ERA_OUTCOME?.trim().toUpperCase();
  if (value === "PAID" || value === "PENDING" || value === "DENIED") {
    return value;
  }
  return null;
}

// ─── Denial scenarios per payer ───────────────────────────────────────────────
// The most common real-world denial reasons per payer. Weights are tuned so
// demos produce a realistic mix without being uniform.

export const PAYER_DENIAL_SCENARIOS: Record<
  string,
  Array<{ reason: string; code: string; weight: number }>
> = {
  TX_MEDICAID_TMHP: [
    { reason: "Prior Authorization Not Obtained", code: "CO-197", weight: 35 },
    {
      reason: "Patient Not Eligible On Date Of Service",
      code: "CO-27",
      weight: 25,
    },
    {
      reason: "Missing Modifier for Telehealth Service",
      code: "CO-4",
      weight: 20,
    },
    { reason: "Timely Filing Limit Exceeded", code: "CO-29", weight: 10 },
    { reason: "Service Not Covered Under Plan", code: "CO-96", weight: 10 },
  ],
  TX_MEDICAID_SUPERIOR: [
    {
      reason: "Prior Authorization Required for >31 Visits This Year",
      code: "CO-197",
      weight: 40,
    },
    {
      reason: "Patient Not Eligible On Date Of Service",
      code: "CO-27",
      weight: 25,
    },
    {
      reason: "Missing Modifier for Telehealth Service",
      code: "CO-4",
      weight: 20,
    },
    { reason: "Duplicate Claim Submitted", code: "CO-18", weight: 15 },
  ],
  TX_MEDICAID_MOLINA: [
    { reason: "Prior Authorization Not Obtained", code: "CO-197", weight: 40 },
    { reason: "Invalid Diagnosis Code for Service", code: "CO-11", weight: 20 },
    {
      reason: "Patient Not Eligible On Date Of Service",
      code: "CO-27",
      weight: 25,
    },
    {
      reason: "Missing or Incomplete Claim Information",
      code: "CO-16",
      weight: 15,
    },
  ],
  TX_MEDICAID_BCBSTX: [
    { reason: "Prior Authorization Not Obtained", code: "CO-197", weight: 30 },
    {
      reason: "Service Not Covered Under STAR Plan",
      code: "CO-96",
      weight: 25,
    },
    {
      reason: "Patient Not Eligible On Date Of Service",
      code: "CO-27",
      weight: 25,
    },
    {
      reason: "Missing Modifier for Telehealth Service",
      code: "CO-4",
      weight: 20,
    },
  ],
  MEDICARE: [
    { reason: "Service Not Medically Necessary", code: "CO-50", weight: 30 },
    { reason: "Missing or Invalid Diagnosis Code", code: "CO-11", weight: 25 },
    {
      reason: "Patient Not Eligible On Date Of Service",
      code: "CO-27",
      weight: 25,
    },
    { reason: "Duplicate Claim Submitted", code: "CO-18", weight: 20 },
  ],
  BCBSTX_COMMERCIAL: [
    { reason: "Prior Authorization Not Obtained", code: "CO-197", weight: 35 },
    {
      reason: "Service Not Covered Under Plan Benefits",
      code: "CO-96",
      weight: 25,
    },
    {
      reason: "Patient Not Eligible On Date Of Service",
      code: "CO-27",
      weight: 25,
    },
    {
      reason: "Missing Modifier for Telehealth Service",
      code: "CO-4",
      weight: 15,
    },
  ],
  UNITEDHEALTHCARE: [
    { reason: "Prior Authorization Not Obtained", code: "CO-197", weight: 40 },
    {
      reason: "Patient Not Eligible On Date Of Service",
      code: "CO-27",
      weight: 20,
    },
    { reason: "Timely Filing Limit Exceeded", code: "CO-29", weight: 20 },
    {
      reason: "Missing Modifier for Telehealth Service",
      code: "CO-4",
      weight: 20,
    },
  ],
  AETNA: [
    { reason: "Prior Authorization Not Obtained", code: "CO-197", weight: 35 },
    { reason: "Service Not Covered Under Plan", code: "CO-96", weight: 25 },
    {
      reason: "Patient Not Eligible On Date Of Service",
      code: "CO-27",
      weight: 25,
    },
    { reason: "Invalid CPT Code for Diagnosis", code: "CO-11", weight: 15 },
  ],
  CIGNA: [
    { reason: "Prior Authorization Not Obtained", code: "CO-197", weight: 35 },
    {
      reason: "Missing Modifier for Telehealth Service",
      code: "CO-4",
      weight: 25,
    },
    {
      reason: "Patient Not Eligible On Date Of Service",
      code: "CO-27",
      weight: 25,
    },
    { reason: "Service Not Covered Under Plan", code: "CO-96", weight: 15 },
  ],
};

// ─── Claim-aware scenario filters ────────────────────────────────────────────
// The mock payer should not deny a claim for something the claim already
// satisfies. These checks keep the demo adjudication internally consistent.

const TELEHEALTH_MODIFIERS = new Set(["95", "GT", "93", "FQ", "GQ"]);
const TELEHEALTH_PLACE_OF_SERVICE = new Set(["02", "10"]);

function hasTelehealthModifier(claim: Claim): boolean {
  const modifier = claim.cptModifier?.trim().toUpperCase();
  return Boolean(modifier && TELEHEALTH_MODIFIERS.has(modifier));
}

function isTelehealthClaim(claim: Claim): boolean {
  const placeOfService = claim.placeOfService?.trim();
  return (
    Boolean(placeOfService && TELEHEALTH_PLACE_OF_SERVICE.has(placeOfService)) ||
    hasTelehealthModifier(claim) ||
    /telehealth|telemedicine|virtual/i.test(claim.serviceType)
  );
}

function scenarioApplies(
  claim: Claim,
  scenario: { reason: string; code: string },
  today: string,
): boolean {
  switch (scenario.code) {
    case "CO-4":
      // A missing-modifier denial only makes sense for a telehealth service
      // that does not already carry a telehealth modifier.
      return isTelehealthClaim(claim) && !hasTelehealthModifier(claim);
    case "CO-197":
      // Do not deny for missing prior authorization when the payer's rules do
      // not require it.
      return INSURANCE_RULES[claim.insurer]?.requiresPriorAuth ?? true;
    case "CO-29":
      // Timely filing cannot be exceeded while the filing window is still open.
      return today > claim.filingDeadline;
    default:
      return true;
  }
}

/**
 * Payer denial scenarios that do not contradict the claim's own data, keeping
 * their configured weights. Falls back to the full payer table in the unlikely
 * case every scenario is excluded, so a denial always has a reason.
 */
export function getApplicableDenialScenarios(
  claim: Claim,
  today: string = todayISO(),
): Array<{ reason: string; code: string; weight: number }> {
  const scenarios =
    PAYER_DENIAL_SCENARIOS[claim.insurer] ??
    PAYER_DENIAL_SCENARIOS.TX_MEDICAID_TMHP;
  const applicable = scenarios.filter((scenario) =>
    scenarioApplies(claim, scenario, today),
  );

  return applicable.length > 0 ? applicable : scenarios;
}

// ─── Weighted random picker ───────────────────────────────────────────────────

function pickWeighted<T extends { weight: number }>(
  items: T[],
  random: RandomFn,
): T {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let value = random() * total;

  for (const item of items) {
    value -= item.weight;
    if (value <= 0) return item;
  }

  return items[items.length - 1];
}

// ─── Mock insurance engine ────────────────────────────────────────────────────
// Simulates an ERA 835 response: 50% PAID, 10% still PENDING, 40% DENIED.
// `random` is injectable so unit tests can exercise every branch deterministically.

export function runMockInsuranceCheck(
  claim: Claim,
  random: RandomFn = Math.random,
): MockInsuranceResult {
  const today = todayISO();
  const forced = forcedOutcome();
  const roll = forced
    ? forced === "PAID"
      ? 0
      : forced === "PENDING"
        ? 0.55
        : 0.9
    : random();

  if (roll < 0.5) {
    // Insurance typically pays 80–95% of the billed amount.
    const configuredRate = Number.parseFloat(
      process.env.DEMO_ERA_PAY_RATE ?? "",
    );
    const payRate =
      forced === "PAID" &&
      Number.isFinite(configuredRate) &&
      configuredRate > 0.1 &&
      configuredRate < 1
        ? configuredRate
        : 0.8 + random() * 0.15;
    const amountPaid = (Number.parseFloat(claim.amountBilled) * payRate).toFixed(
      2,
    );

    return {
      status: "PAID",
      amountPaid,
      paidDate: today,
      note: `Paid at ${Math.round(payRate * 100)}% of billed amount (standard payer rate)`,
      // This mock 835 carries the allowed amount and one contractual
      // adjustment. Real remittances can populate patient responsibility or
      // denied lines through the same reconciliation fields.
      reconciliation: {
        contractualAdjustment: (
          Number.parseFloat(claim.amountBilled) - Number.parseFloat(amountPaid)
        ).toFixed(2),
        patientResponsibility: "0.00",
        deniedAmount: "0.00",
        underpayment: "0.00",
        expectedAllowed: amountPaid,
      },
    };
  }

  if (roll < 0.6) {
    return {
      status: "PENDING",
      note: "Claim is still being processed by insurance. Check again in a few days.",
    };
  }

  const scenarios = getApplicableDenialScenarios(claim, today);
  const denial = pickWeighted(scenarios, random);

  return {
    status: "DENIED",
    denialReason: denial.reason,
    denialCode: denial.code,
    note: `Claim denied by ${claim.insurerLabel}`,
  };
}
