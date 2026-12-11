import Link from "next/link";
import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";

const ENTRY_POINTS = [
  {
    label: "Claims dashboard",
    detail: "Work the deadline-ranked queue and open any claim.",
    href: "/dashboard",
  },
  {
    label: "Admin console",
    detail: "Create a claim, run an ERA 835 check, or record a decision.",
    href: "/admin",
  },
  {
    label: "Documentation",
    detail: "Product, architecture, workflows, and local setup.",
    href: "/docs",
  },
];

export function FinalCta() {
  return (
    <section id="contact" className="scroll-mt-24 pb-16 sm:pb-20">
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[26px] bg-teal-950 px-6 py-12 text-canvas ring-1 ring-teal-900 sm:rounded-[34px] sm:px-10 sm:py-14 lg:px-14 lg:py-16">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(100%_130%_at_0%_0%,rgba(220,186,118,0.16),transparent_55%),radial-gradient(80%_90%_at_100%_100%,rgba(95,167,158,0.18),transparent_60%)]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-36 -right-24 size-[420px] rounded-full border border-canvas/[0.06]"
          />

          <div className="relative grid gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-16">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-canvas/15 bg-canvas/[0.04] px-3 py-1.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-canvas/55">
                <span className="size-1.5 rounded-full bg-gold-300" />
                Working demo · no login
              </p>
              <h2 className="mt-6 font-display text-[clamp(2.4rem,5vw,4rem)] font-semibold leading-[0.98] tracking-[-0.045em] text-balance">
                See what needs
                <br />
                attention{" "}
                <em className="font-light italic text-gold-300">first.</em>
              </h2>
              <p className="mt-5 max-w-md text-[13.5px] leading-6 text-canvas/65">
                Open the claims dashboard or step into the admin console. Every
                workflow is wired to the same synthetic, locally simulated data.
              </p>

              <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <Link
                  href="/dashboard"
                  className="group inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-gold-300 px-6 text-[13px] font-semibold text-teal-950 transition-colors hover:bg-gold-200"
                >
                  Open demo dashboard
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/admin"
                  className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full border border-canvas/20 px-6 text-[13px] font-medium text-canvas/85 transition-colors hover:border-gold-300/50 hover:bg-white/[0.05] hover:text-canvas"
                >
                  Try the admin console
                  <ArrowUpRight className="size-3.5 text-gold-300" />
                </Link>
              </div>

              <p className="mt-6 inline-flex items-center gap-2 text-[10px] text-canvas/55">
                <ShieldCheck className="size-3.5 text-sage-300" />
                Decision support only. Synthetic claims. Not for PHI.
              </p>
            </div>

            <div className="rounded-2xl border border-canvas/12 bg-canvas/[0.045] p-5 sm:p-6">
              <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-canvas/55">
                Start in the workspace
              </p>
              <div className="mt-2 divide-y divide-canvas/10">
                {ENTRY_POINTS.map((entry, index) => (
                  <Link
                    key={entry.label}
                    href={entry.href}
                    className="group flex items-start gap-3.5 py-3.5 first:pt-2 last:pb-1"
                  >
                    <span className="mt-0.5 font-display text-[11px] font-semibold text-gold-300/70">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-3">
                        <span className="text-[12.5px] font-semibold text-canvas/90 transition-colors group-hover:text-canvas">
                          {entry.label}
                        </span>
                        <ArrowUpRight className="size-3.5 shrink-0 text-canvas/25 transition-all group-hover:text-gold-300" />
                      </span>
                      <span className="mt-0.5 block text-[10px] leading-4 text-canvas/55">
                        {entry.detail}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
