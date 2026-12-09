"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCopy,
  Clock3,
  FileText,
  Loader2,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { StatusBadge } from "@/components/claims/status-badge";
import { useEraCheck } from "@/hooks/use-claim-actions";
import {
  formatCurrency,
  formatDate,
  formatDateNumeric,
  shortId,
  statusLabel,
} from "@/lib/formatters";
import {
  generateEraReference,
  generatePaymentTrace,
} from "@/lib/era-reference";
import type { Claim, EraCheckResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

const MIN_CONNECTION_MS = 1700;

type EraCheckPhase = "connecting" | "result" | "error" | "unavailable";

const STEPS = [
  { label: "Connecting to payer", threshold: 0 },
  { label: "Fetching ERA 835 response", threshold: 26 },
  { label: "Processing adjudication data", threshold: 56 },
  { label: "Updating claim record", threshold: 82 },
];

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stepIndexFor(progress: number) {
  let index = 0;
  STEPS.forEach((step, position) => {
    if (progress >= step.threshold) index = position;
  });
  return index;
}

export function EraCheckFlow({
  claim,
  onOpenClaim,
  compact,
}: {
  claim: Claim;
  onOpenClaim?: () => void;
  compact?: boolean;
}) {
  const mutation = useEraCheck();
  const mutationRef = useRef(mutation);
  mutationRef.current = mutation;
  const promiseRef = useRef<Promise<EraCheckResponse> | null>(null);

  // A status check is only valid while the payer still has the claim open.
  // The server enforces this too; this keeps the UI from firing a check it
  // already knows will be rejected (for example, after a denial was recorded).
  const checkable =
    claim.status === "PENDING" || claim.status === "RESUBMITTED";
  const checkableRef = useRef(checkable);
  checkableRef.current = checkable;

  const [retryToken, setRetryToken] = useState(0);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<EraCheckPhase>(
    checkable ? "connecting" : "unavailable",
  );
  const [result, setResult] = useState<EraCheckResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [eraRef, setEraRef] = useState("");
  const [trace, setTrace] = useState("");

  useEffect(() => {
    let cancelled = false;
    setProgress(0);
    setResult(null);
    setError(null);

    if (!checkableRef.current) {
      setPhase("unavailable");
      return;
    }

    setPhase("connecting");

    const startedAt = Date.now();
    const tick = window.setInterval(() => {
      if (cancelled) return;
      const elapsed = Date.now() - startedAt;
      const next = Math.min(92, Math.round((elapsed / MIN_CONNECTION_MS) * 90));
      setProgress((current) => Math.max(current, next));
    }, 60);

    if (!promiseRef.current) {
      promiseRef.current = mutationRef.current.mutateAsync(claim.id);
    }

    promiseRef.current
      .then(async (response) => {
        const elapsed = Date.now() - startedAt;
        if (elapsed < MIN_CONNECTION_MS) {
          await delay(MIN_CONNECTION_MS - elapsed);
        }
        if (cancelled) return;
        setProgress(100);
        await delay(330);
        if (cancelled) return;
        window.clearInterval(tick);
        setEraRef(generateEraReference(claim.insurer));
        setTrace(generatePaymentTrace(claim.insurer));
        setResult(response);
        setPhase("result");
      })
      .catch(async (caught: unknown) => {
        if (cancelled) return;
        window.clearInterval(tick);
        setProgress(100);
        await delay(220);
        if (cancelled) return;
        setError(
          caught instanceof Error ? caught.message : "The payer did not respond.",
        );
        setPhase("error");
      });

    return () => {
      cancelled = true;
      window.clearInterval(tick);
    };
    // A retry is the only thing that should restart the flow.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryToken]);

  const retry = () => {
    promiseRef.current = null;
    setRetryToken((token) => token + 1);
  };

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Clipboard is unavailable");
    }
  };

  const mock = result?.mockResult;
  const respondedClaim = result?.claim;

  const paidPercent = useMemo(() => {
    if (!mock?.amountPaid) return 0;
    const billed = Number.parseFloat(claim.amountBilled) || 0;
    const paid = Number.parseFloat(mock.amountPaid) || 0;
    return billed > 0 ? Math.round((paid / billed) * 100) : 0;
  }, [claim.amountBilled, mock?.amountPaid]);

  return (
    <div className={cn("flex flex-col", compact ? "gap-3" : "gap-4")}>
      {!compact && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-canvas-deep/40 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface text-gold-700 ring-1 ring-inset ring-line">
              <Activity className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium text-ink">
                {claim.patientName}
              </p>
              <p className="truncate text-[12px] text-ink-muted">
                {claim.insurerLabel} · {formatCurrency(claim.amountBilled)} billed
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <StatusBadge
              status={claim.status}
              dot={false}
              className="hidden sm:inline-flex"
            />
            <span className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-[12px] font-medium text-ink-muted">
              #{shortId(claim.id)}
            </span>
          </div>
        </div>
      )}

      {phase === "connecting" && (
        <div className="overflow-hidden rounded-xl border border-line bg-gold-50/35">
          <div className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="relative flex size-8 items-center justify-center rounded-full bg-gold-100 text-gold-700">
                  <span className="absolute inset-0 animate-ring-pulse rounded-full bg-gold-600/30" />
                  <RefreshCcw className="relative size-3.5 animate-spin [animation-duration:1.6s]" />
                </span>
                <div>
                  <p className="text-[12px] font-medium text-gold-900">
                    Contacting {claim.insurerLabel}
                  </p>
                  <p className="text-[12px] text-gold-700/80">
                    Simulated ERA 835 transaction
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-gold-200 bg-surface px-2 py-0.5 text-[12px] font-medium tabular-nums text-gold-700">
                {Math.min(99, progress)}%
              </span>
            </div>

            <Progress
              value={Math.min(99, progress)}
              className="mt-3 h-1.5 bg-gold-100"
              barClassName="bg-gold-600"
            />

            <div className="mt-4 space-y-1.5">
              {STEPS.map((step, index) => {
                const currentStep = stepIndexFor(progress);
                const complete = index < currentStep || progress >= 98;
                const active = index === currentStep && !complete;
                return (
                  <div
                    key={step.label}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] transition-colors",
                      active && "bg-surface/80 text-ink",
                      complete && "text-ink-muted",
                      !active && !complete && "text-ink-muted",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-full border",
                        complete &&
                          "border-sage-200 bg-sage-50 text-sage-700",
                        active && "border-gold-200 bg-gold-50 text-gold-700",
                        !active &&
                          !complete &&
                          "border-line bg-surface text-ink-muted",
                      )}
                    >
                      {complete ? (
                        <Check className="size-2.5" />
                      ) : active ? (
                        <Loader2 className="size-2.5 animate-spin" />
                      ) : (
                        <span className="size-1 rounded-full bg-current" />
                      )}
                    </span>
                    {step.label}
                    {active && (
                      <span className="ml-auto flex items-center gap-0.5">
                        <span className="size-0.5 animate-soft-pulse rounded-full bg-gold-600 [animation-delay:0ms]" />
                        <span className="size-0.5 animate-soft-pulse rounded-full bg-gold-600 [animation-delay:120ms]" />
                        <span className="size-0.5 animate-soft-pulse rounded-full bg-gold-600 [animation-delay:240ms]" />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="border-t border-gold-100 bg-surface/60 px-4 py-2 text-[12px] text-ink-muted">
            Secure simulated connection · no live payer is contacted
          </div>
        </div>
      )}

      {phase === "unavailable" && (
        <div className="rounded-xl border border-line bg-canvas-deep/40 p-4">
          <div className="flex items-start gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface text-ink-muted ring-1 ring-inset ring-line">
              <ShieldCheck className="size-4" />
            </span>
            <div>
              <p className="text-[13px] font-medium text-ink">
                Status check not available
              </p>
              <p className="mt-0.5 text-[12px] leading-5 text-ink-muted">
                This claim is {statusLabel(claim.status).toLowerCase()}. Payer
                status checks are only available while a claim is pending or
                resubmitted.
              </p>
            </div>
          </div>
        </div>
      )}

      {phase === "error" && (
        <div className="rounded-xl border border-clay-200 bg-clay-50/80 p-4">
          <div className="flex items-start gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-clay-100 text-clay-700">
              <AlertCircle className="size-4" />
            </span>
            <div>
              <p className="text-[13px] font-medium text-clay-800">
                The status check did not complete
              </p>
              <p className="mt-0.5 text-[12px] leading-5 text-clay-700/80">
                {error ?? "The payer connection timed out."}
              </p>
            </div>
          </div>
          {checkable && (
            <div className="mt-3 flex justify-end gap-2">
              <Button variant="secondary" size="sm" className="shadow-none hover:shadow-none" onClick={retry}>
                <RefreshCcw />
                Try again
              </Button>
            </div>
          )}
        </div>
      )}

      {phase === "result" && mock && (
        <>
          {mock.status === "PAID" && (
            <div className="animate-pop-in overflow-hidden rounded-xl border border-sage-200/80 bg-sage-50/35">
              <div className="flex flex-col items-center px-5 pb-4 pt-6 text-center">
                <div className="relative flex size-14 items-center justify-center">
                  <span className="absolute inset-0 animate-ring-pulse rounded-full bg-sage-400/30" />
                  <span className="relative flex size-12 items-center justify-center rounded-full bg-sage-600 text-white">
                    <CheckCircle2 className="size-6" />
                  </span>
                </div>
                <p className="mt-3 text-[12px] font-medium text-sage-700">
                  Payment received
                </p>
                <p className="mt-1 text-[32px] font-medium tracking-[-0.03em] text-sage-700 tabular-nums">
                  {formatCurrency(mock.amountPaid ?? "0")}
                </p>
                <p className="mt-0.5 text-[12px] text-sage-800/70">
                  {paidPercent}% of the {formatCurrency(claim.amountBilled)} billed
                </p>
              </div>
              <div className="border-t border-sage-100 bg-surface/70 px-4 py-3">
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12px]">
                  <Meta label="Payer" value={claim.insurerLabel} />
                  <Meta label="Payment date" value={formatDate(mock.paidDate)} />
                  <Meta
                    label="ERA 835 reference"
                    value={eraRef}
                    mono
                    onCopy={() => copy(eraRef, "ERA reference")}
                  />
                  <Meta
                    label="Payment trace"
                    value={trace}
                    mono
                    onCopy={() => copy(trace, "Payment trace")}
                  />
                </div>
              </div>
            </div>
          )}

          {mock.status === "DENIED" && (
            <div className="animate-fade-in overflow-hidden rounded-xl border border-clay-200/80 bg-clay-50/35">
              <div className="flex items-start gap-3 px-4 pb-3 pt-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-clay-100 text-clay-700">
                  <XCircle className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium text-clay-700">
                    Claim denied
                  </p>
                  <p className="mt-1 text-[13px] font-medium leading-5 text-clay-800">
                    {mock.denialReason ?? "Payer denial"}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded border border-clay-200 bg-surface px-1.5 py-0.5 font-mono text-[12px] font-medium text-clay-700">
                      {mock.denialCode ?? "CO-?"}
                    </span>
                    <span className="text-[12px] text-clay-800">
                      {formatDate(respondedClaim?.denialDate)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="border-t border-clay-100 bg-surface/70 px-4 py-3">
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12px]">
                  <Meta label="Payer" value={claim.insurerLabel} />
                  <Meta
                    label="Appeal deadline"
                    value={formatDate(respondedClaim?.appealDeadline ?? claim.appealDeadline)}
                    valueClassName="text-clay-700 font-medium"
                  />
                  <Meta
                    label="ERA 835 reference"
                    value={eraRef}
                    mono
                    onCopy={() => copy(eraRef, "ERA reference")}
                  />
                  <Meta label="Adjudication" value="Full denial" />
                </div>
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-gold-100 bg-gold-50/70 px-2.5 py-2">
                  <Sparkles className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
                  <p className="text-[12px] leading-4 text-gold-900">
                    AI is analyzing this denial and preparing recovery steps
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        className="ml-0.5 inline-block animate-soft-pulse text-gold-700"
                        style={{ animationDelay: `${dot * 120}ms` }}
                      >
                        .
                      </span>
                    ))}
                  </p>
                </div>
              </div>
            </div>
          )}

          {mock.status === "PENDING" && (
            <div className="overflow-hidden rounded-xl border border-gold-200/80 bg-gold-50/35">
              <div className="flex items-start gap-3 px-4 pb-3 pt-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold-100 text-gold-700">
                  <Clock3 className="size-5" />
                </span>
                <div>
                  <p className="text-[12px] font-medium text-gold-700">
                    Still processing
                  </p>
                  <p className="mt-1 text-[13px] font-medium leading-5 text-gold-800">
                    {claim.insurerLabel} is still reviewing this claim.
                  </p>
                  <p className="mt-0.5 text-[12px] text-gold-800">
                    Check again in 2–3 days. The claim remains pending.
                  </p>
                </div>
              </div>
              <div className="border-t border-gold-100 bg-surface/70 px-4 py-3">
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12px]">
                  <Meta label="ERA status" value="PENDING ADJUDICATION" mono />
                  <Meta
                    label="ERA 835 reference"
                    value={eraRef}
                    mono
                    onCopy={() => copy(eraRef, "ERA reference")}
                  />
                  <Meta label="Claim status" value="Unchanged" />
                  <Meta label="Checked" value={formatDate(new Date())} />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between rounded-lg border border-line bg-canvas-deep/40 px-3 py-2">
            <div className="flex items-center gap-2 text-[12px] text-ink-muted">
              <ShieldCheck className="size-3.5 text-sage-700" />
              Simulated ERA 835 response · no live payer was contacted
            </div>
            <span className="font-mono text-[12px] font-medium text-ink-muted">
              835
            </span>
          </div>

          {(onOpenClaim || mock.status === "PENDING") && (
            <div className="flex items-center justify-end gap-2">
              {mock.status === "PENDING" && (
                <Button variant="secondary" size="sm" className="shadow-none hover:shadow-none" onClick={retry}>
                  <RefreshCcw />
                  Check again
                </Button>
              )}
              {onOpenClaim && (
                <Button
                  size="sm"
                  className="shadow-none hover:shadow-none"
                  onClick={onOpenClaim}
                >
                  {mock.status === "DENIED" ? (
                    <>
                      <Sparkles />
                      Review denial
                    </>
                  ) : mock.status === "PAID" ? (
                    <>
                      <FileText />
                      View claim file
                    </>
                  ) : (
                    <>
                      Open claim
                      <ChevronRight />
                    </>
                  )}
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Meta({
  label,
  value,
  mono,
  onCopy,
  valueClassName,
}: {
  label: string;
  value: string;
  mono?: boolean;
  onCopy?: () => void;
  valueClassName?: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[12px] font-medium text-ink-muted">
        {label}
      </p>
      <div className="flex items-center gap-1">
        <p
          className={cn(
            "truncate text-[12px] font-medium text-ink",
            mono && "font-mono text-[12px]",
            valueClassName,
          )}
          title={value}
        >
          {value}
        </p>
        {onCopy && (
          <button
            type="button"
            onClick={onCopy}
            className="text-ink-muted transition-colors hover:text-ink"
            aria-label={`Copy ${label}`}
          >
            <ClipboardCopy className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
