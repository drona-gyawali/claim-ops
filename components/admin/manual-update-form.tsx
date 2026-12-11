"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Info,
  RefreshCcw,
  Settings2,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/claims/status-badge";
import { ClaimQueue, sortQueueClaims } from "@/components/admin/claim-queue";
import { useClaimOptions } from "@/hooks/use-claims";
import { useClaim } from "@/hooks/use-claim";
import { useManualUpdate } from "@/hooks/use-claim-actions";
import { STATUS_OPTIONS } from "@/lib/constants";
import {
  amountAtRisk,
  formatCurrency,
  formatDate,
  formatDaysLabel,
  shortId,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  ClaimStatus,
  ManualUpdatePayload,
} from "@/lib/types";

export function ManualUpdateForm() {
  const options = useClaimOptions();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const detail = useClaim(selectedId);
  const manual = useManualUpdate();

  const claim = useMemo(
    () =>
      detail.data ??
      options.data?.claims.find((option) => option.id === selectedId) ??
      null,
    [detail.data, options.data, selectedId],
  );

  const queue = useMemo(
    () => sortQueueClaims(options.data?.claims ?? []),
    [options.data],
  );

  // Load the top of the queue by default so the form is immediately usable.
  useEffect(() => {
    if (!selectedId && queue.length > 0) {
      setSelectedId(queue[0].id);
    }
  }, [queue, selectedId]);

  const [status, setStatus] = useState<ClaimStatus>("PENDING");
  const [amountPaid, setAmountPaid] = useState("");
  const [denialReason, setDenialReason] = useState("");
  const [denialCode, setDenialCode] = useState("");
  const [denialDate, setDenialDate] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const claimId = claim?.id;

  useEffect(() => {
    if (!claim) return;
    setStatus(claim.status);
    setAmountPaid(
      Number.parseFloat(claim.amountPaid) > 0 ? claim.amountPaid : "",
    );
    setDenialReason(claim.denialReason ?? "");
    setDenialCode(claim.denialCode ?? "");
    setDenialDate(claim.denialDate ?? "");
    setNote("");
    setError(null);
    setSaved(false);
    // Re-hydrate only when a different claim is selected.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claimId]);

  const invalidReason =
    status === "PAID"
      ? !(Number.parseFloat(amountPaid) > 0)
      : status === "DENIED"
        ? denialReason.trim().length < 5
        : false;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!claim) return;
    setError(null);
    setSaved(false);

    const payload: ManualUpdatePayload = {};
    if (note.trim()) payload.note = note.trim();
    if (status !== claim.status) payload.status = status;
    if (status === "PAID") {
      payload.amountPaid = Number.parseFloat(amountPaid);
    }
    if (status === "DENIED") {
      payload.denialReason = denialReason.trim();
      if (denialCode.trim()) payload.denialCode = denialCode.trim();
      if (denialDate) payload.denialDate = denialDate;
    }

    try {
      await manual.mutateAsync({ claimId: claim.id, payload });
      setSaved(true);
      setNote("");
      toast.success(`Claim ${shortId(claim.id)} updated`);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not update the claim.",
      );
    }
  };

  const reset = () => {
    if (!claim) return;
    setStatus(claim.status);
    setAmountPaid(
      Number.parseFloat(claim.amountPaid) > 0 ? claim.amountPaid : "",
    );
    setDenialReason(claim.denialReason ?? "");
    setDenialCode(claim.denialCode ?? "");
    setDenialDate(claim.denialDate ?? "");
    setNote("");
    setError(null);
    setSaved(false);
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_310px]">
      <div className="space-y-3">
        <ClaimQueue
          claims={queue}
          selectedId={selectedId}
          onSelect={(id) => {
            setSelectedId(id);
            setSaved(false);
            setError(null);
          }}
          loading={options.isLoading}
          emptyMessage="No claims are available to update."
        />

        <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas-deep/35 px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-gold-50 text-gold-700 ring-1 ring-inset ring-gold-200">
                <Settings2 className="size-4" />
              </span>
              <div>
                <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">
                  Manual claim update
                </h2>
                <p className="text-[11px] text-ink-muted">
                  Record a payer decision or override the selected claim.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2 py-1 text-[10px] font-medium text-ink-muted">
              <ClipboardList className="size-3 text-ink-muted/70" />
              Always audited
            </span>
          </div>

        {!claim ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl border border-line bg-canvas-deep/40">
              <Settings2 className="size-5 text-ink-muted/70" />
            </div>
            <p className="mt-3 text-[13px] font-semibold text-ink">
              Choose a claim to update
            </p>
            <p className="mt-1 max-w-sm text-[11px] leading-5 text-ink-muted">
              Select any claim from the queue above. You can record payments,
              denials, and status transitions here.
            </p>
          </div>
        ) : (
          <form onSubmit={submit} className="p-5">
            {saved && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-sage-200 bg-sage-50 px-3 py-2.5">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-sage-700" />
                <p className="text-[11px] leading-4 text-sage-800">
                  <span className="font-semibold">Update saved.</span> The
                  claim timeline now includes this manual change.{" "}
                  <Link
                    href={`/dashboard?claim=${claim.id}`}
                    className="font-semibold text-sage-700 underline underline-offset-2"
                  >
                    Open claim file
                  </Link>
                </p>
              </div>
            )}

            {error && (
              <div className="mb-4 rounded-lg border border-clay-200 bg-clay-50 px-3 py-2.5 text-[11.5px] text-clay-700">
                {error}
              </div>
            )}

            <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
              <div>
                <Label htmlFor="manual-status" className="mb-1.5 block">
                  New status
                </Label>
                <Select
                  value={status}
                  onValueChange={(value) => {
                    setStatus(value as ClaimStatus);
                    setSaved(false);
                  }}
                >
                  <SelectTrigger id="manual-status" className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="mt-1 text-[9.5px] text-ink-muted/70">
                  Currently {claim.status.replaceAll("_", " ").toLowerCase()}
                </p>
              </div>

              {status === "PAID" ? (
                <div>
                  <Label htmlFor="manual-paid" className="mb-1.5 block">
                    Amount paid
                  </Label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-medium text-ink-muted/70">
                      $
                    </span>
                    <Input
                      id="manual-paid"
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      value={amountPaid}
                      onChange={(event) => {
                        setAmountPaid(event.target.value);
                        setSaved(false);
                      }}
                      placeholder="0.00"
                      className="h-10 pl-7 text-right tabular-nums"
                      aria-invalid={status === "PAID" && invalidReason}
                    />
                  </div>
                  <p className="mt-1 text-[9.5px] text-ink-muted/70">
                    Required to mark a claim paid
                  </p>
                </div>
              ) : (
                <div className="flex items-end">
                  <div className="w-full rounded-lg border border-line bg-canvas-deep/40 px-3 py-2">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-muted/70">
                      Current balance
                    </p>
                    <p className="mt-0.5 text-[13px] font-bold tabular-nums text-ink">
                      {formatCurrency(amountAtRisk(claim))}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {status === "DENIED" && (
              <div className="mt-3.5 rounded-xl border border-clay-100 bg-clay-50/50 p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-clay-700">
                  <AlertCircle className="size-3" />
                  Denial details
                </p>
                <div className="mt-2.5">
                  <Label
                    htmlFor="manual-denial-reason"
                    className={cn(
                      "mb-1.5 block",
                      invalidReason && "text-clay-700",
                    )}
                  >
                    Denial reason
                  </Label>
                  <Textarea
                    id="manual-denial-reason"
                    value={denialReason}
                    onChange={(event) => {
                      setDenialReason(event.target.value);
                      setSaved(false);
                    }}
                    placeholder="e.g. Missing prior authorization for the service date."
                    maxLength={500}
                    className="min-h-[72px] bg-surface text-[12px]"
                    aria-invalid={invalidReason}
                  />
                  <p className="mt-1 text-[9.5px] text-clay-700/80">
                    Required when marking a claim denied · 5 characters minimum
                  </p>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="manual-denial-code" className="mb-1.5 block">
                      Denial code
                    </Label>
                    <Input
                      id="manual-denial-code"
                      value={denialCode}
                      onChange={(event) => {
                        setDenialCode(event.target.value);
                        setSaved(false);
                      }}
                      placeholder="CO-197"
                      maxLength={10}
                      className="h-10 font-mono uppercase"
                    />
                  </div>
                  <div>
                    <Label htmlFor="manual-denial-date" className="mb-1.5 block">
                      Denial date
                    </Label>
                    <Input
                      id="manual-denial-date"
                      type="date"
                      value={denialDate}
                      onChange={(event) => {
                        setDenialDate(event.target.value);
                        setSaved(false);
                      }}
                      className="h-10"
                    />
                  </div>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-[9.5px] text-clay-700/70">
                  <Info className="size-2.5" />
                  Appeal and correction deadlines are recomputed automatically.
                </p>
              </div>
            )}

            <div className="mt-3.5">
              <Label htmlFor="manual-note" className="mb-1.5 block">
                Audit note
              </Label>
              <Textarea
                id="manual-note"
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  setSaved(false);
                }}
                placeholder="Optional context for the audit log…"
                maxLength={1000}
                className="min-h-[68px] text-[12px]"
              />
              <p className="mt-1 text-right text-[9.5px] text-ink-muted/70">
                {note.length}/1000
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <p className="flex items-center gap-1.5 text-[10px] text-ink-muted/70">
                <ShieldCheck className="size-3 text-sage-700" />
                Writes a MANUAL_UPDATE audit entry
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={reset}
                  disabled={manual.isPending}
                >
                  <RefreshCcw />
                  Reset
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  loading={manual.isPending}
                  disabled={invalidReason}
                >
                  <Settings2 />
                  Save update
                </Button>
              </div>
            </div>
          </form>
        )}
        </div>
      </div>

      <aside className="space-y-3">
        {claim ? (
          <>
            <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
              <div className="border-b border-line bg-canvas-deep/40 px-4 py-2.5">
                <p className="text-[9px] font-bold uppercase tracking-[0.11em] text-ink-muted/70">
                  Selected claim
                </p>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-ink">
                      {claim.patientName}
                    </p>
                    <p className="truncate text-[10.5px] text-ink-muted">
                      {claim.insurerLabel}
                    </p>
                  </div>
                  <StatusBadge status={claim.status} />
                </div>

                <div className="mt-3 space-y-1.5 border-t border-line pt-2.5">
                  <PreviewRow label="Claim ID" value={shortId(claim.id)} mono />
                  <PreviewRow
                    label="Service date"
                    value={formatDate(claim.serviceDate)}
                  />
                  <PreviewRow
                    label="Service"
                    value={claim.serviceType}
                  />
                  <PreviewRow
                    label="Billed / paid"
                    value={`${formatCurrency(claim.amountBilled)} / ${formatCurrency(claim.amountPaid)}`}
                  />
                </div>

                {claim.primaryDeadline && (
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-line bg-canvas-deep/40 px-2.5 py-2">
                    <CalendarDays className="size-3.5 text-ink-muted/70" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-muted/70">
                        Next deadline
                      </p>
                      <p className="text-[10.5px] font-medium text-ink">
                        {formatDate(claim.primaryDeadline.date)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[9.5px] font-bold",
                        claim.primaryDeadline.daysLeft < 0
                          ? "bg-clay-700 text-white"
                          : claim.primaryDeadline.daysLeft <= 10
                            ? "bg-clay-50 text-clay-700"
                            : claim.primaryDeadline.daysLeft <= 20
                              ? "bg-gold-50 text-gold-700"
                              : "bg-sage-50 text-sage-700",
                      )}
                    >
                      {formatDaysLabel(claim.primaryDeadline.daysLeft)}
                    </span>
                  </div>
                )}

                <Button
                  asChild
                  variant="secondary"
                  size="sm"
                  className="mt-3 w-full"
                >
                  <Link href={`/dashboard?claim=${claim.id}`}>
                    <ArrowRight />
                    Open claim file
                  </Link>
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-gold-200/70 bg-gold-50/60 p-3.5">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold text-gold-800">
                <Wallet className="size-3.5" />
                Money guardrail
              </p>
              <p className="mt-1 text-[10px] leading-4 text-gold-800/80">
                Marking a claim Paid requires an amount. Marking it Denied
                recomputes the appeal window from the denial date.
              </p>
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-dashed border-line bg-canvas-deep/40 p-4">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold text-ink-muted">
              <Info className="size-3.5 text-ink-muted/70" />
              Claim preview
            </p>
            <p className="mt-1.5 text-[10.5px] leading-4 text-ink-muted">
              Select a claim to see its status, balances, and next deadline
              before recording a change.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}

function PreviewRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 text-[10px]">
      <span className="shrink-0 text-ink-muted/70">{label}</span>
      <span
        className={cn(
          "truncate text-right font-medium text-ink",
          mono && "font-mono text-[9.5px]",
        )}
        title={value}
      >
        {value}
      </span>
    </div>
  );
}
