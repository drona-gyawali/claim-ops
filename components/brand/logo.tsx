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

/**
 * Typographic brand lockup shared by the public site and the dashboard.
 * The product uses the wordmark on its own — no icon or badge.
 */
export function BrandWordmark({
  className,
  tone = "ink",
}: {
  className?: string;
  tone?: "ink" | "light";
}) {
  return (
    <span className={cn("inline-flex items-baseline gap-2.5", className)}>
      <span
        className={cn(
          "font-display text-[27px] font-semibold leading-none tracking-[-0.045em]",
          tone === "light" ? "text-canvas" : "text-ink",
        )}
      >
        Athon
        <span className="text-gold-500 transition-colors group-hover:text-gold-400">
          .
        </span>
      </span>
      <span
        className={cn(
          "pb-[2px] text-[9px] font-bold uppercase tracking-[0.26em]",
          tone === "light" ? "text-canvas/45" : "text-ink-muted/65",
        )}
      >
        Billing
      </span>
    </span>
  );
}
