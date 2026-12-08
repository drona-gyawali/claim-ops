import type { Insurer } from "@/lib/domain";
import { getInsuranceRule } from "./rules";

export interface ClaimDeadlineSnapshot {
  filingDeadline: string;
  correctionDeadline: string | null;
  appealDeadline: string | null;
  filingDeadlineSourceUrl: string;
  correctionDeadlineSourceUrl: string | null;
  appealDeadlineSourceUrl: string | null;
  payerRulesVerifiedAt: string;
}

function addDaysISO(value: string, days: number): string {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function filingDeadlineSnapshot(
  insurer: Insurer,
  serviceDate: string,
): Pick<
  ClaimDeadlineSnapshot,
  | "filingDeadline"
  | "filingDeadlineSourceUrl"
  | "payerRulesVerifiedAt"
> {
  const rule = getInsuranceRule(insurer);
  return {
    filingDeadline: addDaysISO(serviceDate, rule.filingDeadlineDays),
    filingDeadlineSourceUrl: rule.filingDeadlineSourceUrl,
    payerRulesVerifiedAt: rule.lastVerified,
  };
}

export function denialDeadlineSnapshot(
  insurer: Insurer,
  denialDate: string,
): Pick<
  ClaimDeadlineSnapshot,
  | "correctionDeadline"
  | "appealDeadline"
  | "correctionDeadlineSourceUrl"
  | "appealDeadlineSourceUrl"
  | "payerRulesVerifiedAt"
> {
  const rule = getInsuranceRule(insurer);
  return {
    correctionDeadline: addDaysISO(denialDate, rule.correctedClaimDays),
    appealDeadline: addDaysISO(denialDate, rule.appealDeadlineDays),
    correctionDeadlineSourceUrl: rule.filingDeadlineSourceUrl,
    appealDeadlineSourceUrl: rule.appealDeadlineSourceUrl,
    payerRulesVerifiedAt: rule.lastVerified,
  };
}
