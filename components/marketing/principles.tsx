"use client"
import {
  BadgeCheck,
  Clock3,
  Scale,
  ScrollText,
  type LucideIcon,
} from "lucide-react";

const PRINCIPLES: Array<{
  title: string;
  body: string;
  icon: LucideIcon;
}> = [
  {
    title: "Deadline-first triage",
    body: "The queue opens on the earliest filing, correction, or appeal clock — not the newest claim.",
    icon: Clock3,
  },
  {
    title: "Payer-specific rules",
    body: "Filing, corrected-claim, appeal, and prior-auth rules live beside the claim.",
    icon: BadgeCheck,
  },
  {
    title: "Recoverable, not billed",
    body: "Contractual write-offs and patient responsibility never count as at risk.",
    icon: Scale,
  },
  {
    title: "Auditable by default",
    body: "Every status change, correction, appeal, and review writes an actor and timestamp.",
    icon: ScrollText,
  },
];

export function Principles() {
  return (
    <section className="relative overflow-hidden pb-20 sm:pb-24 lg:pb-28">
      {/* soft ambient glow, matches demo section language */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 flex justify-center">
        <div className="size-[28rem] rounded-full bg-gold-300/10 blur-[120px]" />
      </div>

      <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-6 lg:px-8">
        <div className="group/card relative overflow-hidden rounded-[26px] border border-line/90 bg-surface p-6 shadow-card transition-shadow duration-500 hover:shadow-[0_30px_80px_-30px_rgba(201,162,39,0.35)] sm:p-8 lg:p-10">
          {/* faint corner accent */}
          <div className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-gradient-to-br from-gold-200/25 to-transparent blur-2xl" />

          <div className="relative grid gap-9 lg:grid-cols-[0.72fr_1.28fr] lg:gap-12">
            <div>
              <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-700">
                <span className="h-px w-5 bg-gold-400/70" />
                Built in
              </p>
              <h2 className="mt-3.5 font-display text-[clamp(1.9rem,3vw,2.6rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-balance text-ink">
                Billing judgment,
                <br className="hidden lg:block" /> not guesswork.
              </h2>
              <p className="mt-3 max-w-xs text-[12.5px] leading-[1.65] text-ink-muted">
                The product decisions behind the queue, the payer rules, and
                the at-risk total.
              </p>
            </div>

            <div className="grid gap-x-8 gap-y-0 sm:grid-cols-2">
              {PRINCIPLES.map((principle, index) => {
                const Icon = principle.icon;
                return (
                  <div
                    key={principle.title}
                    style={{ animationDelay: `${index * 90}ms` }}
                    className="group relative flex animate-[fade-up_0.5s_ease-out_both] gap-4 border-t border-line/70 py-5 transition-colors duration-300 first:border-t-0 sm:nth-[2]:border-t-0 sm:[&:nth-child(2)]:border-t-0"
                  >
                    <span className="relative mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-canvas-deep/60 text-gold-800 transition-all duration-300 group-hover:scale-110 group-hover:bg-gold-300 group-hover:text-teal-950 group-hover:shadow-lg group-hover:shadow-gold-300/30">
                      <Icon className="size-4" strokeWidth={1.8} />
                      <span className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-surface text-[8px] font-bold text-ink-muted ring-1 ring-line/80 transition-colors duration-300 group-hover:ring-gold-300">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </span>
                    <div>
                      <p className="text-[12.5px] font-semibold text-ink transition-colors duration-300 group-hover:text-gold-700">
                        {principle.title}
                      </p>
                      <p className="mt-1 text-[11px] leading-[1.65] text-ink-muted">
                        {principle.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes fade-up {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </section>
  );
}