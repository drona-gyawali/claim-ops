import { CheckCircle2, Scale } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { paymentReconciliation } from "@/lib/claims/reconciliation";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Claim } from "@/lib/types";

const SOURCE_LABELS = {
  RECORDED_PAYMENT: "Recorded payment",
  OPEN_BALANCE: "Open balance",
} as const;

export function PaymentReconciliation({ claim }: { claim: Claim }) {
  const rec = paymentReconciliation(claim);
  const recoverable = Number.parseFloat(rec.recoverableAtRisk);
  const denied = Number.parseFloat(rec.deniedAmount);
  const underpayment = Number.parseFloat(rec.underpayment);
  const unexplained = Number.parseFloat(rec.unexplainedDifference);

  const rows = [
    {
      label: "Contractual adjustment",
      hint: rec.expectedAllowed
        ? "Billed minus ERA allowed amount"
        : "Estimated write-off from payment",
      value: rec.contractualAdjustment,
      tone: "text-ink",
      badge: null as string | null,
      badgeVariant: "neutral" as const,
    },
    {
      label: "Patient responsibility",
      hint: "Patient balance, if any",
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
      hint: "Paid below the ERA allowed amount",
      value: rec.underpayment,
      tone: underpayment > 0 ? "text-clay-700" : "text-ink",
      badge: underpayment > 0 ? "Recoverable" : null,
      badgeVariant: "clay" as const,
    },
    {
      label: "Unexplained difference",
      hint: "Unmatched after known adjustments",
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
        <span className="truncate text-[9px] text-ink-muted/60">
          {SOURCE_LABELS[rec.source]}
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        <div className="flex items-start gap-3 border-b border-line/70 bg-canvas-deep/30 px-4 py-3">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-ink text-gold-300">
            <Scale className="size-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11.5px] font-semibold text-ink">
              Not every unpaid dollar is lost revenue
            </p>
            <p className="mt-0.5 text-[9.5px] leading-4 text-ink-muted/80">
              {rec.source === "RECORDED_PAYMENT"
                ? rec.expectedAllowed
                  ? `ERA allowed ${formatCurrency(rec.expectedAllowed)}`
                  : "Classified from the recorded payment"
                : "Unpaid balance on an open claim"}
            </p>
          </div>
        </div>

        <div className="px-4 pb-1 pt-3">
          <p className="text-[10.5px] leading-4 text-ink-muted">
            {recoverable > 0 ? (
              <>
                Only{" "}
                <span className="font-semibold text-clay-700">
                  {formatCurrency(recoverable)}
                </span>{" "}
                is potentially recoverable. Contractual and patient amounts are
                excluded from revenue at risk.
              </>
            ) : rec.expectedAllowed ? (
              <>
                Payment matches the allowed amount. Nothing is counted as
                revenue at risk.
              </>
            ) : (
              <>
                No recoverable difference detected. The unpaid difference is
                treated as a contractual adjustment, not revenue at risk.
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
                  <p className="text-[9px] text-ink-muted/60">{row.hint}</p>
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

        <div className="mt-2 grid grid-cols-3 divide-x divide-line/70 border-t border-line/70 bg-canvas-deep/25">
          <div className="px-3 py-2.5">
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted/70">
              Billed
            </p>
            <p className="mt-0.5 text-[11px] font-semibold tabular-nums text-ink">
              {formatCurrency(rec.billed)}
            </p>
          </div>
          <div className="px-3 py-2.5">
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted/70">
              Paid to date
            </p>
            <p className="mt-0.5 text-[11px] font-semibold tabular-nums text-sage-700">
              {formatCurrency(rec.paid)}
            </p>
          </div>
          <div className="px-3 py-2.5">
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted/70">
              Recoverable at risk
            </p>
            <p
              className={cn(
                "mt-0.5 flex items-center gap-1 text-[11px] font-semibold tabular-nums",
                recoverable > 0 ? "text-clay-700" : "text-sage-700",
              )}
            >
              {recoverable > 0 ? (
                formatCurrency(recoverable)
              ) : (
                <>
                  <CheckCircle2 className="size-3" />
                  None
                </>
              )}
            </p>
          </div>
        </div>

        <p className="border-t border-line/60 px-4 py-2.5 text-[9px] leading-4 text-ink-muted/70">
          {rec.note}
        </p>
      </div>
    </section>
  );
}
