"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ClipboardCopy,
  Download,
  ExternalLink,
  FileCheck2,
  FileSearch,
  FileText,
  RefreshCcw,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { StatusBadge } from "@/components/claims/status-badge";
import { AiSuggestion } from "@/components/claim-detail/ai-suggestion";
import { CodeFixCard } from "@/components/claim-detail/code-fix-card";
import { AppealDialog } from "@/components/claim-detail/appeal-dialog";
import { PayerIntelligence } from "@/components/claim-detail/payer-intelligence";
import { PaymentReconciliation } from "@/components/claim-detail/payment-reconciliation";
import { AuditTimeline } from "@/components/claim-detail/audit-timeline";
import { EraCheckInline } from "@/components/era/era-check-inline";
import { useClaim } from "@/hooks/use-claim";
import { useResubmitClaim } from "@/hooks/use-claim-actions";
import { downloadClaimPdf } from "@/lib/api";
import { paymentReconciliation } from "@/lib/claims/reconciliation";
import {
  amountAtRisk,
  DENIAL_TYPE_LABELS,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatDaysLabel,
  percentOf,
  PLACE_OF_SERVICE_LABELS,
  shortId,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { ClaimDetail, Deadline } from "@/lib/types";

const DEADLINE_LABELS: Record<Deadline["kind"], string> = {
  FILING: "Filing",
  CORRECTION: "Correction",
  APPEAL: "Appeal",
};

type PrimaryKind = "review" | "check" | "resubmit" | "download";

interface PrimaryAction {
  kind: PrimaryKind;
  title: string;
  label: string;
  hint: string;
  deadline?: string;
  variant: "amber" | "default" | "secondary";
}

interface ReviewGuidance {
  title: string;
  label: string;
  hint: string;
}

const DENIAL_REVIEW_GUIDANCE: Record<
  NonNullable<ClaimDetail["denialType"]>,
  ReviewGuidance
> = {
  ELIGIBILITY: {
    title: "Denied claim — eligibility issue",
    label: "Review denial and eligibility",
    hint: "Verify the patient's eligibility for the date of service. If coverage is confirmed, prepare an appeal with supporting evidence.",
  },
  CODING_ERROR: {
    title: "Denied claim — coding issue",
    label: "Review denial and codes",
    hint: "Confirm the correct code and modifier, then correct the claim before filing an appeal.",
  },
  PRIOR_AUTH: {
    title: "Denied claim — authorization issue",
    label: "Review denial and authorization",
    hint: "Check whether authorization was required and whether retro-authorization is available before appealing.",
  },
  TIMELY_FILING: {
    title: "Denied claim — timely filing issue",
    label: "Review denial and filing proof",
    hint: "Gather proof that the claim was filed on time, then decide whether an appeal is supportable.",
  },
  DUPLICATE: {
    title: "Denied claim — possible duplicate",
    label: "Review denial and claim history",
    hint: "Verify whether the service was already paid before resubmitting or appealing.",
  },
  NOT_COVERED: {
    title: "Denied claim — non-covered service",
    label: "Review denial and benefits",
    hint: "Confirm the patient's benefits and whether the service is covered before appealing.",
  },
  MISSING_INFO: {
    title: "Denied claim — missing information",
    label: "Review denial and missing details",
    hint: "Collect the missing information and correct the claim before appealing.",
  },
};

const GENERIC_REVIEW_GUIDANCE: ReviewGuidance = {
  title: "Review the denial before appealing",
  label: "Review denial",
  hint: "Confirm the reason and the supporting facts first. Appeal only when the evidence supports it.",
};

function primaryAction(claim: ClaimDetail): PrimaryAction {
  const deadline = claim.primaryDeadline;

  if (claim.status === "DENIED") {
    const guidance = claim.denialType
      ? DENIAL_REVIEW_GUIDANCE[claim.denialType]
      : GENERIC_REVIEW_GUIDANCE;

    // A coding-error denial can run on the correction clock or the appeal
    // clock. Use the clock that actually gates the recommended next step.
    const relevantDeadline =
      claim.primaryDeadline?.kind === "CORRECTION"
        ? claim.primaryDeadline
        : (claim.deadlines.find((item) => item.kind === "APPEAL") ??
          claim.primaryDeadline);
    const expired = relevantDeadline?.urgency === "EXPIRED";

    return {
      kind: "review",
      title: guidance.title,
      label: guidance.label,
      hint: expired
        ? "The deadline has passed. Confirm the facts and escalate before filing."
        : guidance.hint,
      deadline: relevantDeadline
        ? `${DEADLINE_LABELS[relevantDeadline.kind]} deadline ${formatDate(relevantDeadline.date)} · ${formatDaysLabel(relevantDeadline.daysLeft)}`
        : undefined,
      variant: "amber",
    };
  }

  if (claim.status === "PENDING" || claim.status === "RESUBMITTED") {
    return {
      kind: "check",
      title: "Check payer status",
      label: "Check status",
      hint: deadline
        ? `${DEADLINE_LABELS[deadline.kind]} deadline ${formatDate(deadline.date)} · ${formatDaysLabel(deadline.daysLeft)}.`
        : "Pull the latest ERA 835 response.",
      variant: "default",
    };
  }

  if (claim.status === "CORRECTED") {
    return {
      kind: "resubmit",
      title: "Resubmit the corrected claim",
      label: "Resubmit claim",
      hint: "The correction is applied and ready to send.",
      variant: "default",
    };
  }

  if (claim.status === "APPEAL_IN_PROGRESS") {
    return {
      kind: "download",
      title: "Awaiting payer decision",
      label: "Download report",
      hint: claim.appealSubmittedAt
        ? `Submitted ${formatDateTime(claim.appealSubmittedAt)}.`
        : "The appeal is under payer review.",
      variant: "secondary",
    };
  }

  if (claim.status === "APPEAL_DENIED") {
    return {
      kind: "download",
      title: "Appeal denied",
      label: "Download report",
      hint: "No further action in this workflow. Escalate if needed.",
      variant: "secondary",
    };
  }

  const reconciliation = paymentReconciliation(claim);
  const recoverable = Number.parseFloat(reconciliation.recoverableAtRisk);

  return {
    kind: "download",
    title: "Payment recorded",
    label: "Download report",
    hint:
      recoverable > 0
        ? `${formatCurrency(claim.amountPaid)} collected · ${formatCurrency(recoverable)} potentially recoverable.`
        : `${formatCurrency(claim.amountPaid)} collected · no recoverable difference detected.`,
    variant: "secondary",
  };
}

interface ClaimDetailSheetProps {
  claimId: string | null;
  onClose: () => void;
}

export function ClaimDetailSheet({ claimId, onClose }: ClaimDetailSheetProps) {
  const [open, setOpen] = useState(Boolean(claimId));
  const [activeId, setActiveId] = useState<string | null>(claimId);
  const [appealOpen, setAppealOpen] = useState(false);
  const [eraStarted, setEraStarted] = useState(false);

  useEffect(() => {
    if (claimId) {
      setActiveId(claimId);
      setOpen(true);
    } else {
      setOpen(false);
    }
  }, [claimId]);

  useEffect(() => {
    setEraStarted(false);
    setAppealOpen(false);
  }, [activeId]);

  const query = useClaim(activeId);
  const claim = query.data;
  const resubmit = useResubmitClaim();

  if (!activeId) return null;

  const handleDownload = () => {
    if (!claim) return;
    toast.promise(downloadClaimPdf(claim.id), {
      loading: "Preparing report",
      success: "Claim report downloaded",
      error: "Could not generate the report",
    });
  };

  const handleResubmit = async () => {
    if (!claim) return;
    try {
      await resubmit.mutateAsync({
        claimId: claim.id,
        note: "Corrected claim resubmitted from the claim detail.",
      });
      toast.success("Corrected claim resubmitted");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not resubmit the claim",
      );
    }
  };

  const checkStatus = () => {
    if (!claim) return;
    setEraStarted(true);
    window.requestAnimationFrame(() => {
      document
        .getElementById(`payer-status-${claim.id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  };

  const reviewDenial = () => {
    if (!claim) return;
    document
      .getElementById(`denial-review-${claim.id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const runPrimary = () => {
    if (!claim) return;
    const action = primaryAction(claim);
    if (action.kind === "review") reviewDenial();
    else if (action.kind === "check") checkStatus();
    else if (action.kind === "resubmit") void handleResubmit();
    else handleDownload();
  };

  const action = claim ? primaryAction(claim) : null;

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) onClose();
      }}
    >
      <SheetContent
        hideClose
        className="flex flex-col border-line/80 bg-surface p-0 sm:w-[560px]"
      >
        <SheetTitle className="sr-only">
          {claim ? `Claim details for ${claim.patientName}` : "Claim details"}
        </SheetTitle>
        <SheetDescription className="sr-only">
          Status, next action, deadlines, and payer details for this claim.
        </SheetDescription>

        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line/70 bg-surface/95 px-4 backdrop-blur">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onClose();
            }}
            className="flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-[11.5px] font-semibold text-ink-muted transition-colors hover:bg-canvas-deep/50 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
          >
            <ArrowLeft className="size-3.5" />
            Queue
          </button>

          <div className="flex items-center gap-1">
            <span className="mr-1 rounded-md border border-line bg-canvas/60 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-ink-muted/70">
              {claim ? `#${shortId(claim.id)}` : "—"}
            </span>
            {claim && (
              <>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => {
                        navigator.clipboard
                          .writeText(claim.id)
                          .then(() => toast.success("Claim ID copied"))
                          .catch(() => toast.error("Clipboard unavailable"));
                      }}
                      aria-label="Copy claim ID"
                      className="text-ink-muted/70"
                    >
                      <ClipboardCopy className="size-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Copy claim ID</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={handleDownload}
                      className="bg-surface"
                    >
                      <Download className="size-3" />
                      PDF
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Download claim report</TooltipContent>
                </Tooltip>
              </>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                setOpen(false);
                onClose();
              }}
              aria-label="Close claim"
              className="text-ink-muted/60"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
          {query.isLoading ? (
            <SheetSkeleton />
          ) : query.isError || !claim || !action ? (
            <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
              <div className="flex size-11 items-center justify-center rounded-full border border-clay-200 bg-clay-50">
                <AlertCircle className="size-5 text-clay-600" />
              </div>
              <p className="mt-3 font-display text-[18px] font-semibold text-ink">
                Could not load this claim
              </p>
              <p className="mt-1 max-w-xs text-[11.5px] leading-5 text-ink-muted">
                {query.error?.message ?? "The claim file is unavailable."}
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-4"
                onClick={() => query.refetch()}
              >
                <RefreshCcw />
                Try again
              </Button>
            </div>
          ) : (
            <div>
              <ClaimHero
                claim={claim}
                action={action}
                onPrimary={runPrimary}
                resubmitting={resubmit.isPending}
              />

              <div className="space-y-4 px-5 py-5">
                {(claim.denialReason || claim.denialCode) && (
                  <DenialSummary claim={claim} />
                )}

                {claim.status === "DENIED" && <CodeFixCard claim={claim} />}

                {(claim.denialReason || claim.denialCode) && (
                  <div
                    id={`denial-review-${claim.id}`}
                    className="scroll-mt-4"
                  >
                    <AiSuggestion claim={claim} />
                  </div>
                )}

                {eraStarted && (
                  <section id={`payer-status-${claim.id}`}>
                    <SectionTitle title="Payer response" hint="ERA 835" />
                    <EraCheckInline claim={claim} started onStart={() => {}} />
                  </section>
                )}

                <ClaimFile claim={claim} />

                {(claim.status === "PAID" ||
                  Number.parseFloat(claim.amountPaid) > 0) && (
                  <PaymentReconciliation claim={claim} />
                )}

                <details className="group rounded-2xl border border-line bg-surface">
                  <SummaryRow
                    icon={<ShieldCheck className="size-3.5" />}
                    title="Payer rules"
                    hint={claim.insurerLabel}
                  />
                  <div className="border-t border-line/70 p-3">
                    <PayerIntelligence claim={claim} embedded />
                  </div>
                </details>

                <details className="group rounded-2xl border border-line bg-surface">
                  <SummaryRow
                    icon={<FileText className="size-3.5" />}
                    title="Activity"
                    hint={`${claim.auditLog.length} ${claim.auditLog.length === 1 ? "entry" : "entries"}`}
                  />
                  <div className="border-t border-line/70 px-4 py-4">
                    <AuditTimeline entries={claim.auditLog} />
                    <p className="mt-3 border-t border-dashed border-line/80 pt-2 text-[9px] text-ink-muted/60">
                      Created {formatDateTime(claim.createdAt)} · Updated{" "}
                      {formatDateTime(claim.updatedAt)}
                    </p>
                  </div>
                </details>
              </div>
            </div>
          )}
        </div>

        {claim && action?.kind === "review" && (
          <ClaimActionBar
            deadline={claim.primaryDeadline}
            onReview={reviewDenial}
            onPrepareAppeal={() => setAppealOpen(true)}
          />
        )}

        {claim && (
          <AppealDialog
            claim={claim}
            open={appealOpen}
            onOpenChange={setAppealOpen}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function ClaimActionBar({
  deadline,
  onReview,
  onPrepareAppeal,
}: {
  deadline: Deadline | null;
  onReview: () => void;
  onPrepareAppeal: () => void;
}) {
  return (
    <div className="shrink-0 border-t border-line bg-canvas/95 px-4 py-3 backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-muted/70">
            {deadline ? `${DEADLINE_LABELS[deadline.kind]} deadline` : "Appeal packet"}
          </p>
          <p
            className={cn(
              "mt-0.5 truncate text-[11px] font-semibold",
              deadline?.urgency === "EXPIRED" || deadline?.urgency === "RED"
                ? "text-clay-700"
                : deadline?.urgency === "YELLOW"
                  ? "text-gold-800"
                  : "text-ink",
            )}
          >
            {deadline
              ? `${formatDate(deadline.date)} · ${formatDaysLabel(deadline.daysLeft)}`
              : "Verify the denial facts before preparing a packet."}
          </p>
          <p className="mt-0.5 text-[9.5px] text-ink-muted/70">
            Confirm the facts first.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onReview}>
            <FileSearch className="size-3.5" />
            Review denial
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onPrepareAppeal}
            className="border-gold-300 bg-gold-50 text-gold-900 hover:bg-gold-100"
          >
            <Send className="size-3.5" />
            Prepare appeal
          </Button>
        </div>
      </div>
    </div>
  );
}

function ClaimHero({
  claim,
  action,
  onPrimary,
  resubmitting,
}: {
  claim: ClaimDetail;
  action: PrimaryAction;
  onPrimary: () => void;
  resubmitting: boolean;
}) {
  const deadline = claim.primaryDeadline;
  const reconciliation = paymentReconciliation(claim);
  const paidClaim = claim.status === "PAID";
  const recoverable = Number.parseFloat(reconciliation.recoverableAtRisk);
  const atRisk = paidClaim ? recoverable : amountAtRisk(claim);
  const paid = Number.parseFloat(claim.amountPaid) > 0;

  return (
    <div className="border-b border-line/70 bg-canvas/40 px-5 pb-5 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusBadge status={claim.status} />
        {deadline && (
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold",
              deadline.urgency === "EXPIRED"
                ? "border-transparent bg-clay-700 text-surface"
                : deadline.urgency === "RED"
                  ? "border-clay-200 bg-clay-50 text-clay-700"
                  : deadline.urgency === "YELLOW"
                    ? "border-gold-200 bg-gold-50 text-gold-800"
                    : "border-line bg-surface text-ink-muted",
            )}
          >
            {deadline.urgency === "EXPIRED"
              ? "Past deadline"
              : formatDaysLabel(deadline.daysLeft)}
          </span>
        )}
      </div>

      <h2 className="mt-3 font-display text-[29px] font-semibold leading-[1.08] tracking-[-0.025em] text-ink">
        {claim.patientName}
      </h2>
      <p className="mt-1 text-[11.5px] font-medium text-ink-muted">
        {claim.insurerLabel} · {claim.serviceType}
      </p>

      <StatusLine claim={claim} />

      <div className="mt-4 rounded-2xl border border-line bg-surface p-4 shadow-sm">
        <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-muted/70">
          {action.kind === "review"
            ? "Recommended next step"
            : action.kind === "download"
              ? "Status"
              : "Next step"}
        </p>
        <p className="mt-1 text-[14px] font-semibold leading-5 text-ink">
          {action.title}
        </p>
        {action.deadline && (
          <p
            className={cn(
              "mt-1 text-[10px] font-semibold",
              deadline?.urgency === "EXPIRED" || deadline?.urgency === "RED"
                ? "text-clay-700"
                : deadline?.urgency === "YELLOW"
                  ? "text-gold-800"
                  : "text-ink-muted",
            )}
          >
            {action.deadline}
          </p>
        )}
        <p className="mt-0.5 text-[10.5px] leading-4 text-ink-muted">
          {action.hint}
        </p>

        <Button
          size="lg"
          variant={action.variant}
          onClick={onPrimary}
          loading={action.kind === "resubmit" && resubmitting}
          className="mt-3 h-10 w-full"
        >
          {action.kind === "review" ? (
            <FileSearch />
          ) : action.kind === "check" ? (
            <RefreshCcw />
          ) : action.kind === "resubmit" ? (
            <FileCheck2 />
          ) : (
            <Download />
          )}
          {action.label}
        </Button>

        <dl className="mt-4 divide-y divide-dashed divide-line/80 border-t border-dashed border-line/80">
          <FactRow label="Billed" value={formatCurrency(claim.amountBilled)} />
          {paidClaim ? (
            <>
              <FactRow
                label="Collected"
                value={formatCurrency(claim.amountPaid)}
                tone="text-sage-700"
              />
              {Number.parseFloat(reconciliation.contractualAdjustment) > 0 && (
                <FactRow
                  label="Contractual adjustment"
                  value={formatCurrency(reconciliation.contractualAdjustment)}
                />
              )}
              {Number.parseFloat(reconciliation.patientResponsibility) > 0 && (
                <FactRow
                  label="Patient responsibility"
                  value={formatCurrency(
                    reconciliation.patientResponsibility,
                  )}
                />
              )}
              {recoverable > 0 && (
                <FactRow
                  label="Recoverable at risk"
                  value={formatCurrency(recoverable)}
                  tone="text-clay-700"
                />
              )}
            </>
          ) : (
            <>
              <FactRow
                label={atRisk > 0 ? "At risk" : "Collected"}
                value={formatCurrency(
                  atRisk > 0 ? atRisk : claim.amountPaid,
                )}
                tone={
                  atRisk > 0
                    ? "text-clay-700"
                    : paid
                      ? "text-sage-700"
                      : undefined
                }
              />
              {action.kind !== "review" && (
                <FactRow
                  label="Deadline"
                  value={
                    deadline
                      ? `${formatDate(deadline.date)} · ${formatDaysLabel(deadline.daysLeft)}`
                      : "No active deadline"
                  }
                  tone={
                    deadline?.urgency === "EXPIRED"
                      ? "text-clay-700"
                      : deadline?.urgency === "RED"
                        ? "text-clay-700"
                        : undefined
                  }
                />
              )}
            </>
          )}
        </dl>
      </div>
    </div>
  );
}

function StatusLine({ claim }: { claim: ClaimDetail }) {
  let copy: React.ReactNode = null;
  let tone = "text-ink-muted";

  if (claim.status === "PAID") {
    tone = "text-sage-700";
    copy = `Payment recorded · ${formatCurrency(claim.amountPaid)} collected`;
  } else if (claim.status === "APPEAL_IN_PROGRESS") {
    tone = "text-gold-800";
    copy = claim.appealSubmittedAt
      ? `Appeal submitted ${formatDateTime(claim.appealSubmittedAt)} · awaiting decision`
      : "Appeal under payer review";
  } else if (claim.status === "APPEAL_DENIED") {
    tone = "text-clay-700";
    copy = "Appeal denied · no further action in this workflow";
  } else if (claim.status === "CORRECTED") {
    tone = "text-gold-800";
    copy = "Correction applied · ready to resubmit";
  } else if (claim.status === "RESUBMITTED") {
    tone = "text-gold-800";
    copy = "Corrected claim resubmitted · check payer response";
  } else if (claim.urgency === "EXPIRED") {
    tone = "text-clay-700";
    copy = "Past deadline · act immediately";
  } else if (claim.status === "DENIED") {
    tone = "text-clay-700";
    copy = claim.denialDate
      ? `Denied ${formatDate(claim.denialDate)}`
      : "Denied by payer";
  } else if (claim.status === "PENDING") {
    copy = "Submitted · awaiting payer decision";
  }

  if (!copy) return null;

  return (
    <p
      className={cn(
        "mt-2 inline-flex items-center gap-1.5 text-[10.5px] font-semibold",
        tone,
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          tone.includes("clay")
            ? "bg-clay-500"
            : tone.includes("sage")
              ? "bg-sage-500"
              : tone.includes("gold")
                ? "bg-gold-500"
                : "bg-ink-muted/50",
        )}
      />
      {copy}
    </p>
  );
}

function DenialSummary({ claim }: { claim: ClaimDetail }) {
  return (
    <div className="rounded-2xl border border-clay-200/80 bg-clay-50/45 p-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-clay-100 text-clay-700">
          <AlertTriangle className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-clay-700">
              Denied
            </p>
            {claim.denialCode && (
              <span className="rounded border border-clay-200 bg-surface px-1.5 py-0.5 font-mono text-[9px] font-semibold text-clay-700">
                {claim.denialCode}
              </span>
            )}
            {claim.denialDate && (
              <span className="text-[9.5px] text-clay-700/70">
                {formatDate(claim.denialDate)}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[12px] font-medium leading-5 text-ink">
            {claim.denialReason ?? "Payer denial recorded."}
          </p>
          {claim.denialType && (
            <Badge variant="clay" className="mt-2 text-[9px]">
              {DENIAL_TYPE_LABELS[claim.denialType] ?? claim.denialType}
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
}

function ClaimFile({ claim }: { claim: ClaimDetail }) {
  const billed = Number.parseFloat(claim.amountBilled);
  const paid = Number.parseFloat(claim.amountPaid);
  const reconciliation = paymentReconciliation(claim);
  const paidClaim = claim.status === "PAID";
  const recoverable = Number.parseFloat(reconciliation.recoverableAtRisk);
  const patientResponsibility = Number.parseFloat(
    reconciliation.patientResponsibility,
  );
  const atRisk = paidClaim ? recoverable : amountAtRisk(claim);
  const paidPercent = percentOf(paid, billed);

  const thirdCell = paidClaim
    ? recoverable > 0
      ? {
          label: "Recoverable at risk",
          value: reconciliation.recoverableAtRisk,
          tone: "text-clay-700",
        }
      : patientResponsibility > 0
        ? {
            label: "Patient responsibility",
            value: reconciliation.patientResponsibility,
            tone: "text-ink-muted",
          }
        : Number.parseFloat(reconciliation.contractualAdjustment) > 0
          ? {
              label: "Contractual adjustment",
              value: reconciliation.contractualAdjustment,
              tone: "text-ink-muted",
            }
          : {
              label: "Remaining balance",
              value: reconciliation.remainingBalance,
              tone: "text-ink-muted",
            }
    : {
        label: "At risk",
        value: atRisk,
        tone: atRisk > 0 ? "text-clay-700" : "text-ink-muted/40",
      };

  return (
    <section>
      <SectionTitle title="Claim file" hint={claim.payerRulesVerifiedAt ? "Payer rules current" : undefined} />
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="grid grid-cols-3 divide-x divide-line/70">
          <MoneyCell label="Billed" value={formatCurrency(claim.amountBilled)} />
          <MoneyCell
            label="Paid"
            value={formatCurrency(claim.amountPaid)}
            tone={paid > 0 ? "text-sage-700" : "text-ink-muted/40"}
          />
          <MoneyCell
            label={thirdCell.label}
            value={formatCurrency(thirdCell.value)}
            tone={thirdCell.tone}
          />
        </div>

        {paidClaim && (
          <p className="border-t border-line/60 px-3 py-2 text-[9.5px] leading-4 text-ink-muted/80">
            Contractual adjustments are not counted as revenue at risk.
          </p>
        )}

        {paid > 0 && (
          <div className="border-t border-line/60 px-3 py-2">
            <div className="h-1 w-full overflow-hidden rounded-full bg-canvas-deep/70">
              <div
                className="h-full rounded-full bg-sage-500"
                style={{ width: `${Math.min(paidPercent, 100)}%` }}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-dashed border-line/80 px-4 py-3.5">
          <DetailLine
            label="CPT / modifier"
            value={`${claim.cptCode}${claim.cptModifier ? `-${claim.cptModifier}` : ""}`}
            mono
          />
          <DetailLine label="ICD-10" value={claim.icdCode} mono />
          <DetailLine
            label="Place"
            value={
              claim.placeOfService
                ? (PLACE_OF_SERVICE_LABELS[claim.placeOfService] ??
                  claim.placeOfService)
                : "—"
            }
          />
          <DetailLine label="Provider" value={claim.providerName} />
          <DetailLine
            label="Diagnosis"
            value={claim.diagnosisLabel}
            className="col-span-2"
          />
        </div>

        <details className="group border-t border-line/70">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-[10.5px] font-semibold text-ink-muted [&::-webkit-details-marker]:hidden">
            <span>
              Deadlines
              <span className="ml-1.5 rounded-full bg-canvas-deep/60 px-1.5 py-0.5 text-[9px] tabular-nums text-ink-muted">
                {claim.deadlines.length}
              </span>
            </span>
            <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
          </summary>
          <div className="border-t border-line/60">
            {claim.deadlines.length === 0 ? (
              <p className="px-4 py-3 text-[10.5px] text-ink-muted">
                No active deadline for this status.
              </p>
            ) : (
              claim.deadlines.map((deadline, index) => (
                <DeadlineRow
                  key={`${deadline.kind}-${deadline.date}`}
                  deadline={deadline}
                  last={index === claim.deadlines.length - 1}
                />
              ))
            )}
          </div>
        </details>
      </div>
    </section>
  );
}

function DeadlineRow({ deadline, last }: { deadline: Deadline; last: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 px-4 py-2.5",
        !last && "border-b border-line/60",
      )}
    >
      <span
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          deadline.urgency === "EXPIRED"
            ? "bg-clay-700"
            : deadline.urgency === "RED"
              ? "bg-clay-500"
              : deadline.urgency === "YELLOW"
                ? "bg-gold-500"
                : "bg-sage-500",
        )}
      />
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold text-ink">
          {DEADLINE_LABELS[deadline.kind]} deadline
        </p>
        <p className="text-[9.5px] text-ink-muted">
          {formatDate(deadline.date)}
        </p>
      </div>
      <span
        className={cn(
          "text-[10px] font-semibold",
          deadline.daysLeft < 0
            ? "text-clay-700"
            : deadline.daysLeft <= 10
              ? "text-clay-700"
              : deadline.daysLeft <= 20
                ? "text-gold-800"
                : "text-ink-muted",
        )}
      >
        {formatDaysLabel(deadline.daysLeft)}
      </span>
      {deadline.sourceUrl && (
        <Tooltip>
          <TooltipTrigger asChild>
            <a
              href={deadline.sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="flex size-6 items-center justify-center rounded-md text-ink-muted/40 transition-colors hover:bg-gold-50 hover:text-gold-800"
              aria-label="Open payer deadline source"
            >
              <ExternalLink className="size-3" />
            </a>
          </TooltipTrigger>
          <TooltipContent>Open payer rule source</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}

function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h3 className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
        {title}
      </h3>
      {hint && (
        <span className="truncate text-[9px] text-ink-muted/60">{hint}</span>
      )}
    </div>
  );
}

function FactRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <dt className="shrink-0 text-[10px] text-ink-muted">{label}</dt>
      <dd
        className={cn(
          "truncate text-right text-[10.5px] font-semibold text-ink",
          tone,
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function MoneyCell({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="px-3 py-3">
      <p className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted/70">
        {label}
      </p>
      <p
        className={cn(
          "mt-1 truncate text-[15px] font-semibold tracking-[-0.02em] tabular-nums text-ink",
          tone,
        )}
      >
        {value}
      </p>
    </div>
  );
}

function DetailLine({
  label,
  value,
  mono,
  className,
}: {
  label: string;
  value: string;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted/65">
        {label}
      </p>
      <p
        className={cn(
          "mt-0.5 text-[10.5px] font-medium leading-4 text-ink",
          mono && "font-mono text-[10px]",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function SummaryRow({
  icon,
  title,
  hint,
}: {
  icon: React.ReactNode;
  title: string;
  hint?: string;
}) {
  return (
    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 [&::-webkit-details-marker]:hidden">
      <span className="inline-flex items-center gap-2 text-[10.5px] font-semibold text-ink">
        <span className="text-ink-muted/60">{icon}</span>
        {title}
      </span>
      <span className="inline-flex items-center gap-2 text-[9.5px] text-ink-muted/60">
        {hint}
        <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
      </span>
    </summary>
  );
}

function SheetSkeleton() {
  return (
    <div className="animate-fade-in">
      <div className="border-b border-line/70 bg-gold-50/30 px-5 py-5">
        <Skeleton className="h-5 w-24 rounded-full" />
        <Skeleton className="mt-3 h-8 w-52" />
        <Skeleton className="mt-2 h-3 w-64" />
        <div className="mt-4 rounded-2xl border border-line bg-surface p-4">
          <Skeleton className="h-2.5 w-20" />
          <Skeleton className="mt-2 h-4 w-40" />
          <Skeleton className="mt-2 h-2.5 w-56" />
          <Skeleton className="mt-3 h-10 w-full rounded-lg" />
          <div className="mt-4 space-y-2.5">
            <Skeleton className="h-2.5 w-full" />
            <Skeleton className="h-2.5 w-full" />
            <Skeleton className="h-2.5 w-full" />
          </div>
        </div>
      </div>
      <div className="space-y-4 px-5 py-5">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-2.5 w-20" />
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
    </div>
  );
}
