"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock3,
  Download,
  FileCheck2,
  FileText,
  Loader2,
  Lock,
  Pencil,
  RefreshCcw,
  Send,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { AiProvenance } from "@/components/ai/ai-provenance";
import { useAiLetter } from "@/hooks/use-ai";
import { useAppealSubmission } from "@/hooks/use-claim-actions";
import {
  downloadAppealLetterPdf,
  downloadAppealReceiptPdf,
} from "@/lib/letter-pdf";
import {
  generateAppealReference,
  generatePayerAckReference,
} from "@/lib/era-reference";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatDaysLabel,
  formatDaysLeft,
  getUrgencyFromDays,
  shortId,
} from "@/lib/formatters";
import { INSURER_SHORT_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ClaimDetail } from "@/lib/types";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const URGENCY_PILL = {
  EXPIRED: "border-clay-200 bg-clay-50 text-clay-700",
  RED: "border-clay-200 bg-clay-50 text-clay-700",
  YELLOW: "border-gold-200 bg-gold-50 text-gold-700",
  GREEN: "border-sage-200 bg-sage-50 text-sage-700",
} as const;

interface AppealDialogProps {
  claim: ClaimDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Phase = "review" | "submitting" | "submitted";

interface SubmissionResult {
  appealReference: string;
  payerAck: string;
  submittedAt: Date;
  warning?: string;
}

export function AppealDialog({ claim, open, onOpenChange }: AppealDialogProps) {
  const letterQuery = useAiLetter(claim.id, open);
  const appeal = useAppealSubmission();

  const [phase, setPhase] = useState<Phase>("review");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<SubmissionResult | null>(null);

  useEffect(() => {
    if (!open) return;
    setPhase("review");
    setEditing(false);
    setDraft("");
    setNote("");
    setError(null);
    setStep(0);
    setResult(null);
  }, [open, claim.id]);

  const letter = editing ? draft : (letterQuery.data?.letter ?? "");
  const payerShort =
    INSURER_SHORT_LABELS[claim.insurer] ?? claim.insurerLabel;
  const appealDays = claim.appealDeadline
    ? formatDaysLeft(claim.appealDeadline)
    : null;
  const urgency =
    appealDays === null ? null : getUrgencyFromDays(appealDays);

  const copyLetter = async () => {
    try {
      await navigator.clipboard.writeText(letter);
      toast.success("Appeal letter copied");
    } catch {
      toast.error("Clipboard is unavailable");
    }
  };

  const downloadLetter = () => {
    if (!letter) return;
    downloadAppealLetterPdf(claim, letter);
    toast.success("Appeal letter downloaded");
  };

  const startEditing = () => {
    setDraft(letterQuery.data?.letter ?? "");
    setEditing(true);
  };

  const submit = async () => {
    if (!letter) return;
    setError(null);
    setPhase("submitting");
    setStep(0);
    const appealReference = generateAppealReference(claim.insurer);

    try {
      await sleep(650);
      setStep(1);
      await sleep(800);
      setStep(2);
      await sleep(700);
      setStep(3);
      await sleep(950);
      setStep(4);

      const submissionNote = [
        `Appeal submitted in-app via Athon secure gateway. Reference ${appealReference}.`,
        `Letter addressed to ${claim.insurerLabel} Appeals Department.`,
        note.trim(),
      ]
        .filter(Boolean)
        .join(" ")
        .slice(0, 1000);

      const response = await appeal.mutateAsync({
        claimId: claim.id,
        note: submissionNote,
      });

      await sleep(650);
      setStep(5);
      await sleep(550);

      setResult({
        appealReference,
        payerAck: generatePayerAckReference(claim.insurer),
        submittedAt: new Date(),
        warning: response.warning,
      });
      setPhase("submitted");
      toast.success("Appeal submitted to payer");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The appeal could not be submitted.",
      );
      setPhase("review");
      setStep(0);
    }
  };

  const submissionSteps = [
    "Building appeal packet",
    "Attaching claim and clinical documentation",
    "Applying provider signature",
    `Transmitting to ${claim.insurerLabel}`,
    "Awaiting payer acknowledgement",
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose={phase === "submitting"}
        className="h-[88vh] w-[calc(100%-3rem)] max-w-[1060px] gap-0 overflow-hidden p-0"
        onEscapeKeyDown={(event) => {
          if (phase === "submitting") event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (phase === "submitting") event.preventDefault();
        }}
      >
        <DialogHeader className="shrink-0 border-b border-line px-5 py-4 pr-14">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-ink text-gold-300">
              <FileCheck2 className="size-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle>Appeal packet</DialogTitle>
                <Badge variant="gold" className="text-[9px] uppercase tracking-[0.08em]">
                  In-app submission
                </Badge>
              </div>
              <DialogDescription>
                Claim #{shortId(claim.id)} · {claim.patientName} ·{" "}
                {claim.insurerLabel}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {phase === "submitting" ? (
          <SubmissionProgress
            claim={claim}
            step={step}
            steps={submissionSteps}
          />
        ) : phase === "submitted" && result ? (
          <SubmittedView
            claim={claim}
            result={result}
            letter={letter}
            onDone={() => onOpenChange(false)}
          />
        ) : (
          <>
            <div className="grid min-h-0 flex-1 md:grid-cols-[286px_1fr]">
              <aside className="hidden min-h-0 flex-col overflow-y-auto border-r border-line bg-canvas-deep/40 p-4 scrollbar-thin md:flex">
                <div className="rounded-xl border border-line bg-surface p-3.5 shadow-sm">
                  <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-ink-muted/70">
                    Claim snapshot
                  </p>
                  <p className="mt-2 text-[13px] font-semibold text-ink">
                    {claim.patientName}
                  </p>
                  <p className="text-[10.5px] text-ink-muted">
                    {claim.insurerLabel}
                  </p>
                  <div className="mt-3 space-y-1.5 border-t border-line pt-2.5">
                    <SidebarRow
                      label="Service date"
                      value={formatDate(claim.serviceDate)}
                    />
                    <SidebarRow
                      label="Billed"
                      value={formatCurrency(claim.amountBilled)}
                    />
                    <SidebarRow label="Denial" value={claim.denialCode ?? "—"} mono />
                  </div>
                  <p className="mt-2 line-clamp-2 rounded-md bg-clay-50 px-2 py-1.5 text-[10px] leading-4 text-clay-700">
                    {claim.denialReason}
                  </p>
                </div>

                <div className="mt-3 rounded-xl border border-line bg-surface p-3.5 shadow-sm">
                  <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.1em] text-ink-muted/70">
                    <Building2 className="size-3" />
                    Submitting to
                  </div>
                  <p className="mt-2 text-[12px] font-semibold text-ink">
                    {claim.insurerLabel}
                  </p>
                  <p className="text-[10.5px] text-ink-muted">
                    Appeals Department
                  </p>
                  <div className="mt-2.5 space-y-1.5 border-t border-line pt-2.5">
                    <SidebarRow label="Method" value="Electronic gateway" />
                    <SidebarRow label="From" value="Athon Revenue Cycle" />
                    <SidebarRow label="Format" value="835 / appeal packet" />
                  </div>
                  <div className="mt-2.5 flex items-center gap-1.5 rounded-md bg-sage-50 px-2 py-1 text-[9.5px] font-medium text-sage-700">
                    <Lock className="size-2.5" />
                    Secure · encrypted in transit
                  </div>
                </div>

                <div
                  className={cn(
                    "mt-3 rounded-xl border p-3.5",
                    urgency ? URGENCY_PILL[urgency] : "border-line bg-surface",
                  )}
                >
                  <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.1em] opacity-70">
                    <Clock3 className="size-3" />
                    Appeal deadline
                  </div>
                  <p className="mt-1.5 text-[12px] font-semibold">
                    {formatDate(claim.appealDeadline)}
                  </p>
                  <p className="text-[10.5px] opacity-80">
                    {appealDays === null
                      ? "No deadline stored"
                      : formatDaysLabel(appealDays)}
                  </p>
                </div>

                <div className="mt-3 rounded-xl border border-line bg-surface p-3.5 shadow-sm">
                  <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-ink-muted/70">
                    Packet contents
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {[
                      "Appeal letter",
                      "Claim summary",
                      "Denial documentation",
                      "Provider signature",
                    ].map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-1.5 text-[10.5px] text-ink-muted"
                      >
                        <CheckCircle2 className="size-3 text-sage-700" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-3">
                  <Label htmlFor="appeal-note" className="text-[9px]">
                    Internal note
                  </Label>
                  <Textarea
                    id="appeal-note"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    maxLength={500}
                    placeholder="Optional note for the audit log…"
                    className="mt-1.5 min-h-[74px] bg-surface text-[11px]"
                  />
                </div>
              </aside>

              <section className="flex min-h-0 flex-col bg-canvas-deep/60">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/80 bg-surface/70 px-4 py-2.5 backdrop-blur">
                  <div className="flex items-center gap-2">
                    <span className="flex size-6 items-center justify-center rounded-md bg-surface text-gold-700 ring-1 ring-inset ring-line">
                      <FileText className="size-3" />
                    </span>
                    <p className="text-[11px] font-semibold text-ink">
                      Appeal letter
                    </p>
                    {letterQuery.data && !editing && (
                      <AiProvenance
                        cached={letterQuery.data.cached}
                        usedFallback={letterQuery.data.usedFallback}
                        model={letterQuery.data.model}
                        generatedAt={letterQuery.data.generatedAt}
                        compact
                      />
                    )}
                    {editing && (
                      <Badge variant="gold" className="text-[9px]">
                        Editing
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {editing ? (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => setEditing(false)}
                      >
                        <Check /> Done editing
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={startEditing}
                        disabled={!letter}
                      >
                        <Pencil /> Edit
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() =>
                        letterQuery.refresh.mutate(undefined, {
                          onSuccess: () => toast.success("Appeal letter regenerated"),
                          onError: () => toast.error("Could not regenerate letter"),
                        })
                      }
                      disabled={
                        letterQuery.refresh.isPending ||
                        letterQuery.isLoading ||
                        editing
                      }
                    >
                      <RefreshCcw
                        className={cn(
                          letterQuery.refresh.isPending && "animate-spin",
                        )}
                      />
                      Regenerate
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={copyLetter}
                      disabled={!letter}
                    >
                      <ClipboardCopy /> Copy
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={downloadLetter}
                      disabled={!letter}
                    >
                      <Download /> PDF
                    </Button>
                  </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto p-4 scrollbar-thin md:p-5">
                  {letterQuery.isLoading ? (
                    <LetterLoading />
                  ) : letterQuery.isError ? (
                    <div className="mx-auto max-w-[620px] rounded-lg border border-clay-200 bg-clay-50 p-4">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="mt-0.5 size-4 text-clay-700" />
                        <div>
                          <p className="text-[12px] font-semibold text-clay-800">
                            Could not draft the appeal letter
                          </p>
                          <p className="mt-1 text-[11px] leading-5 text-clay-700/80">
                            {letterQuery.error?.message ??
                              "The drafting service did not respond."}
                          </p>
                          <Button
                            size="xs"
                            variant="secondary"
                            className="mt-2"
                            onClick={() => letterQuery.refetch()}
                          >
                            <RefreshCcw /> Try again
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : editing ? (
                    <div className="mx-auto max-w-[680px] rounded-lg border border-line bg-surface p-4 shadow-sm">
                      <Label htmlFor="letter-draft">Edit appeal letter</Label>
                      <Textarea
                        id="letter-draft"
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        className="mt-2 min-h-[420px] font-serif text-[12.5px] leading-6"
                      />
                      <p className="mt-1 text-right text-[9.5px] text-ink-muted/70">
                        {draft.length} characters
                      </p>
                    </div>
                  ) : (
                    <article className="print-letter mx-auto max-w-[680px] rounded-lg border border-line bg-surface p-7 shadow-[0_2px_16px_-6px_rgba(41,32,23,0.12)] md:p-9">
                      <div className="flex items-start justify-between border-b border-line pb-4">
                        <div>
                          <p className="text-[12px] font-bold tracking-[0.04em] text-gold-700">
                            ATHON BEHAVIORAL HEALTH
                          </p>
                          <p className="mt-0.5 text-[9px] uppercase tracking-[0.12em] text-ink-muted/70">
                            Revenue Cycle & Appeals
                          </p>
                        </div>
                        <span className="rounded border border-gold-200 bg-gold-50 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.14em] text-gold-700">
                          Draft
                        </span>
                      </div>
                      <div className="mt-5 whitespace-pre-wrap font-serif text-[12.5px] leading-[1.95] text-ink">
                        {letter}
                      </div>
                        <div className="mt-8 border-t border-line pt-3 text-[8.5px] uppercase tracking-[0.1em] text-ink-muted/45">
                          Prepared with Athon Billing · Verify payer policy before
                          submission
                        </div>
                    </article>
                  )}
                </div>

                {error && (
                  <div className="border-t border-clay-100 bg-clay-50 px-4 py-2">
                    <p className="flex items-center gap-1.5 text-[10.5px] text-clay-700">
                      <AlertCircle className="size-3" />
                      {error}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-4 py-3">
                  <p className="flex items-center gap-1.5 text-[9.5px] text-ink-muted/70">
                    <ShieldCheck className="size-3 text-sage-700" />
                    Demo transaction · nothing leaves this environment
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onOpenChange(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={submit}
                      disabled={
                        !letter ||
                        letter.trim().length < 80 ||
                        letterQuery.isLoading
                      }
                    >
                      <Send />
                      Submit appeal to {payerShort}
                    </Button>
                  </div>
                </div>
              </section>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function SubmissionProgress({
  claim,
  step,
  steps,
}: {
  claim: ClaimDetail;
  step: number;
  steps: string[];
}) {
  const progress = Math.min(100, Math.round((step / steps.length) * 100));
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto bg-surface px-6 py-8 text-center">
      <div className="relative flex size-16 items-center justify-center">
        <span className="absolute inset-0 animate-ring-pulse rounded-full bg-gold-600/20" />
        <span className="relative flex size-14 items-center justify-center rounded-2xl bg-ink text-gold-300 shadow-lg shadow-ink/15">
          <Send className="size-6" />
        </span>
      </div>
      <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-gold-700">
        Secure transmission
      </p>
      <h3 className="mt-1 text-[18px] font-semibold tracking-[-0.02em] text-ink">
        Submitting appeal to {claim.insurerLabel}
      </h3>
      <p className="mt-1 max-w-md text-[11.5px] leading-5 text-ink-muted">
        The packet is being prepared, signed, and transmitted to the
        payer&apos;s appeals department. Keep this window open.
      </p>

      <div className="mt-6 w-full max-w-md">
        <div className="mb-2 flex items-center justify-between text-[10px] font-medium text-ink-muted">
          <span>{steps[Math.min(step, steps.length - 1)] ?? "Finalizing"}</span>
          <span className="tabular-nums">{progress}%</span>
        </div>
        <Progress
          value={progress}
          className="h-2 bg-canvas-deep/60"
          barClassName="bg-gold-600"
        />
      </div>

      <div className="mt-5 w-full max-w-md space-y-1.5 text-left">
        {steps.map((label, index) => {
          const complete = step > index;
          const active = step === index;
          return (
            <div
              key={label}
              className={cn(
                "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-[11px] transition-colors",
                complete &&
                  "border-sage-100 bg-sage-50/60 text-ink-muted",
                active &&
                  "border-gold-200 bg-surface text-ink shadow-sm",
                !complete &&
                  !active &&
                  "border-transparent bg-transparent text-ink-muted/70",
              )}
            >
              <span
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full border",
                  complete && "border-sage-200 bg-surface text-sage-700",
                  active && "border-gold-200 bg-gold-50 text-gold-700",
                  !complete &&
                    !active &&
                    "border-line bg-surface text-ink-muted/45",
                )}
              >
                {complete ? (
                  <Check className="size-3" />
                ) : active ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <span className="size-1 rounded-full bg-current" />
                )}
              </span>
              {label}
              {active && (
                <span className="ml-auto flex gap-0.5">
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="size-1 animate-bounce rounded-full bg-gold-600"
                      style={{ animationDelay: `${dot * 120}ms` }}
                    />
                  ))}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex items-center gap-3 text-[9.5px] text-ink-muted/70">
        <span className="inline-flex items-center gap-1">
          <Lock className="size-3 text-sage-700" /> Encrypted
        </span>
        <span className="size-1 rounded-full bg-line" />
        <span>Athon secure gateway</span>
        <span className="size-1 rounded-full bg-line" />
        <span>Mock transmission</span>
      </div>
    </div>
  );
}

function SubmittedView({
  claim,
  result,
  letter,
  onDone,
}: {
  claim: ClaimDetail;
  result: SubmissionResult;
  letter: string;
  onDone: () => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-sage-50/25 px-6 py-7 scrollbar-thin">
      <div className="mx-auto max-w-xl">
        <div className="flex flex-col items-center text-center">
          <div className="relative flex size-16 items-center justify-center">
            <span className="absolute inset-0 animate-ring-pulse rounded-full bg-sage-400/30" />
            <span className="relative flex size-14 animate-pop-in items-center justify-center rounded-full bg-sage-600 text-white shadow-lg shadow-sage-600/20">
              <CheckCircle2 className="size-7" />
            </span>
          </div>
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-sage-700">
            Appeal submitted
          </p>
          <h3 className="mt-1 text-[20px] font-semibold tracking-[-0.02em] text-ink">
            {claim.insurerLabel} has been notified
          </h3>
          <p className="mt-1.5 max-w-md text-[12px] leading-5 text-ink-muted">
            The appeal packet for {claim.patientName} was accepted by the
            payer&apos;s electronic appeals gateway. The claim is now marked{" "}
            <span className="font-semibold text-gold-700">
              Appeal in progress
            </span>
            .
          </p>
        </div>

        <div className="mt-6 overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
          <div className="border-b border-line bg-canvas-deep/40 px-4 py-2.5">
            <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-ink-muted/70">
              Submission receipt
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-4 p-4">
            <ReceiptField
              label="Appeal reference"
              value={result.appealReference}
              mono
            />
            <ReceiptField
              label="Payer acknowledgement"
              value={result.payerAck}
              mono
            />
            <ReceiptField
              label="Submitted"
              value={formatDateTime(result.submittedAt)}
            />
            <ReceiptField
              label="Appeal deadline"
              value={formatDate(claim.appealDeadline)}
            />
            <ReceiptField
              label="Amount at issue"
              value={formatCurrency(claim.amountBilled)}
            />
            <ReceiptField
              label="Claim status"
              value="Appeal in progress"
              valueClassName="text-gold-700"
            />
          </div>
          <div className="border-t border-line bg-canvas-deep/40 px-4 py-2.5 text-[9.5px] text-ink-muted/70">
            Acknowledgement received · decision typically within 30–60 days
          </div>
        </div>

        {result.warning && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-gold-200 bg-gold-50 px-3 py-2">
            <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
            <p className="text-[10.5px] leading-4 text-gold-800">
              {result.warning}
            </p>
          </div>
        )}

        <div className="mt-4 flex items-center justify-center gap-2 text-[9.5px] text-ink-muted/70">
          <ShieldCheck className="size-3 text-sage-700" />
          Receipt created by Athon secure gateway · demo submission
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 border-t border-line pt-4">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => downloadAppealLetterPdf(claim, letter)}
            disabled={!letter}
          >
            <FileText />
            Download letter
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              downloadAppealReceiptPdf(claim, {
                appealReference: result.appealReference,
                payerAck: result.payerAck,
                submittedAt: formatDateTime(result.submittedAt),
                payer: claim.insurerLabel,
              })
            }
          >
            <Download />
            Download receipt
          </Button>
          <Button size="sm" onClick={onDone}>
            Done
            <ArrowRight />
          </Button>
        </div>
      </div>
    </div>
  );
}

function LetterLoading() {
  return (
    <div className="mx-auto max-w-[680px] rounded-lg border border-line bg-surface p-8 shadow-sm">
      <div className="flex items-center gap-2 border-b border-line pb-4">
        <Sparkles className="size-4 animate-soft-pulse text-gold-700" />
        <p className="text-[11.5px] font-medium text-ink-muted">
          Drafting the appeal letter…
        </p>
        <span className="text-[10px] text-ink-muted/70">grounded in claim data</span>
      </div>
      <div className="mt-6 space-y-3">
        <div className="skeleton-shimmer h-3 w-32 rounded" />
        <div className="skeleton-shimmer h-3 w-56 rounded" />
        <div className="h-4" />
        <div className="skeleton-shimmer h-2.5 w-full rounded" />
        <div className="skeleton-shimmer h-2.5 w-[96%] rounded" />
        <div className="skeleton-shimmer h-2.5 w-[92%] rounded" />
        <div className="skeleton-shimmer h-2.5 w-[88%] rounded" />
        <div className="h-4" />
        <div className="skeleton-shimmer h-2.5 w-full rounded" />
        <div className="skeleton-shimmer h-2.5 w-[94%] rounded" />
        <div className="skeleton-shimmer h-2.5 w-[78%] rounded" />
      </div>
    </div>
  );
}

function SidebarRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2 text-[10px]">
      <span className="text-ink-muted/70">{label}</span>
      <span
        className={cn(
          "truncate text-right font-medium text-ink",
          mono && "font-mono text-[9.5px]",
        )}
      >
        {value}
      </span>
    </div>
  );
}

function ReceiptField({
  label,
  value,
  mono,
  valueClassName,
}: {
  label: string;
  value: string;
  mono?: boolean;
  valueClassName?: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-muted/70">
        {label}
      </p>
      <p
        className={cn(
          "mt-0.5 truncate text-[11.5px] font-medium text-ink",
          mono && "font-mono text-[10.5px]",
          valueClassName,
        )}
        title={value}
      >
        {value}
      </p>
    </div>
  );
}
