"use client";

import { useState } from "react";
import Image from "next/image";
import { Play, ShieldCheck } from "lucide-react";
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
      className="scroll-mt-24 border-y border-line/70 bg-canvas-deep/35 py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-700">
              Product demos
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.25rem,4.3vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-balance text-ink">
              See the work, not just the claims.
            </h2>
          </div>
          <p className="max-w-sm text-[13.5px] leading-6 text-ink-muted lg:pb-1.5">
            Three short recordings from the working demo. Click to play — nothing
            autoplays on the page.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {DEMOS.map((demo, index) => (
            <button
              key={demo.id}
              type="button"
              onClick={() => setActive(demo)}
              className="group overflow-hidden rounded-2xl border border-line/90 bg-surface text-left shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-card-hover"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-ink">
                <Image
                  src={demo.poster}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.035]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-teal-950/75 via-teal-950/10 to-transparent" />

                <span className="absolute left-4 top-4 rounded-full bg-ink/60 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-canvas/80 backdrop-blur">
                  Demo {String(index + 1).padStart(2, "0")}
                </span>
                <span className="absolute right-4 top-4 rounded-full bg-ink/60 px-2 py-1 text-[9px] font-semibold tabular-nums text-canvas/75 backdrop-blur">
                  {demo.duration}
                </span>

                <span className="absolute bottom-4 left-4 flex items-center gap-2.5">
                  <span className="flex size-10 items-center justify-center rounded-full bg-gold-300 text-teal-950 shadow-lg shadow-teal-950/25 transition-transform duration-200 group-hover:scale-110">
                    <Play className="ml-0.5 size-4 fill-current" />
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-canvas/85">
                    Play demo
                  </span>
                </span>
              </div>

              <div className="p-5">
                <h3 className="font-display text-[21px] font-semibold leading-tight tracking-[-0.025em] text-ink">
                  {demo.title}
                </h3>
                <p className="mt-2 text-[11.5px] leading-5 text-ink-muted">
                  {demo.description}
                </p>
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
        <DialogContent className="max-w-4xl">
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
                  className="aspect-video w-full"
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
    </section>
  );
}
