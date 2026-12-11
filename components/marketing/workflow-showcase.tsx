"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ClipboardList,
  FileSearch,
  FileSignature,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import {
  AppealPreview,
  ClaimsQueuePreview,
  DenialPreview,
  ReconciliationPreview,
} from "@/components/marketing/workflow-previews";
import { cn } from "@/lib/utils";

interface Workflow {
  id: string;
  number: string;
  title: string;
  short: string;
  description: string;
  chips: string[];
  href: string;
  cta: string;
  icon: LucideIcon;
  preview: React.ReactNode;
  windowLabel: string;
}

const WORKFLOWS: Workflow[] = [
  {
    id: "claims",
    number: "01",
    title: "Claims operations",
    short: "Work the earliest deadline first.",
    description:
      "A deadline-ranked queue with payer rules, urgency, and the next best action beside every claim.",
    chips: ["Deadline-ranked queue", "Payer-aware filters", "Shareable claim URLs"],
    href: "/dashboard",
    cta: "Open claims queue",
    icon: ClipboardList,
    preview: <ClaimsQueuePreview />,
    windowLabel: "claims",
  },
  {
    id: "denials",
    number: "02",
    title: "Denial management",
    short: "Understand why, then act.",
    description:
      "Denials are classified, explained against the claim record, and paired with a concrete recovery plan.",
    chips: ["7 denial types", "Grounded analysis", "Code-fix workflow"],
    href: "/dashboard?status=DENIED",
    cta: "Open denied claims",
    icon: FileSearch,
    preview: <DenialPreview />,
    windowLabel: "claim / denied",
  },
  {
    id: "appeals",
    number: "03",
    title: "Appeal management",
    short: "Prepare, review, submit.",
    description:
      "Generate a grounded appeal packet, edit the letter, download it, and record the submission with a receipt.",
    chips: ["Generated letter", "Edit and download", "Audit receipt"],
    href: "/dashboard?status=DENIED",
    cta: "Start from a denied claim",
    icon: FileSignature,
    preview: <AppealPreview />,
    windowLabel: "claim / appeal",
  },
  {
    id: "reconciliation",
    number: "04",
    title: "Payment reconciliation",
    short: "Find the money that is recoverable.",
    description:
      "Separate contractual write-offs and patient responsibility from denied, underpaid, and unexplained revenue.",
    chips: ["5 money buckets", "Recoverable at risk", "ERA 835 source"],
    href: "/dashboard?status=PAID",
    cta: "Review paid claims",
    icon: Wallet,
    preview: <ReconciliationPreview />,
    windowLabel: "claim / reconciliation",
  },
];

export function WorkflowShowcase() {
  const [activeId, setActiveId] = useState(WORKFLOWS[0].id);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const active =
    WORKFLOWS.find((workflow) => workflow.id === activeId) ?? WORKFLOWS[0];
  const activeIndex = WORKFLOWS.findIndex(
    (workflow) => workflow.id === active.id,
  );

  const moveTab = (direction: 1 | -1) => {
    const nextIndex =
      (activeIndex + direction + WORKFLOWS.length) % WORKFLOWS.length;
    setActiveId(WORKFLOWS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <section
      id="product"
      className="scroll-mt-24 py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-700">
              The workspace
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.25rem,4.3vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-balance text-ink">
              One revenue cycle,
              <br className="hidden sm:block" /> connected end to end.
            </h2>
          </div>
          <p className="max-w-sm text-[13.5px] leading-6 text-ink-muted lg:pb-1.5">
            Four connected workflows, each tied to a working surface in the
            demo. No mock screens disconnected from the product.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-12">
          <div>
            <div
              role="tablist"
              aria-label="Product workflows"
              className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1"
            >
              {WORKFLOWS.map((workflow, index) => {
                const Icon = workflow.icon;
                const isActive = workflow.id === active.id;
                return (
                  <button
                    key={workflow.id}
                    ref={(element) => {
                      tabRefs.current[index] = element;
                    }}
                    id={`workflow-tab-${workflow.id}`}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    aria-controls={`workflow-panel-${workflow.id}`}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => setActiveId(workflow.id)}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                        event.preventDefault();
                        moveTab(1);
                      }
                      if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                        event.preventDefault();
                        moveTab(-1);
                      }
                    }}
                    className={cn(
                      "group relative flex items-start gap-3 rounded-2xl border p-4 text-left transition-all duration-200",
                      isActive
                        ? "border-gold-300 bg-surface shadow-card"
                        : "border-transparent bg-transparent hover:border-line hover:bg-surface/60",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                        isActive
                          ? "bg-teal-900 text-gold-300"
                          : "bg-canvas-deep/70 text-ink-muted/70 group-hover:bg-surface group-hover:text-ink-muted",
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink-muted/40">
                          {workflow.number}
                        </span>
                        <ArrowUpRight
                          className={cn(
                            "size-3.5 transition-all",
                            isActive
                              ? "text-gold-700"
                              : "text-ink-muted/20 group-hover:text-ink-muted/50",
                          )}
                        />
                      </span>
                      <span
                        className={cn(
                          "mt-2 block text-[14px] font-semibold tracking-[-0.01em]",
                          isActive ? "text-ink" : "text-ink-muted",
                        )}
                      >
                        {workflow.title}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-4 text-ink-muted/70">
                        {workflow.short}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 hidden items-start gap-2.5 rounded-2xl border border-dashed border-line px-4 py-3.5 lg:flex">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-sage-50 text-sage-700">
                <span className="size-1.5 rounded-full bg-sage-500" />
              </span>
              <p className="text-[10.5px] leading-5 text-ink-muted/75">
                <span className="font-semibold text-ink">Live in the demo.</span>{" "}
                Each workflow opens an existing dashboard surface.
              </p>
            </div>
          </div>

          <div
            key={active.id}
            id={`workflow-panel-${active.id}`}
            role="tabpanel"
            aria-labelledby={`workflow-tab-${active.id}`}
            className="min-w-0 animate-fade-in"
          >
            <div className="overflow-hidden rounded-[22px] border border-line bg-surface shadow-[0_32px_80px_-36px_rgba(41,32,23,0.34)]">
              <div className="flex items-center gap-3 border-b border-line/80 bg-canvas/70 px-4 py-2.5">
                <div className="flex items-center gap-1.5" aria-hidden>
                  <span className="size-2 rounded-full bg-clay-300" />
                  <span className="size-2 rounded-full bg-gold-300" />
                  <span className="size-2 rounded-full bg-sage-400" />
                </div>
                <div className="mx-auto hidden min-w-0 items-center gap-1.5 rounded-md border border-line/80 bg-surface px-3 py-1 text-[9px] font-medium text-ink-muted/60 sm:flex">
                  <span className="size-1.5 rounded-full bg-sage-500" />
                  athon.billing
                  <span className="text-ink-muted/25">/</span>
                  <span className="text-ink-muted/80">{active.windowLabel}</span>
                </div>
                <span className="ml-auto rounded-full border border-line bg-surface px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.1em] text-ink-muted/55 sm:ml-0">
                  Demo
                </span>
              </div>
              <div
                aria-hidden
                className="flex min-h-[370px] flex-col p-4 sm:min-h-[390px] sm:p-5"
              >
                {active.preview}
              </div>
            </div>

            <div className="mt-5">
              <p className="max-w-xl text-[13px] leading-6 text-ink-muted">
                {active.description}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {active.chips.map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full border border-line bg-surface px-2.5 py-1 text-[9.5px] font-medium text-ink-muted"
                  >
                    {chip}
                  </span>
                ))}
              </div>
              <Link
                href={active.href}
                className="group mt-5 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[11.5px] font-semibold text-canvas transition-colors hover:bg-teal-900"
              >
                {active.cta}
                <ArrowUpRight className="size-3.5 text-gold-300 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
