"use client";

import {
  Activity,
  AlertTriangle,
  ClipboardList,
  FilePlus2,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreateClaimForm } from "@/components/admin/create-claim-form";
import { ManualUpdateForm } from "@/components/admin/manual-update-form";
import { StatusCheckPanel } from "@/components/admin/status-check-panel";
import { useDashboard } from "@/hooks/use-dashboard";
import { formatCurrencyWhole } from "@/lib/formatters";

export function AdminScreen() {
  const dashboard = useDashboard();
  const summary = dashboard.data;
  const attention = summary ? summary.urgentToday + summary.expired : null;

  return (
    <div className="mx-auto w-full max-w-[1400px] px-6 py-6 lg:px-8">
      <section className="overflow-hidden rounded-2xl border border-line/80 bg-surface shadow-card">
        <div className="flex flex-col gap-5 px-6 py-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-xl">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-gold-50 text-gold-700 ring-1 ring-inset ring-gold-200">
                <ShieldCheck className="size-4" strokeWidth={1.9} />
              </span>
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-muted/70">
                  Operations
                </p>
                <h2 className="font-display text-[24px] font-semibold leading-tight tracking-[-0.025em] text-ink">
                  Control center
                </h2>
              </div>
            </div>
            <p className="mt-3 max-w-md text-[12px] leading-5 text-ink-muted">
              Work the claim queue, add claims, and run status checks against the
              local demo dataset.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] font-medium text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-sage-500" />
                Local demo
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-gold-500" />
                Every write audited
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-ink-muted/30" />
                No live payer connection
              </span>
            </div>
          </div>

          <div className="grid w-full max-w-lg grid-cols-2 gap-2 sm:grid-cols-4 lg:max-w-xl">
            <HeroMetric
              icon={<FilePlus2 className="size-3" />}
              label="Claims"
              value={summary ? String(summary.totalClaims) : "—"}
            />
            <HeroMetric
              icon={<AlertTriangle className="size-3" />}
              label="Need action"
              value={attention === null ? "—" : String(attention)}
              tone={attention ? "text-clay-700" : undefined}
            />
            <HeroMetric
              icon={<Wallet className="size-3" />}
              label="At risk"
              value={summary ? formatCurrencyWhole(summary.atRisk) : "—"}
              tone={summary?.atRisk ? "text-clay-700" : undefined}
            />
            <HeroMetric
              icon={<TrendingUp className="size-3" />}
              label="Collected"
              value={summary ? formatCurrencyWhole(summary.totalPaid) : "—"}
              tone="text-sage-700"
            />
          </div>
        </div>
      </section>

      <Tabs defaultValue="queue" className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList className="h-10 rounded-xl border border-line bg-surface p-1 shadow-card">
            <TabsTrigger value="queue" className="h-8 gap-1.5 px-4">
              <ClipboardList className="size-3.5" />
              Queue
            </TabsTrigger>
            <TabsTrigger value="create" className="h-8 gap-1.5 px-4">
              <FilePlus2 className="size-3.5" />
              New claim
            </TabsTrigger>
            <TabsTrigger value="check" className="h-8 gap-1.5 px-4">
              <Activity className="size-3.5" />
              Status check
            </TabsTrigger>
          </TabsList>
          <p className="flex items-center gap-1.5 text-[10px] text-ink-muted/70">
            <ShieldCheck className="size-3 text-sage-600" />
            Admin actions are recorded in the audit log
          </p>
        </div>

        <TabsContent value="queue" className="mt-3">
          <ManualUpdateForm />
        </TabsContent>
        <TabsContent value="create" className="mt-3">
          <CreateClaimForm />
        </TabsContent>
        <TabsContent value="check" className="mt-3">
          <StatusCheckPanel />
        </TabsContent>
      </Tabs>

      <p className="mt-4 pb-2 text-center text-[10px] text-ink-muted/60">
        Athon Billing · Demo data stored locally. No payer or clearinghouse is
        contacted.
      </p>
    </div>
  );
}

function HeroMetric({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="rounded-xl border border-line/80 bg-canvas/45 px-3 py-3">
      <span className="flex items-center gap-1.5 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-ink-muted/70">
        {icon}
        {label}
      </span>
      <p
        className={`mt-1.5 truncate font-display text-[19px] font-semibold tabular-nums tracking-[-0.03em] ${tone ?? "text-ink"}`}
        title={value}
      >
        {value}
      </p>
    </div>
  );
}
