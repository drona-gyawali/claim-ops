"use client";

import { ClipboardList } from "lucide-react";
import { StatusBadge } from "@/components/claims/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDaysLabel, shortId } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Claim } from "@/lib/types";

/** Earliest deadline first, settled claims last. */
export function sortQueueClaims(claims: Claim[]) {
  return [...claims].sort((a, b) => {
    const aDays = a.primaryDeadline?.daysLeft ?? Number.POSITIVE_INFINITY;
    const bDays = b.primaryDeadline?.daysLeft ?? Number.POSITIVE_INFINITY;
    return aDays - bDays;
  });
}

interface ClaimQueueProps {
  claims: Claim[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  loading?: boolean;
  emptyMessage?: string;
}

export function ClaimQueue({
  claims,
  selectedId,
  onSelect,
  loading,
  emptyMessage = "No claims are available.",
}: ClaimQueueProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-canvas-deep/30 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <ClipboardList className="size-3.5 shrink-0 text-gold-700" />
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
            Claim queue
          </p>
          <span className="rounded-full bg-surface px-1.5 py-0.5 text-[9.5px] font-semibold tabular-nums text-ink-muted ring-1 ring-inset ring-line">
            {loading ? "…" : claims.length}
          </span>
        </div>
        <p className="truncate text-[9.5px] text-ink-muted/60">
          Earliest deadline first
        </p>
      </div>

      <div className="max-h-[292px] overflow-y-auto scrollbar-thin">
        {loading && claims.length === 0 ? (
          <div className="divide-y divide-line/60">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3 px-4 py-3">
                <Skeleton className="size-7 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3 w-36" />
                  <Skeleton className="h-2.5 w-28" />
                </div>
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-3 w-14" />
              </div>
            ))}
          </div>
        ) : claims.length === 0 ? (
          <p className="px-4 py-8 text-center text-[11.5px] text-ink-muted">
            {emptyMessage}
          </p>
        ) : (
          claims.map((claim, index) => {
            const selected = claim.id === selectedId;
            const deadline = claim.primaryDeadline;
            return (
              <button
                key={claim.id}
                type="button"
                onClick={() => onSelect(claim.id)}
                aria-pressed={selected}
                className={cn(
                  "flex w-full items-center gap-3 border-l-2 border-b border-b-line/60 px-4 py-2.5 text-left transition-colors last:border-b-0",
                  selected
                    ? "border-l-gold-500 bg-gold-50/50"
                    : "border-l-transparent hover:bg-canvas/70",
                )}
              >
                <span className="hidden w-4 shrink-0 text-[10px] font-semibold tabular-nums text-ink-muted/40 sm:block">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-[12px] font-semibold text-ink">
                      {claim.patientName}
                    </span>
                    <span className="shrink-0 font-mono text-[9.5px] text-ink-muted/60">
                      {shortId(claim.id)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[10px] text-ink-muted">
                    {claim.insurerLabel} · {formatCurrency(claim.amountBilled)}
                  </p>
                </div>

                <StatusBadge
                  status={claim.status}
                  className="hidden shrink-0 sm:inline-flex"
                />

                <div className="w-[76px] shrink-0 text-right">
                  <p
                    className={cn(
                      "text-[10px] font-semibold tabular-nums",
                      !deadline
                        ? "text-ink-muted/50"
                        : deadline.daysLeft < 0
                          ? "text-clay-700"
                          : deadline.daysLeft <= 10
                            ? "text-clay-700"
                            : deadline.daysLeft <= 20
                              ? "text-gold-700"
                              : "text-sage-700",
                    )}
                  >
                    {deadline ? formatDaysLabel(deadline.daysLeft) : "No clock"}
                  </p>
                  <p className="text-[9px] uppercase tracking-[0.06em] text-ink-muted/50">
                    {deadline?.kind ?? "settled"}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
