"use client";

import { useState } from "react";
import Image from "next/image";
import { Play, ShieldCheck, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Demo {
  id: string;
  title: string;
  description: string;
  src: string;
  poster: string;
  duration: string;
}

const DEMOS: Demo[] = [
  {
    id: "create-claim",
    title: "Create a claim",
    description:
      "Add a claim in the admin console. The payer label and filing deadline are derived server-side.",
    src: "/Create-claim.mp4",
    poster: "/marketing/demo-create-claim.jpg",
    duration: "0:45",
  },
  {
    id: "appeal",
    title: "Prepare and submit an appeal",
    description:
      "Generate a grounded letter, review or edit it, then record the submission with a receipt and audit entry.",
    src: "/appeal-request.mp4",
    poster: "/marketing/demo-appeal.jpg",
    duration: "0:57",
  },
  {
    id: "era",
    title: "Reconcile an ERA 835 response",
    description:
      "Run a simulated payer status check and separate contractual write-offs from recoverable revenue.",
    src: "/era-response.mp4",
    poster: "/marketing/demo-era.jpg",
    duration: "0:21",
  },
];

export function DemoSection() {
  const [active, setActive] = useState<Demo | null>(null);

  return (
    <section
      id="demos"
      className="relative scroll-mt-24 overflow-hidden border-y border-line/70 bg-canvas-deep/35 py-20 sm:py-24 lg:py-28"
    >
      {/* ambient animated glow blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 top-10 size-[22rem] rounded-full bg-gold-300/20 blur-[100px] animate-[float-a_14s_ease-in-out_infinite]" />
        <div className="absolute -right-32 bottom-0 size-[26rem] rounded-full bg-teal-400/15 blur-[110px] animate-[float-b_17s_ease-in-out_infinite]" />
      </div>

      <div className="relative mx-auto w-full max-w-[1320px] px-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-700">
              <Sparkles className="size-3 animate-pulse" />
              Product demos
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.25rem,4.3vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-balance text-ink">
              See the work, not just the claims.
            </h2>
          </div>
          <p className="max-w-sm text-[13.5px] leading-6 text-ink-muted lg:pb-1.5">
            Three short recordings from the working demo.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {DEMOS.map((demo, index) => (
            <button
              key={demo.id}
              type="button"
              onClick={() => setActive(demo)}
              style={{ animationDelay: `${index * 120}ms` }}
              className="group relative animate-[rise-in_0.6s_ease-out_both] overflow-hidden rounded-2xl border border-line/90 bg-surface text-left shadow-card transition-all duration-500 hover:-translate-y-2 hover:scale-[1.015] hover:border-transparent hover:shadow-[0_20px_60px_-15px_rgba(201,162,39,0.45)]"
            >
              {/* animated gradient ring on hover */}
              <div className="pointer-events-none absolute -inset-[1px] rounded-2xl bg-[conic-gradient(from_0deg,theme(colors.gold.300),theme(colors.teal.400),theme(colors.gold.300))] opacity-0 blur-[2px] transition-opacity duration-500 group-hover:opacity-70 group-hover:animate-[spin-slow_4s_linear_infinite]" />

              <div className="relative m-[1px] rounded-2xl bg-surface">
                <div className="relative aspect-[16/10] overflow-hidden rounded-t-2xl bg-ink">
                  <Image
                    src={demo.poster}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.08]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-teal-950/80 via-teal-950/15 to-transparent transition-opacity duration-500 group-hover:from-teal-950/60" />

                  {/* shimmer sweep */}
                  <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-full" />

                  <span className="absolute left-4 top-4 rounded-full bg-ink/60 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-canvas/80 backdrop-blur transition-colors duration-300 group-hover:bg-gold-300/90 group-hover:text-teal-950">
                    Demo {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="absolute right-4 top-4 rounded-full bg-ink/60 px-2 py-1 text-[9px] font-semibold tabular-nums text-canvas/75 backdrop-blur">
                    {demo.duration}
                  </span>

                  <span className="absolute bottom-4 left-4 flex items-center gap-2.5">
                    <span className="relative flex size-10 items-center justify-center rounded-full bg-gold-300 text-teal-950 shadow-lg shadow-teal-950/25 transition-transform duration-300 group-hover:scale-[1.2] group-hover:rotate-12">
                      <span className="absolute inset-0 rounded-full bg-gold-300/70 opacity-0 group-hover:animate-ping group-hover:opacity-100" />
                      <Play className="relative ml-0.5 size-4 fill-current" />
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-canvas/85 transition-transform duration-300 group-hover:translate-x-0.5">
                      Play demo
                    </span>
                  </span>
                </div>

                <div className="p-5">
                  <h3 className="font-display text-[21px] font-semibold leading-tight tracking-[-0.025em] text-ink transition-colors duration-300 group-hover:text-gold-700">
                    {demo.title}
                  </h3>
                  <p className="mt-2 text-[11.5px] leading-5 text-ink-muted">
                    {demo.description}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-gold-200/80 bg-gold-50/55 px-5 py-4 sm:flex-row sm:items-center">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gold-100 text-gold-800">
            <ShieldCheck className="size-4" />
          </span>
          <p className="text-[11px] leading-5 text-ink-muted">
            <span className="font-semibold text-ink">Demo boundaries.</span>{" "}
            Claims are synthetic. Payer responses, appeal receipts, and payment
            traces are simulated locally. No live payer, clearinghouse, or bank
            is contacted. Do not use real PHI.
          </p>
        </div>
      </div>

      <Dialog
        open={Boolean(active)}
        onOpenChange={(open) => {
          if (!open) setActive(null);
        }}
      >
        <DialogContent className="max-w-4xl overflow-hidden">
          {active && (
            <>
              <DialogHeader className="border-b border-line px-5 py-4 pr-14 sm:px-6">
                <DialogTitle className="font-display text-[22px] font-semibold tracking-[-0.02em]">
                  {active.title}
                </DialogTitle>
                <DialogDescription>{active.description}</DialogDescription>
              </DialogHeader>
              <div className="bg-ink">
                <video
                  key={active.id}
                  className="aspect-video w-full animate-[fade-scale-in_0.35s_ease-out]"
                  controls
                  autoPlay
                  playsInline
                  preload="auto"
                  poster={active.poster}
                >
                  <source src={active.src} type="video/mp4" />
                  Your browser does not support embedded video playback.
                </video>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-line bg-canvas/60 px-5 py-3 text-[9.5px] text-ink-muted/65 sm:px-6">
                <span>Recorded from the local demo · synthetic data</span>
                <span className="font-semibold text-ink-muted">{active.duration}</span>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <style jsx global>{`
        @keyframes rise-in {
          from {
            opacity: 0;
            transform: translateY(24px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes float-a {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(30px, 20px) scale(1.08); }
        }
        @keyframes float-b {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(-25px, -15px) scale(1.1); }
        }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes fade-scale-in {
          from { opacity: 0; transform: scale(0.97); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </section>
  );
}