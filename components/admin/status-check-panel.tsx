"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  FileSearch,
  Info,
  ListChecks,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/claims/status-badge";
import { ClaimQueue, sortQueueClaims } from "@/components/admin/claim-queue";
import { EraCheckInline } from "@/components/era/era-check-inline";
import { useClaimOptions } from "@/hooks/use-claims";
import { useClaim } from "@/hooks/use-claim";
import { formatCurrency, formatDate, shortId } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export function StatusCheckPanel() {
  const router = useRouter();
  const options = useClaimOptions();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [started, setStarted] = useState(false);

  const detail = useClaim(selectedId);

  const checkable = useMemo(
    () =>
      sortQueueClaims(
        (options.data?.claims ?? []).filter(
          (claim) =>
            claim.status === "PENDING" || claim.status === "RESUBMITTED",
        ),
      ),
    [options.data],
  );

  const claim = useMemo(
    () =>
      detail.data ??
      options.data?.claims.find((option) => option.id === selectedId) ??
      null,
    [detail.data, options.data, selectedId],
  );

  const queueClaims = useMemo(() => {
    const list = [...checkable];
    if (claim && !list.some((item) => item.id === claim.id)) {
      list.unshift(claim);
    }
    return list;
  }, [checkable, claim]);

  // Show the top of the queue immediately instead of waiting for a selection.
  useEffect(() => {
    if (!selectedId && checkable.length > 0) {
      setSelectedId(checkable[0].id);
    }
  }, [checkable, selectedId]);

  useEffect(() => {
    setStarted(false);
  }, [selectedId]);

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_310px]">
      <div className="space-y-3">
        <ClaimQueue
          claims={queueClaims}
          selectedId={selectedId}
          onSelect={setSelectedId}
          loading={options.isLoading}
          emptyMessage="No Pending or Resubmitted claims to check."
        />

        <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas-deep/35 px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-gold-50 text-gold-700 ring-1 ring-inset ring-gold-200">
                <Activity className="size-4" />
              </span>
              <div>
                <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">
                  Payer status check
                </h2>
                <p className="text-[11px] text-ink-muted">
                  Run a simulated ERA 835 response for the selected claim.
                </p>
              </div>
            </div>
            <Badge variant="sage" className="gap-1">
              <Sparkles className="size-2.5" />
              ERA 835 simulator
            </Badge>
          </div>

        {!claim ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl border border-line bg-canvas-deep/40">
              <FileSearch className="size-5 text-ink-muted/70" />
            </div>
            <p className="mt-3 text-[13px] font-semibold text-ink">
              Pick a claim to run a check
            </p>
            <p className="mt-1 max-w-sm text-[11px] leading-5 text-ink-muted">
              The mock payer returns Paid, Denied, or still Processing. The
              claim, deadlines, and audit log update automatically.
            </p>
          </div>
        ) : (
          <div className="p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-canvas-deep/40 px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex size-7 items-center justify-center rounded-md bg-surface text-ink-muted ring-1 ring-inset ring-line">
                  <Activity className="size-3.5" />
                </span>
                <p className="truncate text-[11.5px] font-medium text-ink">
                  {claim.patientName}
                  <span className="ml-1.5 font-mono text-[10px] text-ink-muted/70">
                    {shortId(claim.id)}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] tabular-nums text-ink-muted">
                  {formatCurrency(claim.amountBilled)}
                </span>
                <StatusBadge status={claim.status} />
              </div>
            </div>

            <EraCheckInline
              claim={claim}
              started={started}
              onStart={() => setStarted(true)}
              onOpenClaim={() => router.push(`/dashboard?claim=${claim.id}`)}
            />

            <div className="mt-3 flex justify-end">
              <Button
                asChild
                variant="ghost"
                size="xs"
                className="text-ink-muted"
              >
                <a href={`/dashboard?claim=${claim.id}`}>
                  Open full claim file
                  <ArrowUpRight />
                </a>
              </Button>
            </div>
          </div>
        )}
        </div>
      </div>

      <aside className="space-y-3">
        <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
          <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.11em] text-ink-muted/70">
            <ListChecks className="size-3 text-gold-700" />
            Possible outcomes
          </p>
          <div className="mt-2.5 space-y-2">
            <Outcome
              icon={<CheckCircle2 className="size-3.5" />}
              tone="text-sage-700"
              bg="bg-sage-50 ring-sage-200"
              title="Paid"
              copy="Payment posted, amount and paid date recorded."
            />
            <Outcome
              icon={<XCircle className="size-3.5" />}
              tone="text-clay-700"
              bg="bg-clay-50 ring-clay-200"
              title="Denied"
              copy="Denial code stored and the appeal window recomputed."
            />
            <Outcome
              icon={<Clock3 className="size-3.5" />}
              tone="text-gold-700"
              bg="bg-gold-50 ring-gold-200"
              title="Processing"
              copy="No status change; the claim stays in the queue."
            />
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
          <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.11em] text-ink-muted/70">
            <ShieldCheck className="size-3 text-sage-700" />
            Simulation rules
          </p>
          <ul className="mt-2.5 space-y-2 text-[10.5px] leading-4 text-ink-muted">
            <li className="flex gap-1.5">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-line" />
              Only Pending and Resubmitted claims are accepted.
            </li>
            <li className="flex gap-1.5">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-line" />
              Decisions persist to the claim and its deadline snapshot.
            </li>
            <li className="flex gap-1.5">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-line" />
              Every check writes an INSURANCE_STATUS_CHECKED audit entry.
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-dashed border-line bg-canvas-deep/40 p-3.5">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold text-ink-muted">
            <Info className="size-3.5 text-ink-muted/70" />
            No live connection
          </p>
          <p className="mt-1 text-[10px] leading-4 text-ink-muted">
            This is a deterministic mock engine. No clearinghouse, payer portal,
            or external ERA feed is contacted.
          </p>
        </div>
      </aside>
    </div>
  );
}

function Outcome({
  icon,
  tone,
  bg,
  title,
  copy,
  className,
}: {
  icon: React.ReactNode;
  tone: string;
  bg: string;
  title: string;
  copy: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start gap-2", className)}>
      <span
        className={cn(
          "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ring-1 ring-inset",
          bg,
          tone,
        )}
      >
        {icon}
      </span>
      <div>
        <p className="text-[11px] font-semibold text-ink">{title}</p>
        <p className="text-[9.5px] leading-4 text-ink-muted">{copy}</p>
      </div>
    </div>
  );
}
