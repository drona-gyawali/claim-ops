import { cn } from "@/lib/utils";
import { formatDaysLabel, isTerminalStatus } from "@/lib/formatters";
import type { Claim, Deadline } from "@/lib/types";

const KIND_LABELS: Record<Deadline["kind"], string> = {
  FILING: "Filing",
  CORRECTION: "Correction",
  APPEAL: "Appeal",
};

export function UrgencyBadge({
  claim,
  showKind = false,
  className,
}: {
  claim: Claim;
  showKind?: boolean;
  className?: string;
}) {
  if (isTerminalStatus(claim.status)) {
    return <span className="text-[11px] text-ink-muted/40">—</span>;
  }

  const deadline = claim.primaryDeadline;
  if (!deadline) {
    return <span className="text-[11px] text-ink-muted/40">—</span>;
  }

  const expired = deadline.daysLeft < 0;
  const red = deadline.daysLeft <= 10;
  const amber = deadline.daysLeft > 10 && deadline.daysLeft <= 20;

  return (
    <div className={cn("flex flex-col items-start gap-1", className)}>
      <span
        className={cn(
          "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-4",
          expired && "border-transparent bg-clay-700 text-surface",
          !expired && red && "border-clay-200 bg-clay-50 text-clay-700",
          !expired && amber && "border-gold-200 bg-gold-50 text-gold-800",
          !expired &&
            !red &&
            !amber &&
            "border-line bg-transparent text-ink-muted",
        )}
        title={`${KIND_LABELS[deadline.kind]} deadline · ${deadline.date}`}
      >
        {!expired && (
          <span
            className={cn(
              "size-1.5 rounded-full",
              red ? "bg-clay-500" : amber ? "bg-gold-500" : "bg-sage-500",
            )}
          />
        )}
        {expired ? "Expired" : formatDaysLabel(deadline.daysLeft)}
      </span>
      {showKind && (
        <span className="pl-0.5 text-[9px] font-medium uppercase tracking-[0.06em] text-ink-muted/60">
          {KIND_LABELS[deadline.kind]}
        </span>
      )}
    </div>
  );
}
