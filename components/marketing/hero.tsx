"use client";

import Link from "next/link";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion";
import {
  ArrowRight,
  Check,
  Clock,
  Loader2,
  Play,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { TexasMapPanel } from "@/components/marketing/texas-map-panel";
import { PendingLinkContent } from "@/components/marketing/pending-link-content";

const EASE = [0.22, 1, 0.36, 1] as const;

const PAYERS = [
  "Texas Medicaid (TMHP)",
  "Superior HealthPlan",
  "Molina Healthcare",
  "BCBSTX STAR / CHIP",
  "Medicare Part B",
  "BCBS TX Commercial",
  "UnitedHealthcare",
  "Aetna",
  "Cigna",
];

const TRUST = ["Interactive demo", "Sample healthcare data", "Simulated payer workflows"];

/* ------------------------------------------------------------------ */
/* Variants                                                            */
/* ------------------------------------------------------------------ */

const leftParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } },
};

const rise: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
};

const maskLine: Variants = {
  hidden: { y: "110%" },
  show: { y: "0%", transition: { duration: 1, ease: EASE } },
};

const mapIn: Variants = {
  hidden: { opacity: 0, x: 48, scale: 0.95, filter: "blur(10px)" },
  show: {
    opacity: 1,
    x: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: { duration: 1.1, ease: EASE, delay: 0.3 },
  },
};

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

export function Hero() {
  const reduce = !!useReducedMotion();

  /* Pointer-driven spotlight + depth parallax */
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const glow = useSpring(0, { stiffness: 120, damping: 22 });
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });

  const px = useTransform(sx, (v) => v * 100);
  const py = useTransform(sy, (v) => v * 100);
  const spotlight = useMotionTemplate`radial-gradient(520px circle at ${px}% ${py}%, rgba(220,186,118,0.24), transparent 60%)`;

  const mapX = useTransform(sx, [0, 1], [10, -10]);
  const mapY = useTransform(sy, [0, 1], [8, -8]);
  const chipX = useTransform(sx, [0, 1], [-16, 16]);
  const chipY = useTransform(sy, [0, 1], [-12, 12]);
  const ringX = useTransform(sx, [0, 1], [14, -14]);
  const ringY = useTransform(sy, [0, 1], [14, -14]);

  const onMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    mx.set((event.clientX - rect.left) / rect.width);
    my.set((event.clientY - rect.top) / rect.height);
    glow.set(1);
  };

  const onLeave = () => {
    mx.set(0.5);
    my.set(0.5);
    glow.set(0);
  };

  return (
    <section className="relative">
      <div className="mx-auto w-full max-w-[1320px] px-4 pt-4 sm:px-6 lg:px-8">
        <motion.div
          onPointerMove={onMove}
          onPointerLeave={onLeave}
          initial={reduce ? false : { opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: EASE }}
          className="relative overflow-hidden rounded-[26px] bg-teal-950 text-canvas ring-1 ring-teal-900 sm:rounded-[34px]"
        >
          {/* ---------- Atmosphere ---------- */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_110%_at_0%_0%,rgba(220,186,118,0.22),transparent_52%),radial-gradient(80%_70%_at_100%_100%,rgba(95,167,158,0.3),transparent_60%)]"
          />

          {/* Drifting aurora */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute -left-24 -top-32 size-[460px] rounded-full bg-gold-300/35 blur-3xl"
            animate={
              reduce
                ? undefined
                : { x: [0, 90, 20, 0], y: [0, 50, 90, 0], scale: [1, 1.15, 0.95, 1] }
            }
            transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            aria-hidden
            className="pointer-events-none absolute -bottom-40 right-[-6rem] size-[520px] rounded-full bg-teal-500/35 blur-3xl"
            animate={
              reduce
                ? undefined
                : { x: [0, -80, -20, 0], y: [0, -60, -20, 0], scale: [1, 0.92, 1.12, 1] }
            }
            transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            aria-hidden
            className="pointer-events-none absolute left-[38%] top-[55%] size-[320px] rounded-full bg-clay-400/18 blur-3xl"
            animate={
              reduce
                ? undefined
                : { x: [0, 60, -40, 0], y: [0, -40, 30, 0] }
            }
            transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
          />

          {/* Grid */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.22] [background-image:linear-gradient(to_right,rgba(245,241,234,0.13)_1px,transparent_1px),linear-gradient(to_bottom,rgba(245,241,234,0.13)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_30%_20%,black,transparent_72%)]"
          />

          {/* Rings: parallax + slow rotation + a soft pulse */}
          <motion.div
            aria-hidden
            style={reduce ? undefined : { x: ringX, y: ringY }}
            className="pointer-events-none absolute -right-40 -top-40 size-[560px]"
          >
            <div className="size-full rounded-full border border-canvas/[0.12]" />
            <motion.div
              className="absolute inset-0 rounded-full border border-gold-300/30"
              animate={reduce ? undefined : { scale: [0.7, 1.05], opacity: [0.6, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeOut" }}
            />
          </motion.div>
          <motion.div
            aria-hidden
            className="pointer-events-none absolute -right-20 -top-20 size-[380px] rounded-full border border-dashed border-canvas/[0.14]"
            animate={reduce ? undefined : { rotate: 360 }}
            transition={{ duration: 140, repeat: Infinity, ease: "linear" }}
          />

          {/* Cursor spotlight */}
          {!reduce && (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{ background: spotlight, opacity: glow }}
            />
          )}

          {/* ---------- Content ---------- */}
          <motion.div
            initial={reduce ? false : "hidden"}
            animate="show"
            className="relative grid gap-12 px-6 pb-12 pt-10 sm:px-10 sm:pb-12 sm:pt-12 lg:grid-cols-[1.06fr_0.94fr] lg:items-center lg:gap-8 lg:px-14 lg:pb-8 lg:pt-6 xl:px-16 xl:pt-8"
          >
            <motion.div variants={leftParent} className="max-w-[600px]">
              <motion.p
                variants={rise}
                className="inline-flex items-center gap-2.5 rounded-full border border-canvas/25 bg-canvas/[0.09] py-1.5 pl-2.5 pr-3.5 text-[10.5px] font-semibold uppercase tracking-[0.15em] text-canvas/90 backdrop-blur-sm"
              >
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-gold-300/70 motion-reduce:hidden" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-gold-300" />
                </span>
                Texas behavioral health · revenue cycle
              </motion.p>

              <h1 className="mt-6 font-display text-[clamp(3.15rem,7.1vw,5.7rem)] font-semibold leading-[0.94] tracking-[-0.05em] text-balance text-canvas">
                <span className="block overflow-hidden pb-[0.1em] -mb-[0.1em]">
                  <motion.span variants={maskLine} className="block">
                    Make every
                  </motion.span>
                </span>
                <span className="block overflow-hidden pb-[0.2em] -mb-[0.2em] pr-[0.1em]">
                  <motion.span variants={maskLine} className="block">
                    claim{" "}
                    <em className="relative inline-block font-light italic tracking-[-0.03em] text-gold-300">
                      count.
                      <svg
                        aria-hidden
                        viewBox="0 0 170 12"
                        preserveAspectRatio="none"
                        className="absolute -bottom-[0.06em] left-0 h-[0.16em] w-full overflow-visible"
                      >
                        <motion.path
                          d="M2 8 C 40 2, 95 12, 168 4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          vectorEffect="non-scaling-stroke"
                          initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                          animate={{ pathLength: 1, opacity: 1 }}
                          transition={{ duration: 0.9, ease: EASE, delay: 1.1 }}
                        />
                      </svg>
                    </em>
                  </motion.span>
                </span>
              </h1>

              <motion.p
                variants={rise}
                className="mt-7 max-w-[470px] text-[16px] font-medium leading-7 text-canvas sm:text-[17px]"
              >
                Claims operations and payment reconciliation, in one workspace.
              </motion.p>
              <motion.p
                variants={rise}
                className="mt-2.5 max-w-[480px] text-[13.5px] leading-6 text-canvas/80"
              >
                Athon Billing helps community behavioral health organizations
                manage claims, understand denials, prepare appeals, and
                reconcile payments.
              </motion.p>

              <motion.div
                variants={rise}
                className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
              >
                {/* Primary CTA with breathing glow */}
                <motion.div
                  className="relative"
                  whileHover={reduce ? undefined : { y: -2 }}
                  whileTap={reduce ? undefined : { scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                >
                  <motion.span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 rounded-full bg-gold-300 blur-xl"
                    animate={reduce ? { opacity: 0.3 } : { opacity: [0.25, 0.6, 0.25], scale: [0.96, 1.06, 0.96] }}
                    transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                  />
                  <Link
                    href="/dashboard"
                    className="group relative inline-flex h-12 w-full items-center justify-center gap-2.5 overflow-hidden rounded-full bg-gold-300 px-6 text-[13.5px] font-semibold text-teal-950 shadow-[0_14px_30px_-14px_rgba(220,186,118,0.7)] outline-none transition-colors duration-300 hover:bg-gold-200 focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-teal-950 sm:w-auto"
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/45 opacity-0 transition-all duration-700 ease-out group-hover:left-[130%] group-hover:opacity-100 motion-reduce:hidden"
                    />
                    <PendingLinkContent
                      pending={
                        <>
                          <Loader2 aria-hidden className="size-4 animate-spin" />
                          <span aria-hidden>Opening dashboard…</span>
                          <span role="status" className="sr-only">
                            Opening the demo dashboard
                          </span>
                        </>
                      }
                    >
                      Open demo dashboard
                      <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </PendingLinkContent>
                  </Link>
                </motion.div>

                <motion.div
                  whileHover={reduce ? undefined : { y: -2 }}
                  whileTap={reduce ? undefined : { scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                >
                  <Link
                    href="#demos"
                    className="group inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full border border-canvas/30 bg-canvas/[0.07] px-6 text-[13.5px] font-medium text-canvas outline-none backdrop-blur-sm transition-colors duration-300 hover:border-gold-300/70 hover:bg-white/[0.12] hover:text-canvas focus-visible:ring-2 focus-visible:ring-gold-300 sm:w-auto"
                  >
                    <span className="relative flex size-5 items-center justify-center rounded-full bg-canvas/15 transition-colors duration-300 group-hover:bg-gold-300 group-hover:text-teal-950">
                      <span
                        aria-hidden
                        className="absolute inset-0 animate-ping rounded-full bg-canvas/25 motion-reduce:hidden"
                      />
                      <Play className="relative ml-px size-2.5 fill-current" />
                    </span>
                    Watch the demos
                  </Link>
                </motion.div>
              </motion.div>

              <motion.ul
                variants={rise}
                className="mt-8 flex flex-wrap items-center gap-2"
              >
                {TRUST.map((item) => (
                  <li
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-full border border-canvas/15 bg-canvas/[0.07] px-2.5 py-1 text-[11px] font-medium text-canvas/85"
                  >
                    <Check className="size-3 text-sage-300" />
                    {item}
                  </li>
                ))}
              </motion.ul>
            </motion.div>

            {/* Map with floating stat cards */}
            <motion.div variants={mapIn} className="relative lg:pl-2">
              <motion.div style={reduce ? undefined : { x: mapX, y: mapY }}>
                <motion.div
                  animate={reduce ? undefined : { y: [0, -7, 0] }}
                  transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                >
                  <TexasMapPanel />
                </motion.div>
              </motion.div>

              <FloatChip
                icon={Wallet}
                title="$4,982"
                note="Recoverable at risk"
                className="left-0 top-10 lg:-left-8"
                delay={1.3}
                reduce={reduce}
                style={reduce ? undefined : { x: chipX, y: chipY }}
              />
              <FloatChip
                icon={Clock}
                title="2 claims"
                note="Due inside 10 days"
                className="bottom-10 right-0 lg:-right-4"
                delay={1.55}
                reduce={reduce}
                style={reduce ? undefined : { x: chipX, y: chipY }}
                floatOffset={1.4}
              />
            </motion.div>
          </motion.div>

          {/* ---------- Payer strip ---------- */}
          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.2 }}
            className="relative border-t border-canvas/[0.14] bg-black/[0.12] py-3"
          >
            <div
              className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]"
              aria-label="Payer scenarios represented in the demo"
            >
              <motion.div
                className="flex w-max"
                animate={reduce ? undefined : { x: ["0%", "-50%"] }}
                transition={{ duration: 45, ease: "linear", repeat: Infinity }}
              >
                {[...PAYERS, ...PAYERS].map((payer, i) => (
                  <span
                    key={`${payer}-${i}`}
                    aria-hidden={i >= PAYERS.length}
                    className="flex shrink-0 items-center gap-5 pr-5 text-[11px] font-semibold text-canvas/80"
                  >
                    {payer}
                    <span className="size-1 rounded-full bg-gold-300/60" />
                  </span>
                ))}
              </motion.div>
            </div>
          </motion.div>

          <div className="relative border-t border-canvas/[0.14] bg-black/[0.1] px-6 py-2.5 sm:px-10 lg:px-14 xl:px-16">
            <div className="flex flex-col gap-3 text-[10.5px] font-semibold text-canvas/80 sm:flex-row sm:items-center sm:justify-between">
              <p>
                Built for billing specialists, revenue-cycle leads, and practice
                managers.
              </p>
              <p className="inline-flex items-center gap-2 uppercase tracking-[0.14em]">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-sage-300/70 motion-reduce:hidden" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-sage-400" />
                </span>
                Payer rules verified Dec 10, 2026
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Floating stat card                                                  */
/* ------------------------------------------------------------------ */

function FloatChip({
  icon: Icon,
  title,
  note,
  className,
  delay,
  reduce,
  style,
  floatOffset = 0,
}: {
  icon: LucideIcon;
  title: string;
  note: string;
  className: string;
  delay: number;
  reduce: boolean;
  style?: React.ComponentProps<typeof motion.div>["style"];
  floatOffset?: number;
}) {
  return (
    <motion.div
      aria-hidden
      style={style}
      className={`pointer-events-none absolute z-20 hidden sm:block ${className}`}
    >
      <motion.div
        initial={reduce ? false : { opacity: 0, scale: 0.8, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 20, delay }}
      >
        <motion.div
          animate={reduce ? undefined : { y: [0, -9, 0] }}
          transition={{
            duration: 5.5,
            repeat: Infinity,
            ease: "easeInOut",
            delay: floatOffset,
          }}
          className="flex items-center gap-3 rounded-2xl border border-canvas/20 bg-teal-900/90 px-3.5 py-2.5 shadow-[0_24px_48px_-20px_rgba(0,0,0,0.75)] backdrop-blur-md"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-gold-300 text-teal-950">
            <Icon className="size-4" />
          </span>
          <span>
            <span className="block font-display text-[18px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-gold-300">
              {title}
            </span>
            <span className="mt-1 block text-[10.5px] text-canvas/85">{note}</span>
          </span>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}