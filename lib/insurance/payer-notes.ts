import type { Insurer } from "@/lib/domain";
import { INSURANCE_RULES } from "./rules";

export interface OfficialReference {
  label: string;
  url: string;
  lastVerified: string | null;
}

export interface PayerIntelligence {
  payerNote: string;
  requiresPriorAuth: boolean;
  retroAuthAllowed: boolean;
  portalUrl: string;
  portalName: string;
  references: OfficialReference[];
}

export function getPayerNote(insurer: Insurer): string {
  const rule = INSURANCE_RULES[insurer];
  if (!rule) throw new Error(`Unknown insurer: ${insurer}`);
  return rule.payerNote;
}

/**
 * Official links shown alongside AI output and embedded in generated PDFs.
 */
export function getOfficialReferences(
  insurer: Insurer,
): OfficialReference[] {
  const rule = INSURANCE_RULES[insurer];
  if (!rule) throw new Error(`Unknown insurer: ${insurer}`);

  const references: OfficialReference[] = [
    {
      label: `${rule.portalName} (payer portal)`,
      url: rule.portalUrl,
      lastVerified: rule.lastVerified,
    },
    {
      label: `${rule.label} — filing deadline source`,
      url: rule.filingDeadlineSourceUrl,
      lastVerified: rule.lastVerified,
    },
    {
      label: `${rule.label} — appeal deadline source`,
      url: rule.appealDeadlineSourceUrl,
      lastVerified: rule.lastVerified,
    },
  ];

  const seen = new Set<string>();
  return references.filter((reference) => {
    if (seen.has(reference.url)) return false;
    seen.add(reference.url);
    return true;
  });
}

export function getPayerIntelligence(insurer: Insurer): PayerIntelligence {
  const rule = INSURANCE_RULES[insurer];
  if (!rule) throw new Error(`Unknown insurer: ${insurer}`);
  return {
    payerNote: rule.payerNote,
    requiresPriorAuth: rule.requiresPriorAuth,
    retroAuthAllowed: rule.retroAuthAllowed,
    portalUrl: rule.portalUrl,
    portalName: rule.portalName,
    references: getOfficialReferences(insurer),
  };
}
