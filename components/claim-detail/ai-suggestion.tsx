"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Info,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAiSuggestion } from "@/hooks/use-ai";
import { cn } from "@/lib/utils";
import type { ClaimDetail, DenialAnalysis } from "@/lib/types";

const CHANCE_STYLES = {
  HIGH: {
    label: "High",
    text: "text-sage-700",
    bg: "bg-sage-50",
    border: "border-sage-200",
    icon: CheckCircle2,
  },
  MEDIUM: {
    label: "Medium",
    text: "text-ink",
    bg: "bg-canvas-deep/40",
    border: "border-line",
    icon: Info,
  },
  LOW: {
    label: "Low",
    text: "text-gold-800",
    bg: "bg-gold-50",
    border: "border-gold-200",
    icon: AlertTriangle,
  },
} as const;

export function AiSuggestion({
  claim,
  embedded,
}: {
  claim: ClaimDetail;
  embedded?: boolean;
}) {
  const { query, refresh } = useAiSuggestion(claim);
  const [openStep, setOpenStep] = useState<number | null>(0);

  const analysis = query.data?.analysis;
  const provenanceLabel = query.data?.usedFallback
    ? "Rule-based analysis"
    : query.data
      ? "AI-generated analysis"
      : "Denial analysis";

  return (
    <div className="space-y-5">
      <section
        aria-labelledby={embedded ? undefined : "denial-reason-title"}
        aria-label={embedded ? "Denial analysis" : undefined}
      >
        {!embedded && (
          <div className="flex items-center justify-between gap-3">
            <h3
              id="denial-reason-title"
              className="text-[14px] font-medium text-ink"
            >
              Why it was denied
            </h3>
            <span className="text-[12px] text-ink-muted">
              {provenanceLabel}
            </span>
          </div>
        )}

        {query.isLoading ? (
          <div className="mt-2">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 animate-soft-pulse text-gold-700" />
              <p className="text-[13px] font-medium text-ink">
                Analyzing the denial…
              </p>
            </div>
            <div className="mt-3 space-y-2">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-[92%]" />
              <Skeleton className="h-3 w-[78%]" />
            </div>
          </div>
        ) : query.isError ? (
          <div className="mt-2 rounded-lg border border-line bg-canvas/50 px-3 py-3">
            <p className="text-[13px] font-medium text-ink">
              Could not analyze this denial
            </p>
            <p className="mt-0.5 text-[12px] leading-5 text-ink-muted">
              The claim details and next step are still available.
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-2 shadow-none hover:shadow-none"
              onClick={() => query.refetch()}
            >
              <RefreshCcw />
              Try again
            </Button>
          </div>
        ) : query.data && analysis ? (
          <div className="mt-2">
            <p className="text-[13px] leading-5 text-ink">
              {analysis.explanation}
            </p>

            <Likelihood analysis={analysis} />

            <div className="mt-2.5 flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-[12px] text-ink-muted">
                {query.data.cached ? "Cached" : "Fresh"} ·{" "}
                {query.data.provider} · {query.data.model}
              </p>
              <button
                type="button"
                onClick={() => refresh.mutate()}
                aria-busy={refresh.isPending || undefined}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-medium text-ink-muted transition-colors hover:bg-canvas-deep/50 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
              >
                <RefreshCcw
                  className={cn(
                    "size-3.5",
                    (refresh.isPending || query.isFetching) && "animate-spin",
                  )}
                />
                Refresh
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {!query.isError && (
        <section aria-labelledby="recovery-plan-title">
          <h3
            id="recovery-plan-title"
            className="text-[14px] font-medium text-ink"
          >
            Recovery plan
          </h3>

        {query.isLoading ? (
          <div className="mt-2 space-y-2 rounded-xl border border-line p-3">
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        ) : query.data && analysis ? (
          <>
            <div className="mt-2 overflow-hidden rounded-xl border border-line bg-surface">
              {analysis.recommendedActions.length === 0 ? (
                <p className="px-3.5 py-3 text-[13px] text-ink-muted">
                  No recovery steps were generated for this denial.
                </p>
              ) : (
                analysis.recommendedActions.slice(0, 5).map((action, index) => {
                  const expanded = openStep === index;
                  const hasDetails = Boolean(action.details);
                  return (
                    <div
                      key={`${action.action}-${index}`}
                      className="border-b border-line last:border-b-0"
                    >
                      <button
                        type="button"
                        aria-expanded={hasDetails ? expanded : undefined}
                        onClick={() =>
                          hasDetails &&
                          setOpenStep(expanded ? null : index)
                        }
                        className="flex w-full items-center gap-3 px-3.5 py-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
                      >
                        <span
                          className={cn(
                            "flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-medium",
                            index === 0
                              ? "bg-ink text-surface"
                              : "border border-line bg-surface text-ink-muted",
                          )}
                        >
                          {index + 1}
                        </span>
                        <span className="min-w-0 flex-1 text-[13px] font-medium leading-5 text-ink">
                          {action.action}
                        </span>
                        {hasDetails && (
                          <ChevronDown
                            className={cn(
                              "size-4 shrink-0 text-ink-muted transition-transform",
                              expanded && "rotate-180",
                            )}
                          />
                        )}
                      </button>
                      {expanded && action.details && (
                        <p className="px-3.5 pb-3 pl-[3.4rem] text-[13px] leading-5 text-ink-muted">
                          {action.details}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-4 text-ink-muted">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
              A person should confirm each step before anything is sent.
            </p>
          </>
          ) : null}
        </section>
      )}
    </div>
  );
}

function Likelihood({ analysis }: { analysis: DenialAnalysis }) {
  const style = CHANCE_STYLES[analysis.successChance];
  const Icon = style.icon;

  return (
    <div
      className={cn(
        "mt-3 flex items-start gap-2 rounded-lg border px-3 py-2.5",
        style.bg,
        style.border,
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", style.text)} />
      <p className="text-[13px] leading-5 text-ink-muted">
        <span className={cn("font-medium", style.text)}>
          {style.label} chance of recovery.
        </span>{" "}
        {analysis.successReason}
      </p>
    </div>
  );
}
