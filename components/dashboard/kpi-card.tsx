"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Accent = "gold" | "clay" | "sage";

const ACCENTS: Record<Accent, { icon: string; bg: string }> = {
  gold: { icon: "text-gold-700", bg: "bg-gold-50" },
  clay: { icon: "text-clay-700", bg: "bg-clay-50" },
  sage: { icon: "text-sage-700", bg: "bg-sage-50" },
};

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accentColor: Accent;
  onClick?: () => void;
  active?: boolean;
  hint?: string;
  pulse?: boolean;
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accentColor,
  onClick,
  active,
  hint,
  pulse,
}: KpiCardProps) {
  const accent = ACCENTS[accentColor];
  const Component = onClick ? "button" : "div";

  return (
    <Component
      type={onClick ? "button" : undefined}
      onClick={onClick}
      title={hint}
      className={cn(
        "group relative flex w-full flex-col rounded-2xl border bg-surface p-4 text-left shadow-card transition-all duration-200 sm:p-5",
        active
          ? "border-gold-400 ring-2 ring-gold-500/10"
          : "border-line/80",
        onClick &&
          "cursor-pointer hover:-translate-y-0.5 hover:border-gold-300 hover:shadow-card-hover",
      )}
    >
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full",
            accent.bg,
            accent.icon,
          )}
        >
          <Icon className="size-3.5" strokeWidth={1.9} />
        </span>
        <p className="truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
          {title}
        </p>
        {pulse && (
          <span className="relative ml-auto flex size-1.5 shrink-0">
            <span className="absolute inset-0 animate-ring-pulse rounded-full bg-clay-400" />
            <span className="relative inline-flex size-1.5 rounded-full bg-clay-500" />
          </span>
        )}
      </div>

      <p className="mt-4 truncate text-[28px] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums">
        {value}
      </p>
      {subtitle && (
        <p className="mt-1.5 truncate text-[10.5px] font-medium text-ink-muted">
          {subtitle}
        </p>
      )}
    </Component>
  );
}
