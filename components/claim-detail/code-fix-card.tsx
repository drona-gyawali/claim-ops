"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Loader2,
  ScanSearch,
  Send,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { useCodeFix } from "@/hooks/use-claim-actions";
import { cn } from "@/lib/utils";
import type { ClaimDetail, CodeFixResponse } from "@/lib/types";

const EXPIRED_HINT =
  "The deadline has passed. Confirm the facts and escalate before filing.";

const CONFIDENCE_LABELS = {
  HIGH: "High confidence",
  MEDIUM: "Medium confidence",
  LOW: "Low confidence",
} as const;

export function CodeFixCard({
  claim,
  expired,
  onPrepareAppeal,
}: {
  claim: ClaimDetail;
  expired?: boolean;
  onPrepareAppeal?: () => void;
}) {
  const { query } = useAiDetectFix(claim);
  const [fixOpen, setFixOpen] = useState(false);
  const fix = query.data?.fix;

  const isMissingInfo = claim.denialType === "MISSING_INFO";
  const title = isMissingInfo
    ? "Add the missing information"
    : "Fix the code and resubmit";
  const hint = isMissingInfo
    ? "Collect the missing details, correct the claim, then resubmit it."
    : "Confirm the correct code or modifier, apply the fix, then resubmit the corrected claim.";

  const changes: string[] = [];
  if (fix?.updatedCptModifier) {
    changes.push(`CPT modifier → ${fix.updatedCptModifier}`);
  }
  if (fix?.updatedPlaceOfService) {
    changes.push(`Place of service → ${fix.updatedPlaceOfService}`);
  }

  return (
    <>
      <section
        aria-labelledby="claim-next-step"
        className="rounded-xl border border-ink/20 bg-surface p-4"
      >
        <p className="text-[12px] font-medium text-ink-muted">Next step</p>
        <h3
          id="claim-next-step"
          className="mt-1 text-[16px] font-medium leading-6 text-ink"
        >
          {title}
        </h3>
        <p className="mt-1 text-[13px] leading-5 text-ink-muted">
          {expired ? EXPIRED_HINT : hint}
        </p>

        {query.isLoading ? (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-line bg-canvas/50 px-3 py-2.5">
            <ScanSearch className="size-4 animate-soft-pulse text-gold-700" />
            <p className="text-[12px] font-medium text-ink-muted">
              Scanning the claim for a code fix…
            </p>
            <Loader2 className="ml-auto size-3.5 animate-spin text-ink-muted" />
          </div>
        ) : fix?.isCodeFix ? (
          <div className="mt-3 rounded-lg border border-line bg-canvas/50 px-3 py-2.5">
            <p className="text-[12px] font-medium text-ink">
              Detected correction
            </p>
            <p className="mt-0.5 text-[13px] leading-5 text-ink-muted">
              {fix.fixDescription}
            </p>
            {changes.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {changes.map((change) => (
                  <span
                    key={change}
                    className="rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-[12px] font-medium text-ink-muted"
                  >
                    {change}
                  </span>
                ))}
              </div>
            )}
            <p className="mt-1.5 text-[12px] text-ink-muted">
              {CONFIDENCE_LABELS[fix.confidence]}
            </p>
          </div>
        ) : (
          <p className="mt-3 rounded-lg border border-dashed border-line px-3 py-2.5 text-[12px] leading-5 text-ink-muted">
            {isMissingInfo
              ? "No automatic fix was found. Open the correction form and add the missing details manually before resubmitting."
              : "No automatic code fix was found. Review the claim and apply a manual correction before resubmitting."}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button
            className="shadow-none hover:shadow-none"
            onClick={() => setFixOpen(true)}
          >
            <Wrench />
            Apply fix
          </Button>
          {onPrepareAppeal && (
            <Button
              variant="secondary"
              className="shadow-none hover:shadow-none"
              onClick={onPrepareAppeal}
            >
              <Send />
              Prepare appeal
            </Button>
          )}
        </div>
      </section>

      {fixOpen && (
        <FixDialog
          claim={claim}
          fix={fix}
          open={fixOpen}
          onOpenChange={setFixOpen}
        />
      )}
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
  fix: CodeFixResponse | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const codeFix = useCodeFix();
  const isMissingInfo = claim.denialType === "MISSING_INFO";
  const [correction, setCorrection] = useState(
    fix?.isCodeFix ? (fix.fixDescription ?? "") : "",
  );
  const [modifier, setModifier] = useState(
    fix?.updatedCptModifier ?? claim.cptModifier ?? "",
  );
  const [placeOfService, setPlaceOfService] = useState(
    fix?.updatedPlaceOfService ?? claim.placeOfService ?? "",
  );
  const [memberId, setMemberId] = useState(claim.memberId ?? "");
  const [phase, setPhase] = useState<"form" | "working" | "done">("form");
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const trimmedMemberId = memberId.trim();
  const memberIdChanged = trimmedMemberId !== (claim.memberId ?? "");
  const canSubmit =
    correction.trim().length >= 5 ||
    (isMissingInfo && trimmedMemberId.length > 0 && memberIdChanged);

  const submit = async () => {
    setError(null);

    // A member ID change is a complete correction on its own. Generate a
    // summary when the user did not write one so the audit log still explains
    // what changed.
    const summary =
      correction.trim() ||
      (memberIdChanged && trimmedMemberId
        ? `Member ID corrected to ${trimmedMemberId}.`
        : "");

    if (summary.length < 5) {
      setError("Describe the correction before applying it.");
      return;
    }

    setCorrection(summary);
    setPhase("working");
    setStep(1);
    try {
      await codeFix.mutateAsync({
        claimId: claim.id,
        correction: summary,
        ...(isMissingInfo
          ? {
              updatedMemberId: memberIdChanged
                ? trimmedMemberId || null
                : undefined,
            }
          : {
              updatedCptModifier: modifier.trim() || null,
              updatedPlaceOfService: placeOfService.trim() || null,
            }),
      });
      setStep(2);
      await new Promise((resolve) => setTimeout(resolve, 450));
      setPhase("done");
      toast.success("Correction applied");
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
                {phase === "done"
                  ? "Correction applied"
                  : isMissingInfo
                    ? "Add missing information"
                    : "Apply correction"}
              </DialogTitle>
              <DialogDescription>
                {phase === "done"
                  ? "The claim is corrected and ready to resubmit."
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
                <span className="relative flex size-12 items-center justify-center rounded-full bg-sage-600 text-white">
                  <CheckCircle2 className="size-6" />
                </span>
              </span>
              <p className="mt-3 text-[15px] font-medium text-ink">
                Correction accepted
              </p>
              <p className="mt-1 max-w-xs text-[13px] leading-5 text-ink-muted">
                The claim is now marked{" "}
                <span className="font-medium text-gold-800">Corrected</span>. The
                next step is to resubmit it.
              </p>
              <div className="mt-4 w-full space-y-1.5 rounded-lg border border-line bg-canvas/50 p-3 text-left">
                {isMissingInfo ? (
                  <SummaryRow
                    label="Member ID"
                    value={trimmedMemberId || "—"}
                    mono
                  />
                ) : (
                  <>
                    <SummaryRow
                      label="CPT modifier"
                      value={modifier || "—"}
                      mono
                    />
                    <SummaryRow
                      label="Place of service"
                      value={placeOfService || "—"}
                      mono
                    />
                  </>
                )}
                <SummaryRow label="Correction" value={correction} />
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <Button onClick={() => onOpenChange(false)}>Close</Button>
            </div>
          </div>
        ) : (
          <>
            <div className="max-h-[60vh] overflow-y-auto px-5 py-4 scrollbar-thin">
              {phase === "working" ? (
                <div className="space-y-2.5 py-3">
                  {["Applying correction to the claim", "Updating the claim record"].map(
                    (label, index) => {
                      const number = index + 1;
                      const complete = step > number;
                      const active = step === number;
                      return (
                        <div
                          key={label}
                          className={cn(
                            "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-[13px]",
                            complete &&
                              "border-sage-100 bg-sage-50/60 text-ink-muted",
                            active &&
                              "border-gold-200 bg-gold-50/70 font-medium text-gold-900",
                            !complete &&
                              !active &&
                              "border-line bg-canvas/50 text-ink-muted",
                          )}
                        >
                          <span
                            className={cn(
                              "flex size-5 items-center justify-center rounded-full border text-[12px] font-medium",
                              complete &&
                                "border-sage-200 bg-surface text-sage-700",
                              active &&
                                "border-gold-200 bg-surface text-gold-700",
                              !complete &&
                                !active &&
                                "border-line bg-surface text-ink-muted",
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
                    },
                  )}
                  <p className="pt-1 text-center text-[12px] text-ink-muted">
                    Mock correction workflow · no live payer is contacted
                  </p>
                </div>
              ) : (
                <>
                  {error && (
                    <div className="mb-3 rounded-lg border border-clay-200 bg-clay-50 px-3 py-2 text-[13px] text-clay-700">
                      {error}
                    </div>
                  )}
                  <div className="space-y-3">
                    {isMissingInfo && (
                      <div>
                        <Label htmlFor="memberId">Member ID</Label>
                        <Input
                          id="memberId"
                          value={memberId}
                          onChange={(event) => setMemberId(event.target.value)}
                          maxLength={50}
                          className="mt-1.5 font-mono text-[13px]"
                          placeholder="e.g. TX-123456789"
                          autoComplete="off"
                        />
                        <p className="mt-1 text-[12px] leading-4 text-ink-muted">
                          Copy the ID from the enrollment record or payer
                          portal. It is saved on the claim and written to the
                          audit log.
                        </p>
                      </div>
                    )}
                    <div>
                      <Label htmlFor="correction">Correction summary</Label>
                      <Textarea
                        id="correction"
                        value={correction}
                        onChange={(event) => setCorrection(event.target.value)}
                        maxLength={500}
                        className="mt-1.5 min-h-[90px] text-[13px]"
                        placeholder={
                          isMissingInfo
                            ? "e.g. Obtained the member ID from the enrollment record and added it to the claim."
                            : "Describe the correction applied to this claim…"
                        }
                      />
                      <p className="mt-1 flex items-center justify-between gap-3 text-[12px] text-ink-muted">
                        <span>
                          {isMissingInfo
                            ? "Optional when a member ID is entered."
                            : ""}
                        </span>
                        <span>{correction.length}/500</span>
                      </p>
                    </div>
                    {!isMissingInfo && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="modifier">CPT modifier</Label>
                          <Input
                            id="modifier"
                            value={modifier}
                            onChange={(event) => setModifier(event.target.value)}
                            maxLength={2}
                            className="mt-1.5 font-mono text-[13px]"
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
                            className="mt-1.5 font-mono text-[13px]"
                            placeholder="02"
                          />
                        </div>
                      </div>
                    )}
                    <div className="rounded-lg border border-line bg-canvas/50 px-3 py-2 text-[12px] leading-5 text-ink-muted">
                      <span className="font-medium text-ink">
                        What happens next:
                      </span>{" "}
                      {isMissingInfo
                        ? "Athon saves the member ID on the claim and marks it corrected. You then resubmit it from the next step. The change is written to the claim audit log."
                        : "Athon applies the correction and marks the claim corrected. You then resubmit it from the next step. The change is written to the claim audit log."}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-line bg-canvas/50 px-5 py-3">
              <p className="text-[12px] leading-4 text-ink-muted">
                {isMissingInfo
                  ? "Confirm the member ID against the enrollment record."
                  : "Correction is decision support. Confirm the code change."}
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
                  disabled={phase === "working" || !canSubmit}
                >
                  {phase === "working" ? (
                    <>
                      <Loader2 className="animate-spin" />
                      Applying…
                    </>
                  ) : (
                    <>
                      <Wrench />
                      Apply correction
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
    <div className="flex items-start justify-between gap-3 text-[12px]">
      <span className="shrink-0 text-ink-muted">{label}</span>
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
