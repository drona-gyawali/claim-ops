const PREFIXES: Record<string, string> = {
  TX_MEDICAID_TMHP: "TXM",
  TX_MEDICAID_SUPERIOR: "SUP",
  TX_MEDICAID_MOLINA: "MOL",
  TX_MEDICAID_BCBSTX: "BCB",
  MEDICARE: "MCR",
  BCBSTX_COMMERCIAL: "BCX",
  UNITEDHEALTHCARE: "UHC",
  AETNA: "AET",
  CIGNA: "CGN",
};

function randomDigits(length: number): string {
  let result = "";
  for (let index = 0; index < length; index += 1) {
    result += Math.floor(Math.random() * 10);
  }
  return result;
}

/** Realistic-looking ERA 835 trace number for the mock payer response. */
export function generateEraReference(insurer: string): string {
  const prefix = PREFIXES[insurer] ?? "ERA";
  const year = new Date().getFullYear();
  const num = Math.floor(Math.random() * 900000) + 100000;
  return `${prefix}-${year}-${num}`;
}

/** Mock appeal receipt number returned by the in-app submission gateway. */
export function generateAppealReference(insurer: string): string {
  const prefix = PREFIXES[insurer] ?? "APL";
  const year = new Date().getFullYear();
  return `APL-${prefix}-${year}-${randomDigits(6)}`;
}

/** Mock payer acknowledgement number shown after transmission. */
export function generatePayerAckReference(insurer: string): string {
  const prefix = PREFIXES[insurer] ?? "ACK";
  const year = new Date().getFullYear();
  return `${prefix}-ACK-${year}-${randomDigits(7)}`;
}

export function generatePaymentTrace(insurer: string): string {
  const prefix = PREFIXES[insurer] ?? "PMT";
  const year = new Date().getFullYear();
  return `${prefix}-PMT-${year}-${randomDigits(6)}`;
}
