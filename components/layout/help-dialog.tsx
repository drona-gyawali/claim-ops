"use client";

import {
  ArrowUpRight,
  BadgeCheck,
  Clock3,
  FileCheck2,
  HelpCircle,
  RefreshCcw,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface HelpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function HelpDialog({ open, onOpenChange }: HelpDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader className="border-b border-line px-6 pb-4 pt-6">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-gold-50 text-gold-700 ring-1 ring-inset ring-gold-200">
              <HelpCircle className="size-4" />
            </span>
            <div>
              <DialogTitle>Playbook</DialogTitle>
              <DialogDescription>
                How the queue, deadlines, and appeals work.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="overflow-y-auto px-6 py-5 scrollbar-thin">
          <Tabs defaultValue="queue">
            <TabsList className="w-full">
              <TabsTrigger value="queue">Queue</TabsTrigger>
              <TabsTrigger value="deadlines">Deadlines</TabsTrigger>
              <TabsTrigger value="appeals">Appeals</TabsTrigger>
            </TabsList>

            <TabsContent value="queue" className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <StepCard
                  step="01"
                  icon={Clock3}
                  title="Review"
                  body="Work the earliest deadline first. Urgent claims are highlighted in the queue."
                />
                <StepCard
                  step="02"
                  icon={BadgeCheck}
                  title="Open a claim"
                  body="Status, payer rule, deadline, and the next best action are on one card."
                />
                <StepCard
                  step="03"
                  icon={ArrowUpRight}
                  title="Act"
                  body="Submit an appeal, fix a code, resubmit, or check the payer — in one place."
                />
              </div>
              <div className="rounded-xl border border-line bg-canvas-deep/35 p-4 text-[11.5px] leading-5 text-ink-muted">
                <p className="font-semibold text-ink">Decision support</p>
                <p className="mt-1">
                  Denial analysis and appeal letters are grounded in the claim
                  record. Verify payer policy and clinical documentation before
                  anything is submitted.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="deadlines" className="space-y-3">
              <div className="overflow-hidden rounded-xl border border-line bg-surface">
                <UrgencyRow
                  dot="bg-clay-500"
                  label="Act today"
                  window="0–10 days"
                  body="Earliest applicable deadline is inside 10 calendar days."
                />
                <UrgencyRow
                  dot="bg-gold-500"
                  label="Act soon"
                  window="11–20 days"
                  body="Enough time to gather records and prepare a clean appeal."
                />
                <UrgencyRow
                  dot="bg-sage-500"
                  label="On track"
                  window="21+ days"
                  body="Healthy runway. Monitor the payer response."
                />
                <UrgencyRow
                  dot="bg-ink-muted/40"
                  label="Expired"
                  window="Past deadline"
                  body="The window has closed. Escalate; revenue is at risk."
                />
              </div>
              <p className="rounded-xl border border-dashed border-line px-4 py-3 text-[11px] leading-5 text-ink-muted">
                Urgency uses the earliest deadline for the current status. Pending
                claims use the filing clock; denied claims use the appeal and
                correction clocks. Terminal claims show no clock.
              </p>
            </TabsContent>

            <TabsContent value="appeals" className="space-y-3">
              <div className="rounded-xl border border-line bg-surface p-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-canvas-deep/60 text-ink-muted">
                    <Workflow className="size-4" />
                  </span>
                  <div>
                    <p className="text-[12.5px] font-semibold text-ink">
                      ERA 835 status check
                    </p>
                    <p className="text-[10.5px] text-ink-muted">
                      Pending and resubmitted claims
                    </p>
                  </div>
                </div>
                <p className="mt-2.5 text-[11.5px] leading-5 text-ink-muted">
                  Runs a simulated electronic remittance response, then updates the
                  claim, totals, and audit log with the payer&apos;s decision.
                </p>
              </div>

              <div className="rounded-xl border border-line bg-surface p-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-gold-50 text-gold-700 ring-1 ring-inset ring-gold-200">
                    <FileCheck2 className="size-4" />
                  </span>
                  <div>
                    <p className="text-[12.5px] font-semibold text-ink">
                      In-app appeal
                    </p>
                    <p className="text-[10.5px] text-ink-muted">
                      No portal redirects
                    </p>
                  </div>
                </div>
                <p className="mt-2.5 text-[11.5px] leading-5 text-ink-muted">
                  Generate the letter, review or edit it, and submit through the
                  Athon gateway. The claim moves to Appeal in progress with a
                  receipt and audit entry.
                </p>
              </div>

              <p className="rounded-xl border border-dashed border-line px-4 py-3 text-[11px] leading-5 text-ink-muted">
                <span className="font-semibold text-ink">Demo note:</span> payer
                responses and receipts are generated locally. Official payer
                references are for verification only.
              </p>
            </TabsContent>
          </Tabs>
        </div>

        <div className="flex items-center justify-between border-t border-line bg-canvas-deep/35 px-6 py-3">
          <p className="text-[10px] text-ink-muted/70">
            Payer rules verified Nov 30, 2026
          </p>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-ink-muted">
            <ShieldCheck className="size-3 text-sage-600" />
            Decision support only
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function StepCard({
  step,
  icon: Icon,
  title,
  body,
}: {
  step: string;
  icon: typeof Clock3;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3.5">
      <div className="flex items-center justify-between">
        <span className="flex size-7 items-center justify-center rounded-lg bg-canvas-deep/60 text-ink-muted">
          <Icon className="size-3.5" />
        </span>
        <span className="text-[10px] font-semibold tracking-[0.1em] text-ink-muted/40">
          {step}
        </span>
      </div>
      <p className="mt-2.5 text-[12px] font-semibold text-ink">{title}</p>
      <p className="mt-1 text-[10.5px] leading-4 text-ink-muted">{body}</p>
    </div>
  );
}

function UrgencyRow({
  dot,
  label,
  window,
  body,
}: {
  dot: string;
  label: string;
  window: string;
  body: string;
}) {
  return (
    <div className="flex gap-3 border-b border-line/70 p-3.5 last:border-0">
      <span className={`mt-1.5 size-1.5 shrink-0 rounded-full ${dot}`} />
      <div>
        <div className="flex items-center gap-2">
          <p className="text-[11.5px] font-semibold text-ink">{label}</p>
          <span className="rounded-full bg-canvas-deep/60 px-1.5 py-0.5 text-[9.5px] font-medium text-ink-muted">
            {window}
          </span>
        </div>
        <p className="mt-0.5 text-[10.5px] leading-4 text-ink-muted">{body}</p>
      </div>
    </div>
  );
}
