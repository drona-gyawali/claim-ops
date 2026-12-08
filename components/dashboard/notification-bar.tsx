"use client";

import { AlertTriangle, ArrowRight, X } from "lucide-react";
import { formatDaysLabel } from "@/lib/formatters";
import type { Claim, Urgency } from "@/lib/types";

interface NotificationBarProps {
  urgentClaims: Claim[];
  expiredClaims: Claim[];
  urgentTotal: number;
  expiredTotal: number;
  loading?: boolean;
  onDismiss: () => void;
  onClaimClick: (id: string) => void;
  onViewAll: (urgency: Urgency) => void;
}

export function NotificationBar({
  urgentClaims,
  expiredClaims,
  urgentTotal,
  expiredTotal,
  loading,
  onDismiss,
  onClaimClick,
  onViewAll,
}: NotificationBarProps) {
  if (urgentTotal === 0 && expiredTotal === 0) return null;

  const leadUrgent = urgentTotal > 0;
  const claims = leadUrgent ? urgentClaims : expiredClaims;

  return (
    <div
      role="alert"
      aria-live="polite"
      className="flex min-h-[46px] shrink-0 items-center gap-3 border-b border-line/70 bg-clay-50/70 px-6 py-2 lg:px-8"
    >
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-clay-100 text-clay-700">
        <AlertTriangle className="size-3" />
      </span>

      <p className="shrink-0 text-[12px] font-semibold text-clay-800">
        {leadUrgent
          ? `${urgentTotal} ${urgentTotal === 1 ? "claim needs" : "claims need"} action`
          : `${expiredTotal} ${expiredTotal === 1 ? "claim is" : "claims are"} past deadline`}
        {leadUrgent && expiredTotal > 0 && (
          <span className="font-medium text-clay-700/70">
            {" "}
            · {expiredTotal} past deadline
          </span>
        )}
      </p>

      {loading ? (
        <span className="h-2 w-36 animate-pulse rounded-full bg-clay-100" />
      ) : (
        <div className="mask-fade-r hidden min-w-0 items-center gap-1 md:flex">
          {claims.slice(0, 3).map((claim) => (
            <button
              key={claim.id}
              type="button"
              onClick={() => onClaimClick(claim.id)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-clay-200/70 bg-surface/80 px-2.5 py-1 text-[10.5px] transition-colors hover:border-clay-300 hover:bg-surface"
            >
              <span className="font-semibold text-ink">{claim.patientName}</span>
              <span className="tabular-nums text-clay-700">
                {formatDaysLabel(claim.primaryDeadline?.daysLeft ?? 0)}
              </span>
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => onViewAll(leadUrgent ? "RED" : "EXPIRED")}
        className="ml-auto inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-clay-800 transition-colors hover:text-clay-900"
      >
        Review
        <ArrowRight className="size-3" />
      </button>

      <button
        type="button"
        onClick={onDismiss}
        className="flex size-6 shrink-0 items-center justify-center rounded-full text-clay-700/60 transition-colors hover:bg-clay-100 hover:text-clay-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-clay-500/40"
        aria-label="Dismiss alerts"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}
