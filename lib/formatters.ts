import type { ClaimStatus, Urgency } from "@/lib/types";

const CURRENCY = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});

const CURRENCY_WHOLE = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const MONTH_DAY_YEAR = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const MONTH_DAY = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const DATE_TIME = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function toDate(value: string | Date): Date {
  if (value instanceof Date) return value;
  // Date-only strings are calendar dates; parse them in local time to avoid
  // shifting a day in negative timezones.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  }
  return new Date(value);
}

export function formatCurrency(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "$0.00";
  const num =
    typeof value === "string"
      ? Number.parseFloat(value.replace(/[^0-9.-]/g, ""))
      : value;
  if (!Number.isFinite(num)) return "$0.00";
  return CURRENCY.format(num);
}

export function formatCurrencyWhole(
  value: string | number | null | undefined,
): string {
  if (value === null || value === undefined || value === "") return "$0";
  const num =
    typeof value === "string"
      ? Number.parseFloat(value.replace(/[^0-9.-]/g, ""))
      : value;
  if (!Number.isFinite(num)) return "$0";
  return CURRENCY_WHOLE.format(num);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  return MONTH_DAY_YEAR.format(date);
}

export function formatDateShort(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  return MONTH_DAY.format(date);
}

export function formatDateNumeric(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${month}/${day}/${date.getFullYear()}`;
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  return DATE_TIME.format(date);
}

export function formatDaysLeft(value: string | Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadline = toDate(value);
  deadline.setHours(0, 0, 0, 0);
  return Math.round(
    (deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );
}

export function getUrgencyFromDays(
  days: number,
): "RED" | "YELLOW" | "GREEN" | "EXPIRED" {
  if (days < 0) return "EXPIRED";
  if (days <= 10) return "RED";
  if (days <= 20) return "YELLOW";
  return "GREEN";
}

export function formatDaysLabel(days: number): string {
  if (days < 0) {
    const overdue = Math.abs(days);
    return overdue === 1 ? "1 day overdue" : `${overdue} days overdue`;
  }
  if (days === 0) return "Due today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

export const STATUS_LABELS: Record<ClaimStatus, string> = {
  PENDING: "Pending",
  PAID: "Paid",
  DENIED: "Denied",
  CORRECTED: "Corrected",
  APPEAL_IN_PROGRESS: "Appeal in progress",
  APPEAL_DENIED: "Appeal denied",
  RESUBMITTED: "Resubmitted",
  VOID: "Voided",
};

export const STATUS_ORDER: Record<ClaimStatus, number> = {
  DENIED: 0,
  APPEAL_IN_PROGRESS: 1,
  CORRECTED: 2,
  RESUBMITTED: 3,
  PENDING: 4,
  PAID: 5,
  APPEAL_DENIED: 6,
  VOID: 7,
};

export function statusLabel(status: ClaimStatus): string {
  return STATUS_LABELS[status] ?? status;
}

export function isTerminalStatus(status: ClaimStatus): boolean {
  return status === "PAID" || status === "APPEAL_DENIED" || status === "VOID";
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function shortId(id: string): string {
  return id.slice(0, 8).toUpperCase();
}

export function truncate(value: string, max = 80): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

export function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function pluralize(
  count: number,
  singular: string,
  plural?: string,
): string {
  return count === 1 ? singular : (plural ?? `${singular}s`);
}

export function percentOf(value: number, total: number): number {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

export function getUrgencyMeta(urgency: Urgency) {
  switch (urgency) {
    case "EXPIRED":
      return {
        label: "Expired",
        dot: "bg-clay-700",
        text: "text-clay-800",
        bg: "bg-clay-100",
        border: "border-clay-200",
      };
    case "RED":
      return {
        label: "Act today",
        dot: "bg-clay-600",
        text: "text-clay-700",
        bg: "bg-clay-50",
        border: "border-clay-200",
      };
    case "YELLOW":
      return {
        label: "Act soon",
        dot: "bg-gold-600",
        text: "text-gold-700",
        bg: "bg-gold-50",
        border: "border-gold-200",
      };
    default:
      return {
        label: "On track",
        dot: "bg-sage-600",
        text: "text-sage-700",
        bg: "bg-sage-50",
        border: "border-sage-200",
      };
  }
}

export function amountAtRisk(claim: {
  amountBilled: string;
  amountPaid: string;
}): number {
  const billed = Number.parseFloat(claim.amountBilled) || 0;
  const paid = Number.parseFloat(claim.amountPaid) || 0;
  return Math.max(billed - paid, 0);
}

export function todayISODate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const DENIAL_TYPE_LABELS: Record<string, string> = {
  CODING_ERROR: "Coding error",
  PRIOR_AUTH: "Prior authorization",
  ELIGIBILITY: "Eligibility",
  TIMELY_FILING: "Timely filing",
  DUPLICATE: "Duplicate",
  NOT_COVERED: "Not covered",
  MISSING_INFO: "Missing information",
};

export const PLACE_OF_SERVICE_LABELS: Record<string, string> = {
  "02": "02 — Telehealth",
  "11": "11 — Office",
};
