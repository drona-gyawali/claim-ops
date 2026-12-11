"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion";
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
} from "@/components/marketing/workflow-previews";
import { ReconciliationPreview } from "./reconciliation-preview";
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

const EASE = [0.22, 1, 0.36, 1] as const;
const AUTOPLAY_MS = 6500;

/* ------------------------------------------------------------------ */
/* Motion variants                                                     */
/* ------------------------------------------------------------------ */

const revealParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};

const revealChild: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
};

const tabListParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } },
};

const tabItem: Variants = {
  hidden: { opacity: 0, x: -14 },
  show: { opacity: 1, x: 0, transition: { duration: 0.55, ease: EASE } },
};

function makePreviewVariants(reduce: boolean): Variants {
  if (reduce) {
    return {
      enter: { opacity: 0 },
      center: { opacity: 1, transition: { duration: 0.2 } },
      exit: { opacity: 0, transition: { duration: 0.12 } },
    };
  }
  return {
    enter: (dir: number) => ({
      opacity: 0,
      y: dir * 28,
      scale: 0.985,
      filter: "blur(8px)",
    }),
    center: {
      opacity: 1,
      y: 0,
      scale: 1,
      filter: "blur(0px)",
      transition: { duration: 0.55, ease: EASE },
    },
    exit: (dir: number) => ({
      opacity: 0,
      y: dir * -20,
      scale: 0.99,
      filter: "blur(6px)",
      transition: { duration: 0.22, ease: "easeIn" },
    }),
  };
}

const copyParent: Variants = {
  enter: {},
  center: { transition: { staggerChildren: 0.07, delayChildren: 0.12 } },
  exit: { opacity: 0, transition: { duration: 0.14 } },
};

const copyChild: Variants = {
  enter: { opacity: 0, y: 14 },
  center: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

const chipVariants: Variants = {
  enter: { opacity: 0, y: 8, scale: 0.92 },
  center: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 420, damping: 24 },
  },
};

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function WorkflowShowcase() {
  const reduce = !!useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const revealed = useInView(sectionRef, { once: true, amount: 0.15 });
  const onScreen = useInView(sectionRef, { amount: 0.4 });

  const [{ index, dir }, setState] = useState({ index: 0, dir: 1 });
  const [hovering, setHovering] = useState(false);
  const [userTookOver, setUserTookOver] = useState(false);

  const active = WORKFLOWS[index];
  const progress = useMotionValue(0);

  const goTo = useCallback(
    (next: number, opts: { byUser?: boolean; dir?: number } = {}) => {
      setState((prev) =>
        next === prev.index
          ? prev
          : { index: next, dir: opts.dir ?? (next > prev.index ? 1 : -1) },
      );
      progress.set(0);
      if (opts.byUser) setUserTookOver(true);
    },
    [progress],
  );

  /* Autoplay: advances while visible, paused on hover/focus,
     stopped for good once the person picks a tab themselves. */
  const autoplay = onScreen && !hovering && !userTookOver && !reduce;

  useEffect(() => {
    if (!autoplay) return;
    const remaining = AUTOPLAY_MS * (1 - progress.get());
    const controls = animate(progress, 1, {
      duration: remaining / 1000,
      ease: "linear",
      onComplete: () => goTo((index + 1) % WORKFLOWS.length, { dir: 1 }),
    });
    return () => controls.stop();
  }, [autoplay, index, goTo, progress]);

  const moveTab = (next: number, direction: 1 | -1) => {
    goTo(next, { byUser: true, dir: direction });
    tabRefs.current[next]?.focus();
  };

  /* Cursor-driven tilt + spotlight on the preview window */
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const spot = useSpring(0, { stiffness: 140, damping: 22 });
  const rotateX = useSpring(useTransform(my, [0, 1], [2.5, -2.5]), {
    stiffness: 130,
    damping: 18,
  });
  const rotateY = useSpring(useTransform(mx, [0, 1], [-3.5, 3.5]), {
    stiffness: 130,
    damping: 18,
  });
  const px = useTransform(mx, (v) => v * 100);
  const py = useTransform(my, (v) => v * 100);
  const spotlight = useMotionTemplate`radial-gradient(460px circle at ${px}% ${py}%, rgba(214,170,90,0.16), transparent 62%)`;

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    mx.set((event.clientX - rect.left) / rect.width);
    my.set((event.clientY - rect.top) / rect.height);
    spot.set(1);
  };

  const resetPointer = () => {
    mx.set(0.5);
    my.set(0.5);
    spot.set(0);
  };

  const previewVariants = makePreviewVariants(reduce);

  return (
    <section
      ref={sectionRef}
      id="product"
      className="scroll-mt-24 py-20 sm:py-24 lg:py-28"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={() => setHovering(false)}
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
        </motion.div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-12">
          {/* ---------------------------- Tabs ---------------------------- */}
          <motion.div variants={revealChild}>
            <motion.div
              role="tablist"
              aria-label="Product workflows"
              variants={tabListParent}
              className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1"
            >
              {WORKFLOWS.map((workflow, i) => {
                const Icon = workflow.icon;
                const isActive = i === index;
                return (
                  <motion.button
                    key={workflow.id}
                    variants={tabItem}
                    ref={(element) => {
                      tabRefs.current[i] = element;
                    }}
                    id={`workflow-tab-${workflow.id}`}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    aria-controls="workflow-panel"
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => goTo(i, { byUser: true })}
                    whileTap={reduce ? undefined : { scale: 0.985 }}
                    onKeyDown={(event) => {
                      const last = WORKFLOWS.length - 1;
                      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                        event.preventDefault();
                        moveTab(i === last ? 0 : i + 1, 1);
                      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                        event.preventDefault();
                        moveTab(i === 0 ? last : i - 1, -1);
                      } else if (event.key === "Home") {
                        event.preventDefault();
                        moveTab(0, -1);
                      } else if (event.key === "End") {
                        event.preventDefault();
                        moveTab(last, 1);
                      }
                    }}
                    className="group relative flex items-start gap-3 rounded-2xl border border-transparent p-4 text-left outline-none transition-colors duration-300 hover:border-line/70 focus-visible:ring-2 focus-visible:ring-gold-300"
                  >
                    {/* Sliding highlight shared between tabs */}
                    {isActive && (
                      <motion.span
                        layoutId="workflow-active-bg"
                        aria-hidden
                        className="absolute inset-0 border border-gold-300 bg-surface shadow-card"
                        style={{ borderRadius: 16 }}
                        transition={
                          reduce
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 380, damping: 34 }
                        }
                      />
                    )}

                    <motion.span
                      animate={
                        isActive && !reduce
                          ? { scale: [1, 1.14, 1], rotate: [0, -7, 0] }
                          : { scale: 1, rotate: 0 }
                      }
                      transition={{ duration: 0.6, ease: EASE }}
                      className={cn(
                        "relative z-10 mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-300",
                        isActive
                          ? "bg-teal-900 text-gold-300"
                          : "bg-canvas-deep/70 text-ink-muted/70 group-hover:bg-surface group-hover:text-ink-muted",
                      )}
                    >
                      <Icon className="size-4" />
                    </motion.span>

                    <span className="relative z-10 min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink-muted/40">
                          {workflow.number}
                        </span>
                        <ArrowUpRight
                          className={cn(
                            "size-3.5 transition-all duration-300",
                            isActive
                              ? "translate-x-0 translate-y-0 text-gold-700"
                              : "text-ink-muted/20 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink-muted/50",
                          )}
                        />
                      </span>
                      <span
                        className={cn(
                          "mt-2 block text-[14px] font-semibold tracking-[-0.01em] transition-colors duration-300",
                          isActive ? "text-ink" : "text-ink-muted",
                        )}
                      >
                        {workflow.title}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-4 text-ink-muted/70">
                        {workflow.short}
                      </span>
                    </span>

                    {/* Autoplay progress */}
                    {isActive && !userTookOver && !reduce && (
                      <span
                        aria-hidden
                        className="absolute inset-x-4 bottom-1.5 z-10 h-[2px] overflow-hidden rounded-full bg-line/70"
                      >
                        <motion.span
                          className="block h-full origin-left rounded-full bg-gold-700/70"
                          style={{ scaleX: progress }}
                        />
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </motion.div>

            <div className="mt-5 hidden items-start gap-2.5 rounded-2xl border border-dashed border-line px-4 py-3.5 lg:flex">
              <span className="relative mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-sage-50 text-sage-700">
                <span className="absolute size-1.5 animate-ping rounded-full bg-sage-500/60 motion-reduce:hidden" />
                <span className="relative size-1.5 rounded-full bg-sage-500" />
              </span>
              <p className="text-[10.5px] leading-5 text-ink-muted/75">
                <span className="font-semibold text-ink">Live in the demo.</span>{" "}
                Each workflow opens an existing dashboard surface.
              </p>
            </div>
          </motion.div>

          {/* --------------------------- Panel ---------------------------- */}
          <motion.div
            variants={revealChild}
            id="workflow-panel"
            role="tabpanel"
            aria-labelledby={`workflow-tab-${active.id}`}
            className="min-w-0"
          >
            <div style={{ perspective: 1400 }}>
              <motion.div
                onPointerMove={handlePointerMove}
                onPointerLeave={resetPointer}
                style={reduce ? undefined : { rotateX, rotateY }}
                className="relative overflow-hidden rounded-[22px] border border-line bg-surface shadow-[0_32px_80px_-36px_rgba(41,32,23,0.34)] will-change-transform"
              >
                {/* Window chrome (persistent) */}
                <div className="flex items-center gap-3 border-b border-line/80 bg-canvas/70 px-4 py-2.5">
                  <div className="flex items-center gap-1.5" aria-hidden>
                    <span className="size-2 rounded-full bg-clay-300" />
                    <span className="size-2 rounded-full bg-gold-300" />
                    <span className="size-2 rounded-full bg-sage-400" />
                  </div>
                  <div className="mx-auto hidden min-w-0 items-center gap-1.5 overflow-hidden rounded-md border border-line/80 bg-surface px-3 py-1 text-[9px] font-medium text-ink-muted/60 sm:flex">
                    <span className="relative flex size-1.5">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-sage-500/60 motion-reduce:hidden" />
                      <span className="relative inline-flex size-1.5 rounded-full bg-sage-500" />
                    </span>
                    athon.billing
                    <span className="text-ink-muted/25">/</span>
                    <span className="relative inline-flex h-3.5 items-center overflow-hidden">
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span
                          key={active.windowLabel}
                          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 * dir }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10 * dir }}
                          transition={{ duration: 0.3, ease: EASE }}
                          className="block whitespace-nowrap text-ink-muted/80"
                        >
                          {active.windowLabel}
                        </motion.span>
                      </AnimatePresence>
                    </span>
                  </div>
                  <span className="ml-auto rounded-full border border-line bg-surface px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.1em] text-ink-muted/55 sm:ml-0">
                    Demo
                  </span>
                </div>

                {/* Preview stage */}
                <div
                  aria-hidden
                  className="relative flex min-h-[370px] flex-col overflow-hidden p-4 sm:min-h-[390px] sm:p-5"
                >
                  <AnimatePresence mode="wait" custom={dir} initial={false}>
                    <motion.div
                      key={active.id}
                      custom={dir}
                      variants={previewVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      className="flex flex-1 flex-col"
                    >
                      {active.preview}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Cursor spotlight */}
                {!reduce && (
                  <motion.div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 z-10"
                    style={{ background: spotlight, opacity: spot }}
                  />
                )}
              </motion.div>
            </div>

            {/* Copy */}
            <div className="mt-5 min-h-[190px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={active.id}
                  variants={copyParent}
                  initial="enter"
                  animate="center"
                  exit="exit"
                >
                  <motion.p
                    variants={copyChild}
                    className="max-w-xl text-[13px] leading-6 text-ink-muted"
                  >
                    {active.description}
                  </motion.p>

                  <motion.div
                    variants={{ center: { transition: { staggerChildren: 0.06 } } }}
                    className="mt-4 flex flex-wrap items-center gap-2"
                  >
                    {active.chips.map((chip) => (
                      <motion.span
                        key={chip}
                        variants={chipVariants}
                        className="rounded-full border border-line bg-surface px-2.5 py-1 text-[9.5px] font-medium text-ink-muted"
                      >
                        {chip}
                      </motion.span>
                    ))}
                  </motion.div>

                  <motion.div variants={copyChild} className="mt-5">
                    <Link
                      href={active.href}
                      className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-ink px-4 py-2.5 text-[11.5px] font-semibold text-canvas transition-colors duration-300 hover:bg-teal-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300 focus-visible:ring-offset-2"
                    >
                      {/* sheen sweep on hover */}
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/15 opacity-0 transition-all duration-700 ease-out group-hover:left-[130%] group-hover:opacity-100 motion-reduce:hidden"
                      />
                      <span className="relative">{active.cta}</span>
                      <ArrowUpRight className="relative size-3.5 text-gold-300 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </Link>
                  </motion.div>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}