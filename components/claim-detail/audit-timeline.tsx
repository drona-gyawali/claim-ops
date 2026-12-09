"use client";

import {
  Archive,
  ArrowRightLeft,
  FilePlus2,
  RefreshCcw,
  Scale,
  Send,
  UserCog,
  Wrench,
} from "lucide-react";
import { formatDateTime, statusLabel } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { AuditEntry } from "@/lib/types";

const ACTION_META: Record<
  string,
  { label: string; icon: typeof FilePlus2; tone: string; bg: string }
> = {
  CLAIM_CREATED: {
    label: "Claim created",
    icon: FilePlus2,
    tone: "text-gold-700",
    bg: "bg-gold-50 ring-gold-200",
  },
  STATUS_CHANGED: {
    label: "Status changed",
    icon: ArrowRightLeft,
    tone: "text-gold-700",
    bg: "bg-gold-50 ring-gold-200",
  },
  INSURANCE_STATUS_CHECKED: {
    label: "ERA 835 checked",
    icon: RefreshCcw,
    tone: "text-gold-700",
    bg: "bg-gold-50 ring-gold-200",
  },
  APPEAL_SUBMITTED: {
    label: "Appeal submitted",
    icon: Send,
    tone: "text-gold-700",
    bg: "bg-gold-50 ring-gold-200",
  },
  CORRECTION_APPLIED: {
    label: "Correction applied",
    icon: Wrench,
    tone: "text-gold-700",
    bg: "bg-gold-50 ring-gold-200",
  },
  RECONCILIATION_UPDATED: {
    label: "Reconciliation updated",
    icon: Scale,
    tone: "text-gold-700",
    bg: "bg-gold-50 ring-gold-200",
  },
  DUPLICATE_VOIDED: {
    label: "Duplicate voided",
    icon: Archive,
    tone: "text-ink-muted",
    bg: "bg-canvas-deep/60 ring-line",
  },
  MANUAL_UPDATE: {
    label: "Manual update",
    icon: UserCog,
    tone: "text-ink-muted",
    bg: "bg-canvas-deep/60 ring-line",
  },
  CLAIM_UPDATED: {
    label: "Claim updated",
    icon: UserCog,
    tone: "text-ink-muted",
    bg: "bg-canvas-deep/60 ring-line",
  },
};

export function AuditTimeline({ entries }: { entries: AuditEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-[12px] text-ink-muted">
        No audit activity yet.
      </p>
    );
  }

  return (
    <div className="relative space-y-0 pl-1">
      <div className="absolute bottom-2 left-[13px] top-2 w-px bg-line" />
      {entries.map((entry, index) => {
        const meta = ACTION_META[entry.action] ?? {
          label: entry.action.replaceAll("_", " ").toLowerCase(),
          icon: ArrowRightLeft,
          tone: "text-ink-muted",
          bg: "bg-canvas-deep/60 ring-line",
        };
        const Icon = meta.icon;
        return (
          <div
            key={entry.id}
            className={cn(
              "relative flex gap-2.5 pb-3 last:pb-0",
              index === 0 && "animate-fade-in",
            )}
          >
            <span
              className={cn(
                "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full ring-1 ring-inset",
                meta.bg,
                meta.tone,
              )}
            >
              <Icon className="size-3" />
            </span>
            <div className="min-w-0 flex-1 rounded-lg border border-line bg-canvas-deep/40 px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-[13px] font-medium text-ink">
                  {meta.label}
                </p>
                {entry.fromStatus && entry.toStatus && (
                  <span className="inline-flex items-center gap-1 text-[12px] text-ink-muted">
                    <span className="rounded bg-surface px-1.5 py-px ring-1 ring-inset ring-line">
                      {statusLabel(entry.fromStatus)}
                    </span>
                    →
                    <span className="rounded bg-surface px-1.5 py-px ring-1 ring-inset ring-line">
                      {statusLabel(entry.toStatus)}
                    </span>
                  </span>
                )}
                <span className="ml-auto text-[12px] text-ink-muted">
                  {formatDateTime(entry.createdAt)}
                </span>
              </div>
              {entry.note && (
                <p className="mt-1 text-[13px] leading-5 text-ink-muted">
                  {entry.note}
                </p>
              )}
              <p className="mt-0.5 text-[12px] text-ink-muted">
                by {entry.actor}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
