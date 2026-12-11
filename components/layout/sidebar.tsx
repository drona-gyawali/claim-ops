"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  ClipboardList,
  LifeBuoy,
  Settings2,
} from "lucide-react";
import { BrandWordmark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

interface SidebarProps {
  attention?: { urgent: number; expired: number };
  onHelp: () => void;
}

export function Sidebar({ attention, onHelp }: SidebarProps) {
  const pathname = usePathname();
  const urgent = attention?.urgent ?? 0;
  const expired = attention?.expired ?? 0;
  const totalAttention = urgent + expired;

  return (
    <aside className="sticky top-0 flex h-dvh w-[236px] shrink-0 self-start flex-col border-r border-line/80 bg-surface/80">
      <div className="flex h-[76px] items-center px-5">
        <Link
          href="/"
          className="group rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
        >
          <BrandWordmark />
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4 scrollbar-thin">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted/70">
          Workspace
        </p>
        <nav className="space-y-1">
          <NavItem
            href="/dashboard"
            icon={ClipboardList}
            label="Claims"
            active={pathname === "/dashboard"}
            badge={totalAttention > 0 ? totalAttention : undefined}
          />
          <NavItem
            href="/admin"
            icon={Settings2}
            label="Admin"
            active={pathname.startsWith("/admin")}
          />
          <button
            type="button"
            onClick={onHelp}
            className="group flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-ink-muted transition-colors hover:bg-canvas-deep/45 hover:text-ink"
          >
            <LifeBuoy className="size-[16px] text-ink-muted/70 transition-colors group-hover:text-ink" />
            <span>Help</span>
          </button>
        </nav>

        <div className="mt-7">
          <Link
            href="/dashboard?urgency=RED"
            className="group block rounded-2xl border border-line bg-canvas/70 p-4 transition-all hover:border-gold-300 hover:bg-gold-50/40 hover:shadow-card"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Attention
              </span>
              <ArrowUpRight className="size-3.5 text-ink-muted/50 transition-colors group-hover:text-gold-700" />
            </div>

            <p className="mt-3 font-display text-[30px] font-semibold leading-none tracking-[-0.04em] text-ink">
              {totalAttention}
            </p>
            <p className="mt-1 text-[11px] text-ink-muted">
              {totalAttention === 1 ? "claim to review" : "claims to review"}
            </p>

            <div className="mt-4 space-y-1.5 border-t border-dashed border-line pt-3 text-[10.5px]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <span className="size-1.5 rounded-full bg-clay-500" />
                  Urgent
                </span>
                <span className="font-semibold tabular-nums text-ink">{urgent}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <span className="size-1.5 rounded-full bg-gold-500" />
                  Past deadline
                </span>
                <span className="font-semibold tabular-nums text-ink">
                  {expired}
                </span>
              </div>
            </div>

            <span className="mt-3 inline-flex items-center gap-1 text-[10.5px] font-semibold text-gold-800">
              Open queue
              <ArrowUpRight className="size-3" />
            </span>
          </Link>
        </div>
      </div>

      <div className="border-t border-line/70 px-5 py-4">
        <div className="flex items-center gap-2 text-[10.5px] font-medium text-ink-muted">
          <span className="size-1.5 rounded-full bg-sage-500" />
          Payer rules current
        </div>
        <div className="mt-2 flex items-center justify-between text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-muted/50">
          <span>Demo data</span>
          <span>v1.0</span>
        </div>
      </div>
    </aside>
  );
}

function NavItem({
  href,
  icon: Icon,
  label,
  active,
  badge,
}: {
  href: string;
  icon: typeof ClipboardList;
  label: string;
  active: boolean;
  badge?: number;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-colors",
        active
          ? "bg-ink text-surface shadow-sm shadow-ink/10"
          : "text-ink-muted hover:bg-canvas-deep/45 hover:text-ink",
      )}
    >
      <Icon
        className={cn(
          "size-[16px] transition-colors",
          active ? "text-gold-300" : "text-ink-muted/70 group-hover:text-ink",
        )}
      />
      <span>{label}</span>
      {badge !== undefined && (
        <span
          className={cn(
            "ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[9.5px] font-bold tabular-nums ring-1 ring-inset",
            active
              ? "bg-surface/15 text-gold-200 ring-surface/20"
              : "bg-clay-50 text-clay-700 ring-clay-200/70",
          )}
        >
          {badge}
        </span>
      )}
    </Link>
  );
}
