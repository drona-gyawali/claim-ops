"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Minus, ShieldCheck } from "lucide-react";
import { INSURANCE_RULES } from "@/lib/insurance/rules";
import type { Insurer } from "@/lib/domain";
import { cn } from "@/lib/utils";

const PAYER_ORDER: Insurer[] = [
  "TX_MEDICAID_TMHP",
  "TX_MEDICAID_SUPERIOR",
  "TX_MEDICAID_MOLINA",
  "TX_MEDICAID_BCBSTX",
  "MEDICARE",
  "BCBSTX_COMMERCIAL",
  "UNITEDHEALTHCARE",
  "AETNA",
  "CIGNA",
];

const PAYER_SHORT: Record<Insurer, string> = {
  TX_MEDICAID_TMHP: "Texas Medicaid (TMHP)",
  TX_MEDICAID_SUPERIOR: "Superior HealthPlan",
  TX_MEDICAID_MOLINA: "Molina Healthcare",
  TX_MEDICAID_BCBSTX: "BCBSTX STAR / CHIP",
  MEDICARE: "Medicare Part B",
  BCBSTX_COMMERCIAL: "BCBS TX Commercial",
  UNITEDHEALTHCARE: "UnitedHealthcare",
  AETNA: "Aetna",
  CIGNA: "Cigna",
};

function formatVerified(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

export function PayerScenarios() {
  const [selected, setSelected] = useState<Insurer>("TX_MEDICAID_TMHP");
  const rule = INSURANCE_RULES[selected];

  return (
    <section id="solutions" className="scroll-mt-24 py-20 sm:py-24 lg:py-28">
      <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-700">
              Solutions
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.25rem,4.3vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-balance text-ink">
              Payer-aware by design.
            </h2>
          </div>
          <p className="max-w-sm text-[13.5px] leading-6 text-ink-muted lg:pb-1.5">
            Nine payer rule sets are bundled with the demo. Select a payer to
            see the filing, correction, and appeal windows the queue uses.
          </p>
        </div>

        <div className="mt-12 overflow-hidden rounded-[26px] border border-line/90 bg-surface shadow-card">
          <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
            <div className="border-b border-line/80 p-5 sm:p-7 lg:border-b-0 lg:border-r">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink-muted/60">
                  Example payer scenarios
                </p>
                <span className="rounded-full border border-line bg-canvas/60 px-2 py-0.5 text-[8.5px] font-medium text-ink-muted/60">
                  9 of 9
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2">
                {PAYER_ORDER.map((insurer) => {
                  const isActive = insurer === selected;
                  return (
                    <button
                      key={insurer}
                      type="button"
                      onClick={() => setSelected(insurer)}
                      aria-pressed={isActive}
                      className={cn(
                        "group flex min-h-11 items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition-all duration-200",
                        isActive
                          ? "border-gold-300 bg-gold-50/70 shadow-sm"
                          : "border-line/70 bg-canvas/25 hover:border-gold-200 hover:bg-gold-50/30",
                      )}
                    >
                      <span
                        className={cn(
                          "text-[9.5px] font-semibold leading-[1.35]",
                          isActive ? "text-ink" : "text-ink-muted",
                        )}
                      >
                        {PAYER_SHORT[insurer]}
                      </span>
                      <span
                        className={cn(
                          "shrink-0 font-display text-[13px] font-semibold tabular-nums",
                          isActive ? "text-gold-800" : "text-ink-muted/40",
                        )}
                      >
                        {INSURANCE_RULES[insurer].filingDeadlineDays}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 text-[9.5px] leading-4 text-ink-muted/55">
                The number beside each payer is its bundled filing window in
                calendar days.
              </p>
            </div>

            <div className="relative overflow-hidden bg-teal-950 p-5 text-canvas sm:p-7 lg:p-8">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(110%_120%_at_100%_0%,rgba(220,186,118,0.14),transparent_60%),radial-gradient(80%_80%_at_0%_100%,rgba(95,167,158,0.16),transparent_60%)]"
              />
              <div className="relative">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-canvas/60">
                      Bundled rule set
                    </p>
                    <h3 className="mt-2 max-w-sm font-display text-[26px] font-semibold leading-[1.08] tracking-[-0.03em] text-canvas sm:text-[30px]">
                      {rule.label}
                    </h3>
                  </div>
                  <span className="shrink-0 rounded-full border border-canvas/15 bg-canvas/[0.04] px-2.5 py-1 text-[9px] font-medium text-canvas/65">
                    Example
                  </span>
                </div>

                <div className="mt-7 grid grid-cols-3 divide-x divide-canvas/10 border-y border-canvas/10 py-5">
                  <RuleStat
                    value={rule.filingDeadlineDays}
                    label="Filing"
                    note="From service"
                  />
                  <RuleStat
                    value={rule.correctedClaimDays}
                    label="Corrected"
                    note="From remittance"
                  />
                  <RuleStat
                    value={rule.appealDeadlineDays}
                    label="Appeal"
                    note="From denial"
                  />
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <RulePill
                    label="Prior auth"
                    value={rule.requiresPriorAuth ? "Required" : "Not required"}
                    positive={!rule.requiresPriorAuth}
                  />
                  <RulePill
                    label="Retro auth"
                    value={rule.retroAuthAllowed ? "Allowed" : "Not allowed"}
                    positive={rule.retroAuthAllowed}
                  />
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-canvas/15 bg-canvas/[0.04] px-2.5 py-1.5 text-[9px] font-medium text-canvas/65">
                    <ShieldCheck className="size-3 text-sage-300" />
                    Source-linked rules
                  </span>
                </div>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <p className="max-w-[290px] text-[9px] leading-4 text-canvas/55">
                    Rules last verified {formatVerified(rule.lastVerified)}.
                    Re-verify before relying on any deadline for a live claim.
                  </p>
                  <Link
                    href={`/dashboard?insurer=${selected}`}
                    className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-gold-300 px-4 py-2.5 text-[10.5px] font-semibold text-teal-950 transition-colors hover:bg-gold-200"
                  >
                    Open payer queue
                    <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-4 max-w-3xl text-[10px] leading-4 text-ink-muted/60">
          Payer names illustrate billing scenarios represented in the demo. No
          official partnership, customer relationship, or live integration is
          implied.
        </p>
      </div>
    </section>
  );
}

function RuleStat({
  value,
  label,
  note,
}: {
  value: number;
  label: string;
  note: string;
}) {
  return (
    <div className="px-3 first:pl-0 last:pr-0">
      <p className="font-display text-[clamp(1.8rem,3vw,2.4rem)] font-semibold leading-none tracking-[-0.045em] tabular-nums text-gold-300">
        {value}
        <span className="ml-0.5 text-[10px] font-medium tracking-normal text-canvas/35">
          d
        </span>
      </p>
      <p className="mt-2 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-canvas/65">
        {label}
      </p>
      <p className="mt-0.5 text-[8px] text-canvas/55">{note}</p>
    </div>
  );
}

function RulePill({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-canvas/15 bg-canvas/[0.04] px-2.5 py-1.5 text-[9px] text-canvas/65">
      <span className="text-canvas/50">{label}</span>
      <span
        className={cn(
          "inline-flex items-center gap-1 font-semibold",
          positive ? "text-sage-300" : "text-gold-300",
        )}
      >
        {positive ? (
          <Check className="size-2.5" />
        ) : (
          <Minus className="size-2.5" />
        )}
        {value}
      </span>
    </span>
  );
}
