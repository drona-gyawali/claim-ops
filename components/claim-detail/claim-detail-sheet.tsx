"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Maximize2,
  Minimize2,
  RefreshCcw,
  Send,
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
import { DuplicateDialog } from "@/components/claim-detail/duplicate-dialog";
import { PayerIntelligence } from "@/components/claim-detail/payer-intelligence";
import { PaymentReconciliation } from "@/components/claim-detail/payment-reconciliation";
import { AuditTimeline } from "@/components/claim-detail/audit-timeline";
import {
  DEADLINE_LABELS,
  DeadlineStrip,
} from "@/components/claim-detail/deadline-strip";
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
  PLACE_OF_SERVICE_LABELS,
  shortId,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Claim, ClaimDetail, Deadline } from "@/lib/types";

const EXPANDED_STORAGE_KEY = "athon.claim-sheet.expanded";
const EXPIRED_HINT =
  "The deadline has passed. Confirm the facts and escalate before filing.";

type PrimaryAction = "check" | "portal" | "appeal" | "resubmit" | "download" | "fix";
type SecondaryAction = "appeal" | "portal" | "duplicate" | "download";

interface StepAction {
  label: string;
  action: PrimaryAction;
}

interface SecondaryStepAction {
  label: string;
  action: SecondaryAction;
  textLink?: boolean;
}

interface NextStep {
  title: string;
  hint: string;
  primary: StepAction | null;
  secondary: SecondaryStepAction | null;
  usesCodeFix?: boolean;
}

function buildNextStep(claim: ClaimDetail): NextStep {
  const payer = claim.insurerLabel;

  if (claim.status === "VOID") {
    return {
      title: "Duplicate voided",
      hint: "This claim is archived as a duplicate. Work the original claim for this service; do not resubmit this one.",
      primary: null,
      secondary: { label: "Download report", action: "download", textLink: true },
    };
  }

  if (claim.status === "DENIED") {
    const denialType = claim.denialType;

    switch (denialType) {
      case "CODING_ERROR":
        return {
          title: "Fix the code and resubmit",
          hint: "Confirm the correct code or modifier, apply the fix, then resubmit the corrected claim.",
          primary: { label: "Apply fix", action: "fix" },
          secondary: { label: "Prepare appeal", action: "appeal" },
          usesCodeFix: true,
        };
      case "MISSING_INFO":
        return {
          title: "Add the missing information",
          hint: "Collect the missing details, correct the claim, then resubmit it.",
          primary: { label: "Apply fix", action: "fix" },
          secondary: { label: "Prepare appeal", action: "appeal" },
          usesCodeFix: true,
        };
      case "PRIOR_AUTH":
        return {
          title: "Check authorization",
          hint: "Confirm whether authorization was required and whether retro-authorization is available.",
          primary: { label: "Open payer portal", action: "portal" },
          secondary: { label: "Prepare appeal", action: "appeal" },
        };
      case "ELIGIBILITY":
        return {
          title: `Verify eligibility for ${formatDate(claim.serviceDate)}`,
          hint: `The payer says the patient was not covered on this date. Confirm coverage with ${payer} before you spend time on an appeal.`,
          primary: { label: "Open payer portal", action: "portal" },
          secondary: { label: "Prepare appeal", action: "appeal" },
        };
      case "TIMELY_FILING":
        return {
          title: "Gather proof of timely filing",
          hint: "Collect the original submission record and any payer acknowledgement before you appeal.",
          primary: { label: "Prepare appeal", action: "appeal" },
          secondary: { label: "Open payer portal", action: "portal" },
        };
      case "DUPLICATE":
        return {
          title: "Confirm the original claim was paid",
          hint: "Verify the original claim for this service. Do not resubmit the duplicate.",
          primary: { label: "Open payer portal", action: "portal" },
          secondary: { label: "Void duplicate", action: "duplicate" },
        };
      case "NOT_COVERED":
        return {
          title: "Review the patient's benefits",
          hint: "Confirm whether the service is covered on the service date before you appeal.",
          primary: { label: "Open payer portal", action: "portal" },
          secondary: { label: "Prepare appeal", action: "appeal" },
        };
      default:
        return {
          title: "Review the denial before appealing",
          hint: "Confirm the reason and the supporting facts first. Appeal only when the evidence supports it.",
          primary: { label: "Prepare appeal", action: "appeal" },
          secondary: { label: "Open payer portal", action: "portal" },
        };
    }
  }

  if (claim.status === "PENDING") {
    return {
      title: "Check payer status",
      hint: `Pull the latest ERA 835 response from ${payer}. The claim updates here when it returns.`,
      primary: { label: "Check status", action: "check" },
      secondary: null,
    };
  }

  if (claim.status === "RESUBMITTED") {
    return {
      title: "Check payer response",
      hint: `The corrected claim is with ${payer}. Pull the latest ERA 835 response.`,
      primary: { label: "Check status", action: "check" },
      secondary: null,
    };
  }

  if (claim.status === "CORRECTED") {
    return {
      title: "Resubmit the corrected claim",
      hint: "The correction is applied and ready to send.",
      primary: { label: "Resubmit claim", action: "resubmit" },
      secondary: null,
    };
  }

  if (claim.status === "APPEAL_IN_PROGRESS") {
    return {
      title: "Waiting for the payer's decision",
      hint: claim.appealSubmittedAt
        ? `The appeal was submitted ${formatDate(claim.appealSubmittedAt)}. No action is needed until the payer responds.`
        : "The payer is reviewing the appeal. No action is needed until a decision arrives.",
      primary: null,
      secondary: { label: "Download report", action: "download", textLink: true },
    };
  }

  if (claim.status === "APPEAL_DENIED") {
    return {
      title: "No further action in this workflow",
      hint: "The payer upheld the denial. This claim is closed in this workflow.",
      primary: null,
      secondary: { label: "Download report", action: "download", textLink: true },
    };
  }

  return {
    title: "Payment recorded",
    hint: "The payment is recorded. No further action is needed.",
    primary: null,
    secondary: { label: "Download report", action: "download", textLink: true },
  };
}

interface ClaimDetailSheetProps {
  claimId: string | null;
  claims: Claim[];
  onNavigateClaim: (claim: Claim) => void;
  onClose: () => void;
}

export function ClaimDetailSheet({
  claimId,
  claims,
  onNavigateClaim,
  onClose,
}: ClaimDetailSheetProps) {
  const [open, setOpen] = useState(Boolean(claimId));
  const [activeId, setActiveId] = useState<string | null>(claimId);
  const [appealOpen, setAppealOpen] = useState(false);
  const [duplicateOpen, setDuplicateOpen] = useState(false);
  const [eraStarted, setEraStarted] = useState(false);
  const [eraCheckToken, setEraCheckToken] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [openSection, setOpenSection] = useState<string | null>(null);

  useEffect(() => {
    if (claimId) {
      setActiveId(claimId);
      setOpen(true);
    } else {
      setOpen(false);
      setEraStarted(false);
      setEraCheckToken(0);
    }
  }, [claimId]);

  useEffect(() => {
    setEraStarted(false);
    setEraCheckToken(0);
    setAppealOpen(false);
    setDuplicateOpen(false);
    setOpenSection(null);
  }, [activeId]);

  useEffect(() => {
    try {
      setExpanded(window.sessionStorage.getItem(EXPANDED_STORAGE_KEY) === "1");
    } catch {
      setExpanded(false);
    }
  }, []);

  const query = useClaim(activeId);
  const claim = query.data;
  const resubmit = useResubmitClaim();

  // A correction means the previous payer response is out of date. Hide it so
  // the next "Check status" starts a fresh request instead of leaving a stale
  // denial on screen.
  useEffect(() => {
    if (claim?.status === "CORRECTED") {
      setEraStarted(false);
      setEraCheckToken(0);
    }
  }, [claim?.status]);

  const activeIndex = useMemo(
    () => (activeId ? claims.findIndex((item) => item.id === activeId) : -1),
    [activeId, claims],
  );
  const previousClaim = activeIndex > 0 ? claims[activeIndex - 1] : null;
  const nextClaim =
    activeIndex >= 0 && activeIndex < claims.length - 1
      ? claims[activeIndex + 1]
      : null;

  const close = useCallback(() => {
    setOpen(false);
    onClose();
  }, [onClose]);

  const navigate = useCallback(
    (target: Claim | null) => {
      if (!target) return;
      onNavigateClaim(target);
    },
    [onNavigateClaim],
  );

  useEffect(() => {
    if (!open || !activeId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (appealOpen) return;
      const active = document.activeElement as HTMLElement | null;
      const activeDialog = active?.closest('[role="dialog"]');
      if (activeDialog && !activeDialog.hasAttribute("data-claim-sheet")) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          "input, textarea, select, [contenteditable='true'], [role='textbox']",
        )
      ) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (event.key === "ArrowUp" || key === "k") {
        if (!previousClaim) return;
        event.preventDefault();
        navigate(previousClaim);
      } else if (event.key === "ArrowDown" || key === "j") {
        if (!nextClaim) return;
        event.preventDefault();
        navigate(nextClaim);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    activeId,
    appealOpen,
    navigate,
    nextClaim,
    open,
    previousClaim,
  ]);

  const toggleExpanded = () => {
    setExpanded((previous) => {
      const next = !previous;
      try {
        window.sessionStorage.setItem(EXPANDED_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // The panel still expands for this view when storage is unavailable.
      }
      return next;
    });
  };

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

  const scrollToPayerResponse = () => {
    if (!claim) return;
    window.requestAnimationFrame(() => {
      document
        .getElementById(`payer-response-${claim.id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const checkStatus = () => {
    if (!claim) return;
    if (claim.status !== "PENDING" && claim.status !== "RESUBMITTED") {
      toast("Status checks are only available for pending or resubmitted claims.");
      return;
    }
    // A check is already on screen for this claim state. Scroll to it instead
    // of firing a duplicate request (the flow has its own "Check again").
    if (eraStarted) {
      scrollToPayerResponse();
      return;
    }
    setEraStarted(true);
    setEraCheckToken((token) => token + 1);
    scrollToPayerResponse();
  };

  const openPayerPortal = () => {
    if (!claim) return;
    window.open(claim.portalUrl, "_blank", "noopener,noreferrer");
    toast("Portal opened. Come back to record the result.");
  };

  const runAction = (action: PrimaryAction | SecondaryAction) => {
    if (action === "check") checkStatus();
    else if (action === "portal") openPayerPortal();
    else if (action === "appeal") setAppealOpen(true);
    else if (action === "resubmit") void handleResubmit();
    else if (action === "duplicate") setDuplicateOpen(true);
    else if (action === "fix") return;
    else handleDownload();
  };

  const step = claim ? buildNextStep(claim) : null;
  const expired = Boolean(
    claim &&
      claim.status !== "PAID" &&
      claim.status !== "APPEAL_DENIED" &&
      claim.status !== "VOID" &&
      claim.primaryDeadline?.urgency === "EXPIRED",
  );
  const hasDenial = Boolean(claim?.denialReason || claim?.denialCode);
  const denialIsExpanded = claim?.status === "DENIED" && hasDenial;
  const denialIsCollapsed =
    (claim?.status === "APPEAL_IN_PROGRESS" ||
      claim?.status === "APPEAL_DENIED" ||
      claim?.status === "VOID") &&
    hasDenial;
  const showReconciliation = Boolean(
    claim &&
      (claim.status === "PAID" ||
        Number.parseFloat(claim.amountPaid) > 0),
  );
  const bodyKey = claim?.id ?? "loading";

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
        data-claim-sheet
        className={cn(
          "flex flex-col border-line/80 bg-surface p-0 transition-[width] duration-200 ease-out",
          expanded ? "sm:w-[880px]" : "sm:w-[560px]",
        )}
      >
        <SheetTitle className="sr-only">
          {claim ? `Claim details for ${claim.patientName}` : "Claim details"}
        </SheetTitle>
        <SheetDescription className="sr-only">
          Status, next action, deadline, and payer details for this claim.
        </SheetDescription>

        <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-line bg-surface px-5">
          <button
            type="button"
            onClick={close}
            className="inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-[13px] font-medium text-ink-muted transition-colors hover:bg-canvas-deep/50 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
          >
            <ArrowLeft className="size-4" />
            Queue
          </button>

          <div className="flex items-center gap-0.5">
            <HeaderIconButton
              label="Previous claim"
              disabled={!previousClaim}
              onClick={() => navigate(previousClaim)}
            >
              <ChevronLeft />
            </HeaderIconButton>
            <HeaderIconButton
              label="Next claim"
              disabled={!nextClaim}
              onClick={() => navigate(nextClaim)}
            >
              <ChevronRight />
            </HeaderIconButton>

            {claim && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard
                        .writeText(claim.id)
                        .then(() => toast.success("Claim ID copied"))
                        .catch(() => toast.error("Clipboard unavailable"));
                    }}
                    className="mx-1.5 rounded-md border border-line bg-canvas/60 px-2 py-1 font-mono text-[12px] font-medium text-ink-muted transition-colors hover:border-gold-300 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
                    aria-label="Copy claim ID"
                  >
                    #{shortId(claim.id)}
                  </button>
                </TooltipTrigger>
                <TooltipContent>Copy claim ID</TooltipContent>
              </Tooltip>
            )}

            <HeaderIconButton
              label="Download report"
              disabled={!claim}
              onClick={handleDownload}
            >
              <Download />
            </HeaderIconButton>
            <HeaderIconButton
              label={expanded ? "Collapse panel" : "Expand panel"}
              onClick={toggleExpanded}
            >
              {expanded ? <Minimize2 /> : <Maximize2 />}
            </HeaderIconButton>
            <HeaderIconButton label="Close claim" onClick={close}>
              <X />
            </HeaderIconButton>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
          {query.isLoading ? (
            <SheetSkeleton />
          ) : query.isError || !claim || !step ? (
            <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
              <div className="flex size-11 items-center justify-center rounded-full border border-clay-200 bg-clay-50">
                <AlertCircle className="size-5 text-clay-600" />
              </div>
              <p className="mt-3 max-w-xs text-[15px] font-medium leading-6 text-ink">
                Couldn&apos;t load this claim. Try again.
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
            <div key={bodyKey} className="animate-fade-in space-y-4 px-5 py-5">
              <Identity claim={claim} />

              <DeadlineStrip claim={claim} />

              <MoneyRow claim={claim} />

              {step.usesCodeFix ? (
                <CodeFixCard
                  claim={claim}
                  expired={expired}
                  onPrepareAppeal={() => setAppealOpen(true)}
                />
              ) : (
                <NextStepCard
                  step={step}
                  expired={expired}
                  resubmitting={resubmit.isPending}
                  onPrimary={() => step.primary && runAction(step.primary.action)}
                  onSecondary={() =>
                    step.secondary && runAction(step.secondary.action)
                  }
                />
              )}

              {denialIsExpanded && <AiSuggestion claim={claim} />}

              {denialIsCollapsed && (
                <CollapseSection
                  id="why-denied"
                  title="Why it was denied"
                  summary="Denial analysis"
                  open={openSection === "why-denied"}
                  onToggle={() =>
                    setOpenSection((current) =>
                      current === "why-denied" ? null : "why-denied",
                    )
                  }
                  flush
                >
                  <AiSuggestion claim={claim} embedded />
                </CollapseSection>
              )}

              {eraStarted && (
                <section
                  id={`payer-response-${claim.id}`}
                  className="scroll-mt-4 space-y-2"
                >
                  <h3 className="text-[14px] font-medium text-ink">
                    Payer response
                  </h3>
                  <EraCheckInline
                    key={eraCheckToken}
                    claim={claim}
                    started
                    onStart={() => {}}
                  />
                </section>
              )}

              <div className="border-t border-line pt-1">
                <CollapseSection
                  id="claim-details"
                  title="Claim details"
                  summary={`CPT ${claim.cptCode}${claim.cptModifier ? `-${claim.cptModifier}` : ""} · ICD ${claim.icdCode}`}
                  open={openSection === "claim-details"}
                  onToggle={() =>
                    setOpenSection((current) =>
                      current === "claim-details" ? null : "claim-details",
                    )
                  }
                >
                  <ClaimDetails claim={claim} />
                  {showReconciliation && (
                    <div className="mt-4 border-t border-line pt-4">
                      <PaymentReconciliation claim={claim} />
                    </div>
                  )}
                </CollapseSection>

                <CollapseSection
                  id="payer-rules"
                  title="Payer rules"
                  summary={claim.insurerLabel}
                  open={openSection === "payer-rules"}
                  onToggle={() =>
                    setOpenSection((current) =>
                      current === "payer-rules" ? null : "payer-rules",
                    )
                  }
                >
                  <PayerIntelligence claim={claim} embedded />
                </CollapseSection>

                <CollapseSection
                  id="activity"
                  title="Activity"
                  summary={`${claim.auditLog.length} ${claim.auditLog.length === 1 ? "entry" : "entries"}`}
                  open={openSection === "activity"}
                  onToggle={() =>
                    setOpenSection((current) =>
                      current === "activity" ? null : "activity",
                    )
                  }
                  last
                >
                  <AuditTimeline entries={claim.auditLog} />
                  <p className="mt-3 border-t border-line pt-2 text-[12px] leading-5 text-ink-muted">
                    Created {formatDateTime(claim.createdAt)} · Updated{" "}
                    {formatDateTime(claim.updatedAt)}
                  </p>
                </CollapseSection>
              </div>
            </div>
          )}
        </div>

        {claim && (
          <>
            <AppealDialog
              claim={claim}
              open={appealOpen}
              onOpenChange={setAppealOpen}
            />
            <DuplicateDialog
              claim={claim}
              open={duplicateOpen}
              onOpenChange={setDuplicateOpen}
            />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function HeaderIconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          aria-disabled={disabled || undefined}
          onClick={disabled ? undefined : onClick}
          className={cn(
            "text-ink-muted",
            disabled && "pointer-events-auto opacity-35",
          )}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function Identity({ claim }: { claim: ClaimDetail }) {
  const denialMeta = [
    claim.denialCode,
    claim.denialType
      ? (DENIAL_TYPE_LABELS[claim.denialType] ?? claim.denialType)
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <StatusBadge status={claim.status} className="text-[12px] font-medium" />
        {denialMeta && (
          <span className="text-[12px] font-medium text-ink-muted">
            {denialMeta}
          </span>
        )}
      </div>
      <h2 className="mt-2 font-display text-[26px] font-medium leading-[1.15] tracking-[-0.02em] text-ink">
        {claim.patientName}
      </h2>
      <p className="mt-1 text-[13px] leading-5 text-ink-muted">
        {claim.insurerLabel} · {claim.serviceType} · Service date{" "}
        {formatDate(claim.serviceDate)}
      </p>
    </div>
  );
}

function MoneyRow({ claim }: { claim: ClaimDetail }) {
  const paid = Number.parseFloat(claim.amountPaid) > 0;
  const paidClaim = claim.status === "PAID";
  const voided = claim.status === "VOID";
  const reconciliation = paymentReconciliation(claim);
  const recoverable = Number.parseFloat(reconciliation.recoverableAtRisk);
  const patientResponsibility = Number.parseFloat(
    reconciliation.patientResponsibility,
  );
  const contractual = Number.parseFloat(
    reconciliation.contractualAdjustment,
  );
  const atRisk = amountAtRisk(claim);

  const third = paidClaim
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
            tone: "text-ink",
          }
        : {
            label: "Contractual adjustment",
            value: reconciliation.contractualAdjustment,
            tone: "text-ink-muted",
          }
    : voided
      ? {
          label: "At risk",
          value: formatCurrency(0),
          tone: "text-ink-muted",
        }
      : {
          label: "At risk",
          value: formatCurrency(atRisk),
          tone: atRisk > 0 ? "text-clay-700" : "text-ink",
        };

  return (
    <div>
      <div className="grid grid-cols-3 gap-2.5">
        <MoneyTile
          label="Billed"
          value={formatCurrency(claim.amountBilled)}
        />
        <MoneyTile
          label="Paid"
          value={formatCurrency(claim.amountPaid)}
          tone={paid ? "text-sage-700" : "text-ink"}
        />
        <MoneyTile
          label={third.label}
          value={
            paidClaim ? formatCurrency(third.value) : third.value
          }
          tone={third.tone}
        />
      </div>
      {paidClaim && (
        <p className="mt-2 text-[12px] leading-5 text-ink-muted">
          Contractual adjustments are not counted as revenue at risk.
        </p>
      )}
      {voided && (
        <p className="mt-2 text-[12px] leading-5 text-ink-muted">
          Voided duplicate claims are excluded from at-risk revenue.
        </p>
      )}
    </div>
  );
}

function MoneyTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-line bg-surface px-3.5 py-3">
      <p className="text-[12px] leading-4 text-ink-muted">{label}</p>
      <p
        className={cn(
          "mt-1 truncate text-[17px] font-medium tracking-[-0.01em] tabular-nums text-ink",
          tone,
        )}
        title={value}
      >
        {value}
      </p>
    </div>
  );
}

function NextStepCard({
  step,
  expired,
  resubmitting,
  onPrimary,
  onSecondary,
}: {
  step: NextStep;
  expired: boolean;
  resubmitting: boolean;
  onPrimary: () => void;
  onSecondary: () => void;
}) {
  const primaryIcon =
    step.primary?.action === "check" ? (
      <RefreshCcw />
    ) : step.primary?.action === "portal" ? (
      <ExternalLink />
    ) : step.primary?.action === "resubmit" ? (
      <Send />
    ) : step.primary?.action === "download" ? (
      <Download />
    ) : (
      <Send />
    );

  return (
    <section
      aria-labelledby="claim-next-step"
      className="rounded-xl border border-ink/20 bg-surface p-4"
    >
      <p className="text-[12px] font-medium text-ink-muted">Next step</p>
      <h3
        id="claim-next-step"
        className="mt-1 text-[16px] font-medium leading-6 text-ink"
      >
        {step.title}
      </h3>
      <p className="mt-1 text-[13px] leading-5 text-ink-muted">
        {expired ? EXPIRED_HINT : step.hint}
      </p>

      {(step.primary || step.secondary) && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {step.primary && (
            <Button
              onClick={onPrimary}
              className="shadow-none hover:shadow-none"
              loading={
                step.primary.action === "resubmit" && resubmitting
              }
            >
              {primaryIcon}
              {step.primary.label}
            </Button>
          )}
          {step.secondary &&
            (step.secondary.textLink ? (
              <button
                type="button"
                onClick={onSecondary}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-gold-800 underline-offset-4 transition-colors hover:bg-gold-50 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
              >
                <Download className="size-4" />
                {step.secondary.label}
              </button>
            ) : (
              <Button
                variant="secondary"
                className="shadow-none hover:shadow-none"
                onClick={onSecondary}
              >
                {step.secondary.action === "appeal" && <Send />}
                {step.secondary.action === "portal" && <ExternalLink />}
                {step.secondary.label}
              </Button>
            ))}
        </div>
      )}
    </section>
  );
}

function CollapseSection({
  id,
  title,
  summary,
  open,
  onToggle,
  children,
  flush,
  last,
}: {
  id: string;
  title: string;
  summary: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  flush?: boolean;
  last?: boolean;
}) {
  return (
    <div className={cn(!last && "border-b border-line", flush && "border-b-0")}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`section-${id}`}
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 py-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
      >
        <span className="text-[14px] font-medium text-ink">{title}</span>
        <span className="flex min-w-0 items-center gap-2 text-[12px] text-ink-muted">
          <span className="truncate">{summary}</span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 transition-transform",
              open && "rotate-180",
            )}
          />
        </span>
      </button>
      {open && (
        <div id={`section-${id}`} className="pb-4">
          {children}
        </div>
      )}
    </div>
  );
}

function ClaimDetails({ claim }: { claim: ClaimDetail }) {
  const place = claim.placeOfService
    ? (PLACE_OF_SERVICE_LABELS[claim.placeOfService] ?? claim.placeOfService)
    : "—";
  const primary = claim.primaryDeadline;
  const otherDeadlines = claim.deadlines.filter(
    (deadline) =>
      !primary ||
      deadline.kind !== primary.kind ||
      deadline.date !== primary.date,
  );

  return (
    <div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        <DetailItem
          label="CPT / modifier"
          value={`${claim.cptCode}${claim.cptModifier ? `-${claim.cptModifier}` : ""}`}
          mono
        />
        <DetailItem label="ICD-10" value={claim.icdCode} mono />
        <DetailItem label="Place of service" value={place} />
        <DetailItem label="Provider" value={claim.providerName} />
        <DetailItem
          label="Member ID"
          value={claim.memberId ?? "Not on file"}
          mono={Boolean(claim.memberId)}
          className="col-span-2"
        />
        <DetailItem
          label="Diagnosis"
          value={claim.diagnosisLabel}
          className="col-span-2"
        />
      </dl>

      <div className="mt-4">
        <p className="text-[12px] font-medium text-ink-muted">
          Other active deadlines
        </p>
        <div className="mt-1 border-t border-line/70">
          {otherDeadlines.length === 0 ? (
            <p className="py-2 text-[12px] text-ink-muted">
              No other active deadlines.
            </p>
          ) : (
            otherDeadlines.map((deadline) => (
              <DeadlineDetail
                key={`${deadline.kind}-${deadline.date}`}
                deadline={deadline}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function DeadlineDetail({ deadline }: { deadline: Deadline }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line/70 py-2 last:border-b-0">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-ink">
          {DEADLINE_LABELS[deadline.kind]} deadline
        </p>
        <p className="text-[12px] text-ink-muted">
          {formatDate(deadline.date)}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span
          className={cn(
            "text-[12px] font-medium tabular-nums",
            deadline.urgency === "EXPIRED" ||
              deadline.urgency === "RED"
              ? "text-clay-700"
              : deadline.urgency === "YELLOW"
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
                className="flex size-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-gold-50 hover:text-gold-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
                aria-label={`Open ${DEADLINE_LABELS[deadline.kind].toLowerCase()} deadline source`}
              >
                <ExternalLink className="size-3.5" />
              </a>
            </TooltipTrigger>
            <TooltipContent>Open payer rule source</TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
}

function DetailItem({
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
    <div className={cn("min-w-0", className)}>
      <dt className="text-[12px] text-ink-muted">{label}</dt>
      <dd
        className={cn(
          "mt-0.5 text-[13px] font-medium leading-5 text-ink",
          mono && "font-mono text-[12px]",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function SheetSkeleton() {
  return (
    <div className="animate-fade-in space-y-4 px-5 py-5">
      <div>
        <Skeleton className="h-5 w-24 rounded-full" />
        <Skeleton className="mt-3 h-8 w-52" />
        <Skeleton className="mt-2 h-3.5 w-64" />
      </div>
      <Skeleton className="h-[86px] w-full rounded-xl" />
      <div className="grid grid-cols-3 gap-2.5">
        <Skeleton className="h-[74px] rounded-xl" />
        <Skeleton className="h-[74px] rounded-xl" />
        <Skeleton className="h-[74px] rounded-xl" />
      </div>
      <div className="rounded-xl border border-line p-4">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="mt-2 h-4 w-48" />
        <Skeleton className="mt-2 h-3 w-full" />
        <Skeleton className="mt-1.5 h-3 w-3/4" />
        <div className="mt-4 flex gap-2">
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-32 rounded-lg" />
        </div>
      </div>
      <div className="border-t border-line pt-4">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="mt-3 h-5 w-full" />
        <Skeleton className="mt-3 h-5 w-full" />
      </div>
    </div>
  );
}
