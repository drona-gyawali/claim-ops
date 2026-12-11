"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion";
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

const EASE = [0.22, 1, 0.36, 1] as const;

/* Longest window across every payer, so bars are comparable between payers. */
const MAX_DAYS = Math.max(
  ...PAYER_ORDER.flatMap((insurer) => {
    const r = INSURANCE_RULES[insurer];
    return [r.filingDeadlineDays, r.correctedClaimDays, r.appealDeadlineDays];
  }),
);

function formatVerified(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

/* ------------------------------------------------------------------ */
/* Variants                                                            */
/* ------------------------------------------------------------------ */

const revealParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};

const revealChild: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
};

const gridParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.045, delayChildren: 0.25 } },
};

const gridItem: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.96 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: EASE },
  },
};

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function PayerScenarios() {
  const reduce = !!useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const revealed = useInView(sectionRef, { once: true, amount: 0.15 });

  const [{ index, dir }, setState] = useState({ index: 0, dir: 1 });
  const selected = PAYER_ORDER[index];
  const rule = INSURANCE_RULES[selected];

  const select = (next: number) =>
    setState((prev) =>
      next === prev.index
        ? prev
        : { index: next, dir: next > prev.index ? 1 : -1 },
    );

  const textVariants = {
    initial: reduce
      ? { opacity: 0 }
      : { opacity: 0, y: dir * 18, filter: "blur(6px)" },
    animate: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      transition: { duration: 0.5, ease: EASE },
    },
    exit: reduce
      ? { opacity: 0 }
      : {
          opacity: 0,
          y: dir * -14,
          filter: "blur(4px)",
          transition: { duration: 0.2, ease: "easeIn" as const },
        },
  };

  return (
    <section
      ref={sectionRef}
      id="solutions"
      className="scroll-mt-24 py-20 sm:py-24 lg:py-28"
    >
      <motion.div
        variants={revealParent}
        initial={reduce ? false : "hidden"}
        animate={revealed ? "show" : "hidden"}
        className="mx-auto w-full max-w-[1320px] px-5 sm:px-6 lg:px-8"
      >
        <motion.div
          variants={revealChild}
          className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"
        >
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
        </motion.div>

        <motion.div
          variants={revealChild}
          className="mt-12 overflow-hidden rounded-[26px] border border-line/90 bg-surface shadow-card"
        >
          <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
            {/* --------------------- Payer picker --------------------- */}
            <div className="border-b border-line/80 p-5 sm:p-7 lg:border-b-0 lg:border-r">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted/60">
                 payer scenarios
                </p>
                <span className="relative inline-flex h-6 items-center overflow-hidden rounded-full border border-line bg-canvas/60 px-2.5 text-[10px] font-medium tabular-nums text-ink-muted/70">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={index}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 * dir }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 * dir }}
                      transition={{ duration: 0.25, ease: EASE }}
                    >
                      {index + 1} of {PAYER_ORDER.length}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </div>

              <motion.div
                variants={gridParent}
                className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2"
              >
                {PAYER_ORDER.map((insurer, i) => {
                  const isActive = i === index;
                  return (
                    <motion.button
                      key={insurer}
                      variants={gridItem}
                      type="button"
                      onClick={() => select(i)}
                      aria-pressed={isActive}
                      whileHover={reduce || isActive ? undefined : { y: -2 }}
                      whileTap={reduce ? undefined : { scale: 0.97 }}
                      transition={{ type: "spring", stiffness: 400, damping: 26 }}
                      className={cn(
                        "group relative flex min-h-12 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-gold-300",
                        isActive
                          ? "border-transparent"
                          : "border-line/70 bg-canvas/25 hover:border-gold-200 hover:bg-gold-50/30",
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="payer-active-bg"
                          aria-hidden
                          className="absolute inset-0 border border-gold-300 bg-gold-50/80 shadow-sm"
                          style={{ borderRadius: 12 }}
                          transition={
                            reduce
                              ? { duration: 0 }
                              : { type: "spring", stiffness: 420, damping: 34 }
                          }
                        />
                      )}
                      <span
                        className={cn(
                          "relative z-10 text-[11px] font-semibold leading-[1.35] transition-colors duration-300",
                          isActive ? "text-ink" : "text-ink-muted",
                        )}
                      >
                        {PAYER_SHORT[insurer]}
                      </span>
                      <span
                        className={cn(
                          "relative z-10 shrink-0 font-display text-[15px] font-semibold tabular-nums transition-colors duration-300",
                          isActive ? "text-gold-800" : "text-ink-muted/40",
                        )}
                      >
                        {INSURANCE_RULES[insurer].filingDeadlineDays}
                      </span>
                    </motion.button>
                  );
                })}
              </motion.div>

              <p className="mt-4 text-[10.5px] leading-4 text-ink-muted/60">
                The number beside each payer is its bundled filing window in
                calendar days.
              </p>
            </div>

            {/* --------------------- Rule detail ---------------------- */}
            <div className="relative overflow-hidden bg-teal-950 p-5 text-canvas sm:p-7 lg:p-8">
              {/* Drifting glow that follows the selection */}
              <motion.div
                aria-hidden
                className="pointer-events-none absolute -right-24 -top-28 size-[360px] rounded-full bg-gold-300/20 blur-3xl"
                animate={
                  reduce
                    ? undefined
                    : {
                        x: Math.cos(index * 0.9) * 50,
                        y: Math.sin(index * 0.9) * 36,
                        scale: 1 + (index % 3) * 0.08,
                      }
                }
                transition={{ type: "spring", stiffness: 40, damping: 16 }}
              />
              <motion.div
                aria-hidden
                className="pointer-events-none absolute -bottom-32 -left-24 size-[340px] rounded-full bg-teal-500/20 blur-3xl"
                animate={
                  reduce
                    ? undefined
                    : {
                        x: Math.sin(index * 0.9) * 46,
                        y: Math.cos(index * 0.9) * -34,
                        scale: 1 + ((index + 1) % 3) * 0.08,
                      }
                }
                transition={{ type: "spring", stiffness: 40, damping: 16 }}
              />

              <div className="relative">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-canvas/60">
                      Bundled rule set
                    </p>
                    <div className="relative mt-2 min-h-[64px] sm:min-h-[70px]">
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.h3
                          key={selected}
                          variants={textVariants}
                          initial="initial"
                          animate="animate"
                          exit="exit"
                          className="max-w-sm font-display text-[26px] font-semibold leading-[1.08] tracking-[-0.03em] text-canvas sm:text-[30px]"
                        >
                          {rule.label}
                        </motion.h3>
                      </AnimatePresence>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-canvas/15 bg-canvas/[0.04] px-2.5 py-1 text-[10px] font-medium text-canvas/65">
                    Payer
                  </span>
                </div>

                <div className="mt-6 grid grid-cols-3 divide-x divide-canvas/10 border-y border-canvas/10 py-5">
                  <RuleStat
                    value={rule.filingDeadlineDays}
                    label="Filing"
                    note="From service"
                    reduce={reduce}
                  />
                  <RuleStat
                    value={rule.correctedClaimDays}
                    label="Corrected"
                    note="From remittance"
                    reduce={reduce}
                  />
                  <RuleStat
                    value={rule.appealDeadlineDays}
                    label="Appeal"
                    note="From denial"
                    reduce={reduce}
                  />
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <RulePill
                    label="Prior auth"
                    value={rule.requiresPriorAuth ? "Required" : "Not required"}
                    positive={!rule.requiresPriorAuth}
                    reduce={reduce}
                  />
                  <RulePill
                    label="Retro auth"
                    value={rule.retroAuthAllowed ? "Allowed" : "Not allowed"}
                    positive={rule.retroAuthAllowed}
                    reduce={reduce}
                  />
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-canvas/15 bg-canvas/[0.04] px-2.5 py-1.5 text-[10px] font-medium text-canvas/65">
                    <ShieldCheck className="size-3 text-sage-300" />
                    Source-linked rules
                  </span>
                </div>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div className="relative min-h-8 max-w-[300px]">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.p
                        key={selected}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="text-[10px] leading-4 text-canvas/55"
                      >
                        Rules last verified {formatVerified(rule.lastVerified)}.
                        Re-verify before relying on any deadline for a live
                        claim.
                      </motion.p>
                    </AnimatePresence>
                  </div>
                  <Link
                    href={`/dashboard?insurer=${selected}`}
                    className="group relative inline-flex shrink-0 items-center gap-2 overflow-hidden rounded-full bg-gold-300 px-4 py-2.5 text-[11px] font-semibold text-teal-950 outline-none transition-colors duration-300 hover:bg-gold-200 focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-teal-950"
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/40 opacity-0 transition-all duration-700 ease-out group-hover:left-[130%] group-hover:opacity-100 motion-reduce:hidden"
                    />
                    <span className="relative">Open payer queue</span>
                    <ArrowUpRight className="relative size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.p
          variants={revealChild}
          className="mt-4 max-w-3xl text-[10.5px] leading-4 text-ink-muted/60"
        >
          Payer names illustrate billing scenarios represented in the demo. No
          official partnership, customer relationship, or live integration is
          implied.
        </motion.p>
      </motion.div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function AnimatedNumber({ value, reduce }: { value: number; reduce: boolean }) {
  const source = useMotionValue(value);
  const spring = useSpring(source, { stiffness: 120, damping: 22 });
  const text = useTransform(spring, (v) => Math.round(v).toString());

  useEffect(() => {
    source.set(value);
  }, [value, source]);

  if (reduce) return <>{value}</>;
  return <motion.span>{text}</motion.span>;
}

function RuleStat({
  value,
  label,
  note,
  reduce,
}: {
  value: number;
  label: string;
  note: string;
  reduce: boolean;
}) {
  return (
    <div className="px-3 first:pl-0 last:pr-0">
      <p className="font-display text-[clamp(1.8rem,3vw,2.4rem)] font-semibold leading-none tracking-[-0.045em] tabular-nums text-gold-300">
        <AnimatedNumber value={value} reduce={reduce} />
        <span className="ml-0.5 text-[11px] font-medium tracking-normal text-canvas/40">
          d
        </span>
      </p>

      {/* Relative length of this window across all bundled payers */}
      <div
        aria-hidden
        className="mt-3 h-1 overflow-hidden rounded-full bg-canvas/10"
      >
        <motion.span
          className="block h-full origin-left rounded-full bg-gold-300/80"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: value / MAX_DAYS }}
          transition={
            reduce
              ? { duration: 0 }
              : { type: "spring", stiffness: 110, damping: 20 }
          }
        />
      </div>

      <p className="mt-2.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-canvas/65">
        {label}
      </p>
      <p className="mt-0.5 text-[10px] text-canvas/55">{note}</p>
    </div>
  );
}

function RulePill({
  label,
  value,
  positive,
  reduce,
}: {
  label: string;
  value: string;
  positive: boolean;
  reduce: boolean;
}) {
  return (
    <motion.span
      layout={!reduce}
      transition={{ type: "spring", stiffness: 400, damping: 32 }}
      className="inline-flex items-center gap-1.5 rounded-full border border-canvas/15 bg-canvas/[0.04] px-2.5 py-1.5 text-[10px] text-canvas/65"
    >
      <span className="text-canvas/50">{label}</span>
      <span className="relative inline-flex overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: EASE }}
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
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.span>
  );
}