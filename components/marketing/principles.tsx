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
    <section className="pb-20 sm:pb-24 lg:pb-28">
      <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-6 lg:px-8">
        <div className="rounded-[26px] border border-line/90 bg-surface p-6 shadow-card sm:p-8 lg:p-10">
          <div className="grid gap-8 lg:grid-cols-[0.72fr_1.28fr] lg:gap-12">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-700">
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

            <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {PRINCIPLES.map((principle) => {
                const Icon = principle.icon;
                return (
                  <div key={principle.title} className="flex gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-canvas-deep/60 text-gold-800">
                      <Icon className="size-3.5" strokeWidth={1.8} />
                    </span>
                    <div>
                      <p className="text-[12.5px] font-semibold text-ink">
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
    </section>
  );
}
