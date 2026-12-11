"use client";

import { useEffect, useState } from "react";
import { animate, motion, useReducedMotion, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/* Amounts in dollars. Remaining = 100 + 40 + 50 + 30 + 20.53 = 240.53 */
const BILLED = 1900;
const PAID = 1659.47;
const REMAINING = BILLED - PAID;

interface Bucket {
  label: string;
  amount: number;
  recoverable: boolean;
  dot: string; // legend dot + segment colour
}

const NOT_RECOVERABLE: Bucket[] = [
  { label: "Contractual adjustment", amount: 100, recoverable: false, dot: "bg-ink-muted/30" },
  { label: "Patient responsibility", amount: 40, recoverable: false, dot: "bg-sage-400" },
];

const RECOVERABLE: Bucket[] = [
  { label: "Denied", amount: 50, recoverable: true, dot: "bg-clay-400" },
  { label: "Underpaid", amount: 30, recoverable: true, dot: "bg-gold-500" },
  { label: "Unexplained", amount: 20.53, recoverable: true, dot: "bg-teal-500" },
];

const ALL = [...NOT_RECOVERABLE, ...RECOVERABLE];
const sum = (list: Bucket[]) => list.reduce((total, b) => total + b.amount, 0);
const RECOVERABLE_TOTAL = sum(RECOVERABLE); // 100.53
const NOT_RECOVERABLE_TOTAL = sum(NOT_RECOVERABLE); // 140.00

const money = (value: number) =>
  value.toLocaleString("en-US", { style: "currency", currency: "USD" });

const HATCH =
  "repeating-linear-gradient(135deg, transparent 0 3px, rgba(255,255,255,0.55) 3px 5px)";

function useCountUp(target: number, reduce: boolean) {
  const [value, setValue] = useState(reduce ? target : 0);
  useEffect(() => {
    if (reduce) {
      setValue(target);
      return;
    }
    const controls = animate(0, target, {
      duration: 1.1,
      delay: 0.35,
      ease: EASE,
      onUpdate: setValue,
    });
    return () => controls.stop();
  }, [target, reduce]);
  return value;
}

const rowParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.7 } },
};

const rowItem: Variants = {
  hidden: { opacity: 0, x: -8 },
  show: { opacity: 1, x: 0, transition: { duration: 0.4, ease: EASE } },
};

export function ReconciliationPreview() {
  const reduce = !!useReducedMotion();
  const counted = useCountUp(RECOVERABLE_TOTAL, reduce);
  const paidPct = (PAID / BILLED) * 100; // ≈ 87.3
  const atRiskShare = Math.round((RECOVERABLE_TOTAL / REMAINING) * 100); // 42

  return (
    <div className="flex flex-1 flex-col gap-5">
      {/* Header + hero number */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium text-ink-muted/70">
            Recoverable at risk
          </p>
          <p className="mt-1 font-display text-[44px] font-semibold leading-none tracking-[-0.045em] tabular-nums text-ink">
            {money(counted)}
          </p>
          <p className="mt-2 text-[11px] text-ink-muted">
            {atRiskShare}% of the {money(REMAINING)} left unpaid can still be
            claimed.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-line/80 bg-canvas/70 px-2.5 py-1 text-[10px] font-semibold text-ink-muted/80">
          <span className="size-1.5 rounded-full bg-sage-500" />
          ERA 835
        </span>
      </div>

      {/* Zoom: billed -> remaining -> buckets */}
      <div>
        <div className="mb-1.5 flex items-baseline justify-between text-[11px]">
          <span className="text-ink-muted">
            Billed{" "}
            <span className="font-semibold tabular-nums text-ink">{money(BILLED)}</span>
          </span>
          <span className="text-ink-muted">
            Paid{" "}
            <span className="font-semibold tabular-nums text-ink">{money(PAID)}</span>
          </span>
        </div>

        {/* Bar 1: paid vs remaining */}
        <div className="relative flex h-3 overflow-hidden rounded-full bg-canvas-deep/60">
          <motion.div
            className="h-full origin-left rounded-l-full bg-teal-900"
            style={{ width: `${paidPct}%` }}
            initial={reduce ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
          />
          <motion.div
            className="h-full flex-1 bg-gold-300"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.7 }}
          />
        </div>

        {/* Connector that "opens up" the remaining slice */}
        <motion.svg
          aria-hidden
          viewBox="0 0 100 22"
          preserveAspectRatio="none"
          className="block h-[22px] w-full text-gold-300"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.75 }}
        >
          <polygon
            points={`${paidPct},0 100,0 100,22 0,22`}
            fill="currentColor"
            fillOpacity="0.22"
          />
          <line
            x1={paidPct}
            y1="0"
            x2="0"
            y2="22"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="100"
            y1="0"
            x2="100"
            y2="22"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </motion.svg>

        {/* Bar 2: the remaining amount split into five buckets */}
        <div className="flex h-5 gap-0.5 overflow-hidden rounded-lg">
          {ALL.map((bucket, i) => (
            <motion.div
              key={bucket.label}
              className={cn("h-full origin-left", bucket.dot)}
              style={{
                flexGrow: bucket.amount,
                flexBasis: 0,
                backgroundImage: bucket.recoverable ? undefined : HATCH,
              }}
              initial={reduce ? false : { scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.55, ease: EASE, delay: 0.85 + i * 0.07 }}
            />
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[10px] text-ink-muted/70">
          <span>Remaining {money(REMAINING)}</span>
          <span className="inline-flex items-center gap-1">
            <span
              className="size-2 rounded-sm bg-ink-muted/30"
              style={{ backgroundImage: HATCH }}
            />
            Hatched = not recoverable
          </span>
        </div>
      </div>

      {/* Grouped breakdown */}
      <motion.div
        variants={rowParent}
        initial={reduce ? false : "hidden"}
        animate="show"
        className="grid gap-3 sm:grid-cols-2"
      >
        <BucketGroup
          title="Not recoverable"
          total={NOT_RECOVERABLE_TOTAL}
          buckets={NOT_RECOVERABLE}
        />
        <BucketGroup
          title="Recoverable"
          total={RECOVERABLE_TOTAL}
          buckets={RECOVERABLE}
          highlight
        />
      </motion.div>

      <p className="mt-auto text-[10.5px] text-ink-muted/65">
        Contractual and patient amounts never count toward at-risk totals.
        Computed server-side.
      </p>
    </div>
  );
}

function BucketGroup({
  title,
  total,
  buckets,
  highlight = false,
}: {
  title: string;
  total: number;
  buckets: Bucket[];
  highlight?: boolean;
}) {
  return (
    <motion.div
      variants={rowItem}
      className={cn(
        "rounded-xl border p-3.5",
        highlight
          ? "border-gold-300/70 bg-gold-50/60"
          : "border-line/90 bg-canvas/40",
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <p
          className={cn(
            "text-[11px] font-semibold",
            highlight ? "text-gold-800" : "text-ink-muted",
          )}
        >
          {title}
        </p>
        <p className="font-display text-[15px] font-semibold tabular-nums tracking-[-0.02em] text-ink">
          {money(total)}
        </p>
      </div>
      <ul className="mt-2.5 space-y-2">
        {buckets.map((bucket) => (
          <motion.li
            key={bucket.label}
            variants={rowItem}
            className="flex items-center justify-between gap-3 text-[11.5px]"
          >
            <span className="flex min-w-0 items-center gap-2 text-ink-muted">
              <span className={cn("size-2 shrink-0 rounded-full", bucket.dot)} />
              <span className="truncate">{bucket.label}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-ink">
              {money(bucket.amount)}
            </span>
          </motion.li>
        ))}
      </ul>
    </motion.div>
  );
}