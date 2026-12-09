"use client";

import { formatDate, formatDaysLabel } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { ClaimDetail, DeadlineKind } from "@/lib/types";

export const DEADLINE_LABELS: Record<DeadlineKind, string> = {
  FILING: "Filing",
  CORRECTION: "Correction",
  APPEAL: "Appeal",
};

function parseISODate(value: string): number {
  const [year, month, day] = value.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function daysBetween(start: string, end: string): number {
  const diff = parseISODate(end) - parseISODate(start);
  return Math.max(0, Math.round(diff / 86_400_000));
}

/**
 * The single deadline treatment for the claim sheet and the appeal workspace.
 * It hides itself when the claim has no active clock.
 */
export function DeadlineStrip({
  claim,
  className,
}: {
  claim: ClaimDetail;
  className?: string;
}) {
  const deadline = claim.primaryDeadline;
  if (
    !deadline ||
    claim.status === "PAID" ||
    claim.status === "APPEAL_DENIED"
  ) {
    return null;
  }

  const startDate =
    deadline.kind === "FILING"
      ? claim.serviceDate
      : (claim.denialDate ?? claim.serviceDate);
  const totalDays = Math.max(daysBetween(startDate, deadline.date), 1);
  const usedDays = Math.max(
    0,
    Math.min(totalDays, totalDays - Math.max(deadline.daysLeft, 0)),
  );
  const percent =
    deadline.urgency === "EXPIRED" || deadline.daysLeft <= 0
      ? 100
      : Math.min(100, Math.round((usedDays / totalDays) * 100));

  const style =
    deadline.urgency === "EXPIRED"
      ? {
          container: "border-clay-700 bg-clay-700 text-white",
          track: "bg-white/25",
          bar: "bg-white",
          helper: "text-white/85",
        }
      : deadline.urgency === "RED"
        ? {
            container: "border-clay-200 bg-clay-50 text-clay-700",
            track: "bg-clay-100",
            bar: "bg-clay-500",
            helper: "text-clay-700/85",
          }
        : deadline.urgency === "YELLOW"
          ? {
              container: "border-gold-200 bg-gold-50 text-gold-800",
              track: "bg-gold-100",
              bar: "bg-gold-500",
              helper: "text-gold-800/85",
            }
          : {
              container: "border-line bg-canvas/60 text-ink-muted",
              track: "bg-canvas-deep",
              bar: "bg-ink-muted/50",
              helper: "text-ink-muted",
            };

  const rightLabel =
    deadline.urgency === "EXPIRED" || deadline.daysLeft < 0
      ? "Past deadline"
      : formatDaysLabel(deadline.daysLeft);

  return (
    <div
      className={cn("rounded-xl border px-4 py-3", style.container, className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-[13px] font-medium">
          {DEADLINE_LABELS[deadline.kind]} due {formatDate(deadline.date)}
        </p>
        <p className="text-[13px] font-medium tabular-nums">{rightLabel}</p>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={totalDays}
        aria-valuenow={usedDays}
        aria-valuetext={`${usedDays} of ${totalDays} days used`}
        className={cn(
          "mt-2.5 h-1.5 w-full overflow-hidden rounded-full",
          style.track,
        )}
      >
        <div
          className={cn("h-full rounded-full", style.bar)}
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className={cn("mt-1.5 text-[12px]", style.helper)}>
        {usedDays} of {totalDays} days used
      </p>
    </div>
  );
}
