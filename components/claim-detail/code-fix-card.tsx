"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  ScanSearch,
  Sparkles,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAiDetectFix } from "@/hooks/use-ai";
import { useCodeFix, useResubmitClaim } from "@/hooks/use-claim-actions";
import { cn } from "@/lib/utils";
import type { ClaimDetail, CodeFixResponse } from "@/lib/types";

const CONFIDENCE_STYLES = {
  HIGH: "border-sage-200 bg-sage-50 text-sage-700",
  MEDIUM: "border-gold-200 bg-gold-50 text-gold-700",
  LOW: "border-line bg-canvas-deep/40 text-ink-muted",
} as const;

export function CodeFixCard({ claim }: { claim: ClaimDetail }) {
  const { query } = useAiDetectFix(claim);
  const [fixOpen, setFixOpen] = useState(false);
  const fix = query.data?.fix;

  if (claim.status !== "DENIED") return null;

  if (query.isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-line bg-canvas-deep/40 px-3 py-2.5">
        <ScanSearch className="size-3.5 animate-soft-pulse text-gold-700" />
        <p className="text-[10.5px] font-medium text-ink-muted">
          Scanning for an automatic code fix…
        </p>
        <Loader2 className="ml-auto size-3 animate-spin text-ink-muted/45" />
      </div>
    );
  }

  if (!fix?.isCodeFix) {
    if (claim.denialType === "CODING_ERROR" && claim.status === "DENIED") {
      return (
        <p className="rounded-lg border border-dashed border-line px-3 py-2 text-[10.5px] leading-4 text-ink-muted">
          No automatic code fix was found. Review the clinical note and payer
          policy before preparing an appeal.
        </p>
      );
    }
    return null;
  }

  const changes: string[] = [];
  if (fix.updatedCptModifier) {
    changes.push(`CPT modifier → ${fix.updatedCptModifier}`);
  }
  if (fix.updatedPlaceOfService) {
    changes.push(`Place of service → ${fix.updatedPlaceOfService}`);
  }

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-gold-200/80 bg-gold-50/45">
        <div className="flex items-start gap-2.5 p-3.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-ink text-gold-300">
            <Wrench className="size-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-[11.5px] font-semibold text-ink">
                Code fix detected
              </p>
              <Badge
                variant="outline"
                className={cn(
                  "px-1.5 py-0 text-[9px] uppercase tracking-[0.06em]",
                  CONFIDENCE_STYLES[fix.confidence],
                )}
              >
                {fix.confidence} confidence
              </Badge>
            </div>
            <p className="mt-1 text-[10.5px] leading-4 text-ink-muted">
              {fix.fixDescription}
            </p>
            {changes.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {changes.map((change) => (
                  <span
                    key={change}
                    className="rounded-md border border-gold-200/70 bg-surface px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-gold-700"
                  >
                    {change}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="text-[9px] text-ink-muted/70">
                Fix the code before filing an appeal.
              </span>
              <Button size="xs" onClick={() => setFixOpen(true)}>
                <Sparkles className="size-3" />
                Fix & resubmit
                <ArrowRight className="size-3" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <FixDialog
        claim={claim}
        fix={fix}
        open={fixOpen}
        onOpenChange={setFixOpen}
      />
    </>
  );
}

function FixDialog({
  claim,
  fix,
  open,
  onOpenChange,
}: {
  claim: ClaimDetail;
  fix: CodeFixResponse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const codeFix = useCodeFix();
  const resubmit = useResubmitClaim();
  const [correction, setCorrection] = useState(fix.fixDescription);
  const [modifier, setModifier] = useState(
    fix.updatedCptModifier ?? claim.cptModifier ?? "",
  );
  const [placeOfService, setPlaceOfService] = useState(
    fix.updatedPlaceOfService ?? claim.placeOfService ?? "",
  );
  const [phase, setPhase] = useState<"form" | "working" | "done">("form");
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setPhase("working");
    setStep(1);
    try {
      await codeFix.mutateAsync({
        claimId: claim.id,
        correction: correction.trim(),
        updatedCptModifier: modifier.trim() || null,
        updatedPlaceOfService: placeOfService.trim() || null,
      });
      setStep(2);
      await new Promise((resolve) => setTimeout(resolve, 550));
      setStep(3);
      await resubmit.mutateAsync({
        claimId: claim.id,
        note: `Corrected claim resubmitted via Athon. Correction: ${correction.trim()}`,
      });
      await new Promise((resolve) => setTimeout(resolve, 450));
      setPhase("done");
      toast.success("Corrected claim resubmitted");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "The correction failed.",
      );
      setPhase("form");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg gap-0 p-0">
        <DialogHeader className="border-b border-line px-5 py-4 pr-14">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-ink text-gold-300">
              {phase === "done" ? (
                <CheckCircle2 className="size-5" />
              ) : (
                <Wrench className="size-5" />
              )}
            </span>
            <div>
              <DialogTitle>
                {phase === "done" ? "Claim corrected & resubmitted" : "Fix & resubmit claim"}
              </DialogTitle>
              <DialogDescription>
                {phase === "done"
                  ? "The payer will adjudicate the corrected claim."
                  : `Claim #${claim.id.slice(0, 8).toUpperCase()} · ${claim.patientName}`}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {phase === "done" ? (
          <div className="px-5 py-6">
            <div className="animate-pop-in flex flex-col items-center text-center">
              <span className="relative flex size-14 items-center justify-center">
                <span className="absolute inset-0 animate-ring-pulse rounded-full bg-sage-400/30" />
                <span className="relative flex size-12 items-center justify-center rounded-full bg-sage-600 text-white shadow-lg shadow-sage-600/20">
                  <CheckCircle2 className="size-6" />
                </span>
              </span>
              <p className="mt-3 text-[15px] font-semibold text-ink">
                Correction accepted
              </p>
              <p className="mt-1 max-w-xs text-[11.5px] leading-5 text-ink-muted">
                The corrected claim is now marked{" "}
                <span className="font-semibold text-sage-700">Resubmitted</span>.
                Check the ERA response again in a few days.
              </p>
              <div className="mt-4 w-full space-y-1.5 rounded-lg border border-line bg-canvas-deep/40 p-3 text-left">
                <SummaryRow label="CPT modifier" value={modifier || "—"} mono />
                <SummaryRow
                  label="Place of service"
                  value={placeOfService || "—"}
                  mono
                />
                <SummaryRow label="Correction" value={correction} />
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </div>
          </div>
        ) : (
          <>
            <div className="max-h-[60vh] overflow-y-auto px-5 py-4 scrollbar-thin">
              {phase === "working" ? (
                <div className="space-y-2.5 py-3">
                  {[
                    "Applying correction to the claim",
                    "Rebuilding the corrected claim payload",
                    "Resubmitting to the payer",
                  ].map((label, index) => {
                    const number = index + 1;
                    const complete = step > number;
                    const active = step === number;
                    return (
                      <div
                        key={label}
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-[11.5px]",
                          complete &&
                            "border-sage-100 bg-sage-50/60 text-ink-muted",
                          active &&
                            "border-gold-200 bg-gold-50/70 font-medium text-gold-900",
                          !complete &&
                            !active &&
                            "border-line bg-canvas-deep/40 text-ink-muted/70",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-5 items-center justify-center rounded-full border text-[9px] font-bold",
                            complete &&
                              "border-sage-200 bg-surface text-sage-700",
                            active &&
                              "border-gold-200 bg-surface text-gold-700",
                            !complete &&
                              !active &&
                              "border-line bg-surface text-ink-muted/45",
                          )}
                        >
                          {complete ? (
                            <CheckCircle2 className="size-3" />
                          ) : active ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            number
                          )}
                        </span>
                        {label}
                      </div>
                    );
                  })}
                  <p className="pt-1 text-center text-[10px] text-ink-muted/70">
                    Mock correction workflow · no live payer is contacted
                  </p>
                </div>
              ) : (
                <>
                  {error && (
                    <div className="mb-3 rounded-lg border border-clay-200 bg-clay-50 px-3 py-2 text-[11px] text-clay-700">
                      {error}
                    </div>
                  )}
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="correction">Correction summary</Label>
                      <Textarea
                        id="correction"
                        value={correction}
                        onChange={(event) => setCorrection(event.target.value)}
                        maxLength={500}
                        className="mt-1.5 min-h-[90px]"
                        placeholder="Describe the correction applied to this claim…"
                      />
                      <p className="mt-1 text-right text-[9.5px] text-ink-muted/70">
                        {correction.length}/500
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="modifier">CPT modifier</Label>
                        <Input
                          id="modifier"
                          value={modifier}
                          onChange={(event) => setModifier(event.target.value)}
                          maxLength={2}
                          className="mt-1.5 font-mono"
                          placeholder="e.g. 95"
                        />
                      </div>
                      <div>
                        <Label htmlFor="pos">Place of service</Label>
                        <Input
                          id="pos"
                          value={placeOfService}
                          onChange={(event) =>
                            setPlaceOfService(event.target.value)
                          }
                          maxLength={2}
                          className="mt-1.5 font-mono"
                          placeholder="02"
                        />
                      </div>
                    </div>
                    <div className="rounded-lg border border-line bg-canvas-deep/40 px-3 py-2 text-[10px] leading-4 text-ink-muted">
                      <span className="font-semibold text-ink">
                        What happens next:
                      </span>{" "}
                      Athon applies the correction, marks the claim corrected,
                      then resubmits it. The action is written to the claim audit
                      log.
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-line bg-canvas-deep/40 px-5 py-3">
              <p className="text-[10px] text-ink-muted/70">
                Correction is decision support. Confirm the code change.
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenChange(false)}
                  disabled={phase === "working"}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={submit}
                  disabled={phase === "working" || correction.trim().length < 5}
                >
                  {phase === "working" ? (
                    <>
                      <Loader2 className="animate-spin" />
                      Applying…
                    </>
                  ) : (
                    <>
                      <Wrench />
                      Apply fix & resubmit
                    </>
                  )}
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function SummaryRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 text-[10.5px]">
      <span className="shrink-0 text-ink-muted/70">{label}</span>
      <span
        className={cn(
          "truncate text-right font-medium text-ink",
          mono && "font-mono",
        )}
      >
        {value}
      </span>
    </div>
  );
}
