import { cn } from "@/lib/utils";

interface LogoMarkProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function LogoMark({ className, size = "md" }: LogoMarkProps) {
  const dimensions =
    size === "sm"
      ? "size-7 rounded-[9px]"
      : size === "lg"
        ? "size-11 rounded-[14px]"
        : "size-9 rounded-[11px]";
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden bg-ink text-gold-300 shadow-[0_6px_18px_-8px_rgba(28,25,23,0.7)]",
        dimensions,
        className,
      )}
      aria-hidden
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(220,186,118,0.28),transparent_60%)]" />
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={cn(
          "relative",
          size === "lg" ? "size-6" : size === "sm" ? "size-4" : "size-5",
        )}
      >
        <path
          d="M3.5 12h4l2.1-5.3a.9.9 0 0 1 1.68.02L15 17.4a.9.9 0 0 0 1.68.02L18.5 12h2"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function BrandLockup({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark size={compact ? "sm" : "md"} />
      <div className="min-w-0">
        <div className="flex items-baseline gap-1.5 font-display">
          <span className="text-[19px] font-semibold leading-none tracking-[-0.02em] text-ink">
            Athon
          </span>
          <span className="text-[16px] font-medium leading-none tracking-[-0.01em] text-ink-muted">
            Billing
          </span>
        </div>
        {!compact && (
          <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-ink-muted/70">
            Revenue workspace
          </p>
        )}
      </div>
    </div>
  );
}
