"use client";

import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Globe2,
  Info,
  LockKeyhole,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { ClaimDetail } from "@/lib/types";

export function PayerIntelligence({
  claim,
  embedded,
}: {
  claim: ClaimDetail;
  embedded?: boolean;
}) {
  return (
    <section>
      {!embedded && (
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-[14px] font-medium text-ink">Payer rules</h3>
          {claim.payerRulesVerifiedAt && (
            <span className="text-[12px] text-ink-muted">
              Verified {formatDate(claim.payerRulesVerifiedAt)}
            </span>
          )}
        </div>
      )}
      <div
        className={cn(
          "overflow-hidden",
          !embedded && "rounded-xl border border-line bg-surface",
        )}
      >
        <div className="border-l-2 border-gold-300 bg-gold-50/40 px-3.5 py-3">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-surface text-gold-700 ring-1 ring-inset ring-gold-200">
              <Info className="size-4" />
            </span>
            <div>
              <p className="text-[12px] font-medium text-ink-muted">
                Payer note · {claim.insurerLabel}
              </p>
              <p className="mt-1 text-[13px] leading-5 text-ink">
                {claim.payerNote}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-line px-3.5 py-2.5">
          <Badge
            variant={claim.requiresPriorAuth ? "gold" : "sage"}
            className="gap-1 text-[12px]"
          >
            {claim.requiresPriorAuth ? (
              <ShieldAlert className="size-3.5" />
            ) : (
              <ShieldCheck className="size-3.5" />
            )}
            {claim.requiresPriorAuth ? "Prior auth required" : "No prior auth"}
          </Badge>
          <Badge
            variant={claim.retroAuthAllowed ? "sage" : "neutral"}
            className="gap-1 text-[12px]"
          >
            <CheckCircle2 className="size-3.5" />
            {claim.retroAuthAllowed ? "Retro auth allowed" : "No retro auth"}
          </Badge>
          <Badge variant="outline" className="gap-1 text-[12px]">
            <LockKeyhole className="size-3.5 text-ink-muted" />
            {claim.portalName}
          </Badge>
        </div>

        {claim.officialReferences.length > 0 && (
          <div className="border-t border-line px-3.5 py-3">
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-ink-muted">
              <Globe2 className="size-3.5" />
              Official sources
            </p>
            <div className="mt-1.5 space-y-1">
              {claim.officialReferences.slice(0, 3).map((reference) => (
                <a
                  key={reference.url}
                  href={reference.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="group flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[13px] text-ink-muted transition-colors hover:bg-canvas-deep/40 hover:text-gold-700"
                >
                  <Building2 className="size-3.5 shrink-0 text-ink-muted group-hover:text-gold-700" />
                  <span className="truncate">{reference.label}</span>
                  <ArrowUpRight className="ml-auto size-3.5 shrink-0 text-ink-muted group-hover:text-gold-700" />
                </a>
              ))}
            </div>
            <p className="mt-1.5 px-1.5 text-[12px] leading-5 text-ink-muted">
              Deadlines are compliance snapshots. Re-verify before acting on a
              live claim.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
