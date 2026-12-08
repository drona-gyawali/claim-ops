/**
 * Money helpers. All arithmetic for dashboard totals uses integer cents so
 * Postgres numeric strings never produce floating-point drift.
 */

export function toMoneyString(value: number | string): string {
  const numeric = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(numeric)) {
    throw new Error(`Invalid money value: ${value}`);
  }
  return numeric.toFixed(2);
}

export function moneyToCents(value: number | string): number {
  const numeric = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(numeric)) {
    throw new Error(`Invalid money value: ${value}`);
  }
  return Math.round(numeric * 100);
}

export function centsToMoney(cents: number): string {
  return (cents / 100).toFixed(2);
}
