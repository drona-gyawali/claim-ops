import type { Insurer } from "@/lib/domain";
import { INSURANCE_RULES } from "./rules";

export interface PayerPortal {
  url: string;
  name: string;
}

/** Portal lookup used by API responses and the UI. */
export function getPayerPortal(insurer: Insurer): PayerPortal {
  const rule = INSURANCE_RULES[insurer];
  if (!rule) throw new Error(`Unknown insurer: ${insurer}`);
  return { url: rule.portalUrl, name: rule.portalName };
}

export const PAYER_PORTALS = Object.fromEntries(
  Object.entries(INSURANCE_RULES).map(([insurer, rule]) => [
    insurer,
    { url: rule.portalUrl, name: rule.portalName },
  ]),
) as Record<Insurer, PayerPortal>;
