"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Pencil, Scale } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateReconciliation } from "@/hooks/use-claim-actions";
import { paymentReconciliation } from "@/lib/claims/reconciliation";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Claim } from "@/lib/types";

const SOURCE_LABELS = {
  ERA_835: "ERA 835",
  MANUAL: "Manual review",
  RECORDED_PAYMENT: "Recorded payment",
  OPEN_BALANCE: "Open balance",
} as const;

interface ReconciliationForm {
  contractualAdjustment: string;
  patientResponsibility: string;
  deniedAmount: string;
  underpayment: string;
  expectedAllowed: string;
  note: string;
}

const EMPTY_FORM: ReconciliationForm = {
  contractualAdjustment: "0.00",
  patientResponsibility: "0.00",
  deniedAmount: "0.00",
  underpayment: "0.00",
  expectedAllowed: "",
  note: "",
};

function toCents(value: string): number {
  const numeric = Number.parseFloat(value);
  return Number.isFinite(numeric) ? Math.round(Math.max(numeric, 0) * 100) : 0;
}

function fromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function PaymentReconciliation({ claim }: { claim: Claim }) {
  const rec = paymentReconciliation(claim);
  const recoverable = Number.parseFloat(rec.recoverableAtRisk);
  const denied = Number.parseFloat(rec.deniedAmount);
  const underpayment = Number.parseFloat(rec.underpayment);
  const unexplained = Number.parseFloat(rec.unexplainedDifference);
  const canReview = claim.status === "PAID";

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ReconciliationForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const saveReconciliation = useUpdateReconciliation();

  useEffect(() => {
    setEditing(false);
    setFormError(null);
  }, [claim.id]);

  function startReview() {
    setForm({
      contractualAdjustment: rec.contractualAdjustment,
      patientResponsibility: rec.patientResponsibility,
      deniedAmount: rec.deniedAmount,
      underpayment: rec.underpayment,
      expectedAllowed: rec.expectedAllowed ?? "",
      note: claim.reconciliationNote ?? "",
    });
    setFormError(null);
    setEditing(true);
  }

  const remainingCents = toCents(rec.remainingBalance);
  const formClassifiedCents =
    toCents(form.contractualAdjustment) +
    toCents(form.patientResponsibility) +
    toCents(form.deniedAmount) +
    toCents(form.underpayment);
  const formUnexplainedCents = Math.max(
    remainingCents - formClassifiedCents,
    0,
  );
  const formExcessCents = Math.max(
    formClassifiedCents - remainingCents,
    0,
  );

  async function save() {
    if (formExcessCents > 0) {
      setFormError(
        `Classification exceeds the remaining balance by ${formatCurrency(
          formExcessCents / 100,
        )}.`,
      );
      return;
    }

    setFormError(null);
    try {
      await saveReconciliation.mutateAsync({
        claimId: claim.id,
        payload: {
          contractualAdjustment: toCents(form.contractualAdjustment) / 100,
          patientResponsibility:
            toCents(form.patientResponsibility) / 100,
          deniedAmount: toCents(form.deniedAmount) / 100,
          underpayment: toCents(form.underpayment) / 100,
          expectedAllowed: form.expectedAllowed.trim()
            ? toCents(form.expectedAllowed) / 100
            : null,
          note: form.note.trim() || undefined,
        },
      });
      setEditing(false);
      toast.success("Payment reconciliation saved");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not save the reconciliation.";
      setFormError(message);
      toast.error(message);
    }
  }

  const rows = [
    {
      label: "Contractual adjustment",
      hint: rec.source === "ERA_835"
        ? "Allowed amount below billed"
        : "Payer contract write-off",
      value: rec.contractualAdjustment,
      tone: "text-ink",
      badge: null as string | null,
      badgeVariant: "neutral" as const,
    },
    {
      label: "Patient responsibility",
      hint: "Deductible, copay, or coinsurance",
      value: rec.patientResponsibility,
      tone: "text-ink",
      badge: null as string | null,
      badgeVariant: "neutral" as const,
    },
    {
      label: "Denied amount",
      hint: "Payer-denied services",
      value: rec.deniedAmount,
      tone: denied > 0 ? "text-clay-700" : "text-ink",
      badge: denied > 0 ? "Denied" : null,
      badgeVariant: "clay" as const,
    },
    {
      label: "Underpayment",
      hint: "Paid below the allowed amount",
      value: rec.underpayment,
      tone: underpayment > 0 ? "text-clay-700" : "text-ink",
      badge: underpayment > 0 ? "Recoverable" : null,
      badgeVariant: "clay" as const,
    },
    {
      label: "Unexplained difference",
      hint: "Not yet classified",
      value: rec.unexplainedDifference,
      tone: unexplained > 0 ? "text-gold-800" : "text-ink",
      badge: unexplained > 0 ? "Review" : null,
      badgeVariant: "gold" as const,
    },
  ];

  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
          Payment reconciliation
        </h3>
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[9px] text-ink-muted/60">
            {SOURCE_LABELS[rec.source]}
          </span>
          {canReview && !editing && (
            <Button
              variant="ghost"
              size="xs"
              onClick={startReview}
              className="-mr-1 h-6 px-1.5 text-[9px] text-ink-muted"
            >
              <Pencil />
              Review
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        <div className="flex items-start gap-3 border-b border-line/70 bg-canvas-deep/30 px-4 py-3">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-ink text-gold-300">
            <Scale className="size-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11.5px] font-semibold text-ink">
              Payment reconciliation review
            </p>
            <p className="mt-0.5 text-[9.5px] leading-4 text-ink-muted/80">
              Enter adjustment amounts from the ERA 835 or manually classify
              the remaining balance. Any unclassified amount will be calculated
              automatically.
            </p>
          </div>
        </div>

        {editing ? (
          <div className="px-4 pb-3 pt-3">
            <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
              <MoneyField
                id="recon-contractual"
                label="Contractual adjustment"
                value={form.contractualAdjustment}
                onChange={(value) =>
                  setForm((prev) => ({
                    ...prev,
                    contractualAdjustment: value,
                  }))
                }
              />
              <MoneyField
                id="recon-patient"
                label="Patient responsibility"
                value={form.patientResponsibility}
                onChange={(value) =>
                  setForm((prev) => ({
                    ...prev,
                    patientResponsibility: value,
                  }))
                }
              />
              <MoneyField
                id="recon-denied"
                label="Denied amount"
                value={form.deniedAmount}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, deniedAmount: value }))
                }
              />
              <MoneyField
                id="recon-underpayment"
                label="Underpayment"
                value={form.underpayment}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, underpayment: value }))
                }
              />
            </div>

            <div className="mt-2.5">
              <MoneyField
                id="recon-allowed"
                label="Expected allowed (optional)"
                value={form.expectedAllowed}
                placeholder="From ERA 835"
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, expectedAllowed: value }))
                }
              />
            </div>

            <div className="mt-2.5">
              <Label
                htmlFor="recon-note"
                className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-muted/70"
              >
                Review note
              </Label>
              <Textarea
                id="recon-note"
                rows={2}
                value={form.note}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, note: event.target.value }))
                }
                placeholder="Optional context for this classification"
                className="min-h-0 resize-none text-[11px]"
              />
            </div>

            <div className="mt-3 flex items-center justify-between rounded-lg border border-line bg-canvas-deep/30 px-3 py-2 text-[10px]">
              <span className="text-ink-muted">
                Remaining{" "}
                <span className="font-semibold tabular-nums text-ink">
                  {formatCurrency(remainingCents / 100)}
                </span>
              </span>
              <span
                className={cn(
                  "font-semibold tabular-nums",
                  formExcessCents > 0
                    ? "text-clay-700"
                    : formUnexplainedCents > 0
                      ? "text-gold-800"
                      : "text-sage-700",
                )}
              >
                {formExcessCents > 0
                  ? `${formatCurrency(formExcessCents / 100)} over`
                  : `${formatCurrency(formUnexplainedCents / 100)} unexplained`}
              </span>
            </div>

            {formError && (
              <p className="mt-2 text-[10px] font-medium text-clay-700">
                {formError}
              </p>
            )}

            <div className="mt-3 flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditing(false)}
                disabled={saveReconciliation.isPending}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={save}
                loading={saveReconciliation.isPending}
                disabled={formExcessCents > 0}
              >
                Save classification
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="px-4 pb-1 pt-3">
              <p className="text-[10.5px] leading-4 text-ink-muted">
                {recoverable > 0 ? (
                  <>
                    Only{" "}
                    <span className="font-semibold text-clay-700">
                      {formatCurrency(recoverable)}
                    </span>{" "}
                    is potentially recoverable. Contractual and patient amounts
                    are excluded from revenue at risk.
                  </>
                ) : rec.source === "OPEN_BALANCE" ? (
                  <>
                    This unpaid balance remains at risk until the claim is
                    adjudicated, corrected, or appealed.
                  </>
                ) : rec.source === "ERA_835" || rec.source === "MANUAL" ? (
                  <>
                    The balance is fully classified. Contractual and patient
                    amounts are excluded from revenue at risk.
                  </>
                ) : (
                  <>
                    No recoverable difference detected. The unpaid difference
                    is treated as a contractual adjustment, not revenue at
                    risk.
                  </>
                )}
              </p>

              <dl className="mt-3 divide-y divide-dashed divide-line/80 border-t border-dashed border-line/80">
                {rows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <dt className="min-w-0">
                      <p className="text-[10.5px] font-medium text-ink-muted">
                        {row.label}
                      </p>
                      <p className="text-[9px] text-ink-muted/60">
                        {row.hint}
                      </p>
                    </dt>
                    <dd
                      className={cn(
                        "flex shrink-0 items-center gap-1.5 text-[11px] font-semibold tabular-nums",
                        row.tone,
                      )}
                    >
                      {formatCurrency(row.value)}
                      {row.badge && (
                        <Badge
                          variant={row.badgeVariant}
                          className="px-1.5 py-0 text-[8px] font-semibold uppercase tracking-[0.04em]"
                        >
                          {row.badge}
                        </Badge>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </>
        )}

        <div className="mt-2 grid grid-cols-4 divide-x divide-line/70 border-t border-line/70 bg-canvas-deep/25">
          <SummaryCell label="Billed" value={formatCurrency(rec.billed)} />
          <SummaryCell
            label="Paid"
            value={formatCurrency(rec.paid)}
            tone="text-sage-700"
          />
          <SummaryCell
            label="Remaining"
            value={formatCurrency(rec.remainingBalance)}
          />
          <SummaryCell
            label="At risk"
            value={
              recoverable > 0 ? formatCurrency(recoverable) : "None"
            }
            tone={recoverable > 0 ? "text-clay-700" : "text-sage-700"}
            icon={recoverable > 0 ? undefined : CheckCircle2}
          />
        </div>

        <div className="border-t border-line/60 px-4 py-2.5">
          <p className="text-[9px] leading-4 text-ink-muted/70">{rec.note}</p>
          {(rec.reviewedBy || rec.reviewedAt) && (
            <p className="mt-0.5 text-[9px] leading-4 text-ink-muted/60">
              Reviewed by {rec.reviewedBy ?? "billing"}
              {rec.reviewedAt ? ` · ${formatDate(rec.reviewedAt)}` : ""}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function MoneyField({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <Label
        htmlFor={id}
        className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-muted/70"
      >
        {label}
      </Label>
      <div className="relative">
        <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-ink-muted/60">
          $
        </span>
        <Input
          id={id}
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 pl-6 text-right text-[11px] tabular-nums"
        />
      </div>
    </div>
  );
}

function SummaryCell({
  label,
  value,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  tone?: string;
  icon?: typeof CheckCircle2;
}) {
  return (
    <div className="px-3 py-2.5">
      <p className="text-[8px] font-semibold uppercase tracking-[0.06em] text-ink-muted/70">
        {label}
      </p>
      <p
        className={cn(
          "mt-0.5 flex items-center gap-1 text-[10.5px] font-semibold tabular-nums text-ink",
          tone,
        )}
      >
        {Icon && <Icon className="size-3" />}
        {value}
      </p>
    </div>
  );
}
