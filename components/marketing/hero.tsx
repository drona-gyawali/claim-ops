import Link from "next/link";
import { ArrowRight, Loader2, Play } from "lucide-react";
import { TexasMapPanel } from "@/components/marketing/texas-map-panel";
import { PendingLinkContent } from "@/components/marketing/pending-link-content";

export function Hero() {
  return (
    <section className="relative">
      <div className="mx-auto w-full max-w-[1320px] px-4 pt-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[26px] bg-teal-950 text-canvas ring-1 ring-teal-900/80 sm:rounded-[34px]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_110%_at_0%_0%,rgba(220,186,118,0.16),transparent_52%),radial-gradient(80%_70%_at_100%_100%,rgba(95,167,158,0.2),transparent_60%)]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.16] [background-image:linear-gradient(to_right,rgba(245,241,234,0.09)_1px,transparent_1px),linear-gradient(to_bottom,rgba(245,241,234,0.09)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_30%_20%,black,transparent_72%)]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-40 -top-40 size-[560px] rounded-full border border-canvas/[0.06]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-20 -top-20 size-[380px] rounded-full border border-canvas/[0.05]"
          />

          <div className="relative grid gap-12 px-6 pb-12 pt-10 sm:px-10 sm:pb-12 sm:pt-12 lg:grid-cols-[1.06fr_0.94fr] lg:items-center lg:gap-8 lg:px-14 lg:pb-8 lg:pt-6 xl:px-16 xl:pt-8">
            <div className="max-w-[600px]">
              <p className="inline-flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.17em] text-canvas/70">
                <span className="size-1.5 rounded-full bg-gold-300" />
                Texas behavioral health · revenue cycle
              </p>

              <h1 className="mt-6 font-display text-[clamp(3.15rem,7.1vw,5.7rem)] font-semibold leading-[0.94] tracking-[-0.05em] text-balance">
                Make every
                <br />
                claim{" "}
                <em className="font-light italic tracking-[-0.03em] text-gold-300">
                  count.
                </em>
              </h1>

              <p className="mt-6 max-w-[470px] text-[16px] font-medium leading-7 text-canvas/85 sm:text-[17px]">
                Claims operations and payment reconciliation, in one workspace.
              </p>
              <p className="mt-2.5 max-w-[480px] text-[13.5px] leading-6 text-canvas/65">
                Athon Billing helps community behavioral health organizations
                manage claims, understand denials, prepare appeals, and
                reconcile payments.
              </p>

              <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <Link
                  href="/dashboard"
                  className="group inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-gold-300 px-6 text-[13.5px] font-semibold text-teal-950 shadow-[0_14px_30px_-14px_rgba(220,186,118,0.55)] transition-all hover:bg-gold-200 hover:shadow-[0_18px_36px_-14px_rgba(220,186,118,0.6)]"
                >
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
                    <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </PendingLinkContent>
                </Link>
                <Link
                  href="#demos"
                  className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full border border-canvas/20 px-6 text-[13.5px] font-medium text-canvas/85 transition-colors hover:border-gold-300/50 hover:bg-white/[0.05] hover:text-canvas"
                >
                  <span className="flex size-5 items-center justify-center rounded-full bg-canvas/10">
                    <Play className="ml-px size-2.5 fill-current" />
                  </span>
                  Watch the demos
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 text-[10.5px] font-medium text-canvas/60">
                <span>Interactive demo</span>
                <span aria-hidden className="size-1 rounded-full bg-canvas/20" />
                <span>Sample healthcare data</span>
                <span aria-hidden className="size-1 rounded-full bg-canvas/20" />
                <span>Simulated payer workflows</span>
              </div>
            </div>

            <div className="relative lg:pl-2">
              <TexasMapPanel />
            </div>
          </div>

          <div className="relative border-t border-canvas/[0.08] px-6 py-2.5 sm:px-10 lg:px-14 xl:px-16">
            <div className="flex flex-col gap-3 text-[10px] font-medium text-canvas/60 sm:flex-row sm:items-center sm:justify-between">
              <p>
                Built for billing specialists, revenue-cycle leads, and practice
                managers.
              </p>
              <p className="uppercase tracking-[0.14em]">
                Payer rules verified Dec 10, 2026
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
