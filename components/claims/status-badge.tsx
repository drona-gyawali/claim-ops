import { cn } from "@/lib/utils";
import { statusLabel } from "@/lib/formatters";
import type { ClaimStatus } from "@/lib/types";

const STATUS_STYLES: Record<
  ClaimStatus,
  { badge: string; dot: string }
> = {
  PENDING: {
    badge: "border-gold-200/70 bg-gold-50 text-gold-700",
    dot: "bg-gold-600",
  },
  PAID: {
    badge: "border-sage-200/70 bg-sage-50 text-sage-700",
    dot: "bg-sage-600",
  },
  DENIED: {
    badge: "border-clay-200/70 bg-clay-50 text-clay-700",
    dot: "bg-clay-500",
  },
  CORRECTED: {
    badge: "border-gold-200/70 bg-gold-50 text-gold-700",
    dot: "bg-gold-600",
  },
  APPEAL_IN_PROGRESS: {
    badge: "border-gold-200/70 bg-gold-50 text-gold-700",
    dot: "bg-gold-600",
  },
  APPEAL_DENIED: {
    badge: "border-line bg-canvas-deep/60 text-ink-muted",
    dot: "bg-ink-muted/50",
  },
  RESUBMITTED: {
    badge: "border-sage-200/70 bg-sage-50 text-sage-700",
    dot: "bg-sage-600",
  },
  VOID: {
    badge: "border-line bg-canvas-deep/60 text-ink-muted",
    dot: "bg-ink-muted/50",
  },
};

export function StatusBadge({
  status,
  className,
  dot = true,
}: {
  status: ClaimStatus;
  className?: string;
  dot?: boolean;
}) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[12px] font-medium leading-5",
        style.badge,
        className,
      )}
    >
      {dot && <span className={cn("size-1.5 rounded-full", style.dot)} />}
      {statusLabel(status)}
    </span>
  );
}
