"use client";

import {
  AlertCircle,
  Bot,
  CheckCircle2,
  ChevronDown,
  FileText,
  ListChecks,
  RefreshCcw,
  ShieldAlert,
  Sparkles,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AiProvenance } from "@/components/ai/ai-provenance";
import { useAiSuggestion } from "@/hooks/use-ai";
import { formatDateTime } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { ClaimDetail, DenialAnalysis } from "@/lib/types";

const CHANCE_STYLES = {
  HIGH: {
    label: "High",
    text: "text-sage-700",
    bg: "bg-sage-50",
    border: "border-sage-200",
    bar: "bg-sage-600",
    bars: 3,
  },
  MEDIUM: {
    label: "Medium",
    text: "text-gold-700",
    bg: "bg-gold-50",
    border: "border-gold-200",
    bar: "bg-gold-600",
    bars: 2,
  },
  LOW: {
    label: "Low",
    text: "text-clay-700",
    bg: "bg-clay-50",
    border: "border-clay-200",
    bar: "bg-clay-500",
    bars: 1,
  },
} as const;

export function AiSuggestion({ claim }: { claim: ClaimDetail }) {
  const { query, refresh } = useAiSuggestion(claim);

  const analysis = query.data?.analysis;

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-canvas-deep/35 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg bg-ink text-gold-300">
            <Bot className="size-3.5" />
          </span>
          <div>
            <p className="text-[11.5px] font-semibold text-ink">
              AI denial analysis
            </p>
            <p className="text-[9.5px] text-ink-muted/70">
              Evidence-grounded recovery plan
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={() => refresh.mutate()}
          disabled={refresh.isPending || query.isLoading}
          className="text-ink-muted"
        >
          <RefreshCcw
            className={cn(
              "size-3",
              (refresh.isPending || query.isFetching) && "animate-spin",
            )}
          />
          Refresh
        </Button>
      </div>

      {query.isLoading ? (
        <div className="px-4 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="size-3.5 animate-soft-pulse text-gold-700" />
            <p className="text-[11.5px] font-medium text-ink">
              Analyzing denial…
            </p>
            <span className="text-[10px] text-ink-muted/70">
              usually about 3 seconds
            </span>
          </div>
          <div className="mt-3 space-y-2">
            <Skeleton className="h-2.5 w-full" />
            <Skeleton className="h-2.5 w-[92%]" />
            <Skeleton className="h-2.5 w-[78%]" />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
          </div>
        </div>
      ) : query.isError ? (
        <div className="m-4 rounded-lg border border-clay-200 bg-clay-50 px-3 py-2.5">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-clay-700" />
            <div>
              <p className="text-[11px] font-semibold text-clay-800">
                Analysis unavailable
              </p>
              <p className="mt-0.5 text-[10.5px] leading-4 text-clay-700/80">
                {query.error?.message ?? "The AI service did not respond."}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="xs"
            className="mt-2"
            onClick={() => query.refetch()}
          >
            <RefreshCcw /> Retry
          </Button>
        </div>
      ) : query.data && analysis ? (
        <div className="animate-fade-in px-4 pb-4 pt-3">
          <AiProvenance
            cached={query.data.cached}
            usedFallback={query.data.usedFallback}
            model={query.data.model}
            generatedAt={query.data.generatedAt}
            className="mb-2.5"
          />

          <p className="text-[12px] leading-[1.65] text-ink">
            {analysis.explanation}
          </p>

          <SuccessChance analysis={analysis} />

          <div className="mt-4">
            <div className="flex items-center gap-1.5">
              <ListChecks className="size-3.5 text-ink-muted/70" />
              <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                Steps to take
              </p>
            </div>
            <ol className="mt-2 space-y-2">
              {analysis.recommendedActions.map((action, index) => (
                <li
                  key={`${action.action}-${index}`}
                  className="flex gap-2.5 rounded-lg border border-line bg-canvas-deep/40 px-2.5 py-2"
                >
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-surface text-[10px] font-bold text-ink-muted ring-1 ring-inset ring-line">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-medium leading-4 text-ink">
                      {action.action}
                    </p>
                    {action.details && (
                      <p className="mt-0.5 text-[10.5px] leading-4 text-ink-muted">
                        {action.details}
                      </p>
                    )}
                    {action.requiresHumanReview && (
                      <span className="mt-1 inline-flex items-center gap-1 text-[9px] font-medium uppercase tracking-[0.06em] text-gold-700">
                        <ShieldAlert className="size-2.5" />
                        Human review
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-3 space-y-2">
            <Collapsible
              icon={<FileText className="size-3.5 text-ink-muted/70" />}
              title="Supporting evidence"
              count={analysis.evidence.length}
            >
              <div className="space-y-2">
                {analysis.evidence.map((item, index) => (
                  <div
                    key={`${item.label}-${index}`}
                    className="rounded-lg border border-line bg-surface px-2.5 py-2"
                  >
                    <p className="text-[9px] font-semibold uppercase tracking-[0.07em] text-ink-muted/70">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-[10.5px] leading-4 text-ink-muted">
                      {item.value}
                    </p>
                    {item.source && (
                      <p className="mt-1 truncate text-[9px] text-ink-muted/70">
                        Source: {item.source}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Collapsible>

            {analysis.requiredDocuments.length > 0 && (
              <Collapsible
                icon={<Wand2 className="size-3.5 text-ink-muted/70" />}
                title="Documents to gather"
                count={analysis.requiredDocuments.length}
              >
                <ul className="space-y-1.5 rounded-lg border border-line bg-surface px-3 py-2.5">
                  {analysis.requiredDocuments.map((document, index) => (
                    <li
                      key={`${document}-${index}`}
                      className="flex items-start gap-2 text-[10.5px] leading-4 text-ink-muted"
                    >
                      <CheckCircle2 className="mt-0.5 size-3 shrink-0 text-sage-700" />
                      {document}
                    </li>
                  ))}
                </ul>
              </Collapsible>
            )}
          </div>

          {analysis.uncertainties.length > 0 && (
            <div className="mt-3 rounded-lg border border-gold-100 bg-gold-50/60 px-2.5 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.07em] text-gold-700">
                Verify before submitting
              </p>
              <ul className="mt-1 space-y-1">
                {analysis.uncertainties.map((item, index) => (
                  <li
                    key={`${item}-${index}`}
                    className="flex items-start gap-1.5 text-[10px] leading-4 text-gold-800/80"
                  >
                    <span className="mt-1.5 size-1 shrink-0 rounded-full bg-gold-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {query.data.warning && (
            <p className="mt-2 text-[10px] text-gold-700">
              {query.data.warning}
            </p>
          )}

          <div className="mt-3 flex items-center justify-between border-t border-line pt-2">
            <p className="max-w-[320px] text-[9px] leading-4 text-ink-muted/70">
              {analysis.disclaimer}
            </p>
            <span className="shrink-0 text-[9px] text-ink-muted/45">
              {formatDateTime(query.data.generatedAt)}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SuccessChance({ analysis }: { analysis: DenialAnalysis }) {
  const style = CHANCE_STYLES[analysis.successChance];
  return (
    <div
      className={cn(
        "mt-3 flex items-start gap-3 rounded-lg border px-3 py-2.5",
        style.bg,
        style.border,
      )}
    >
      <div className="flex gap-1 pt-1">
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            className={cn(
              "h-5 w-1.5 rounded-full",
              index < style.bars ? style.bar : "bg-surface/90",
            )}
          />
        ))}
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
          Success likelihood
        </p>
        <p className={cn("text-[12px] font-semibold", style.text)}>
          {style.label}
        </p>
        <p className="mt-0.5 text-[10px] leading-4 text-ink-muted">
          {analysis.successReason}
        </p>
      </div>
    </div>
  );
}

function Collapsible({
  title,
  count,
  icon,
  children,
}: {
  title: string;
  count: number;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <details className="group rounded-lg border border-line bg-canvas-deep/40">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 px-2.5 py-2 text-[10px] font-semibold text-ink-muted [&::-webkit-details-marker]:hidden">
        {icon}
        {title}
        <span className="rounded-full bg-surface px-1.5 text-[9px] font-semibold text-ink-muted/70 ring-1 ring-inset ring-line">
          {count}
        </span>
        <ChevronDown className="ml-auto size-3 text-ink-muted/70 transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-2.5 pb-2.5">{children}</div>
    </details>
  );
}
