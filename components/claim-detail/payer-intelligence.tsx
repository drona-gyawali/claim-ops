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
        <SectionHeading
          title="Payer intelligence"
          hint={claim.payerRulesVerifiedAt ? `Rules verified ${formatDate(claim.payerRulesVerifiedAt)}` : undefined}
          icon={<Info className="size-3.5" />}
        />
      )}
      <div
        className={cn(
          "overflow-hidden",
          !embedded && "rounded-xl border border-line bg-surface",
        )}
      >
        <div className="border-l-[3px] border-gold-300 bg-gold-50/40 px-4 py-3">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-surface text-gold-700 shadow-sm ring-1 ring-inset ring-gold-200">
              <Info className="size-3.5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-gold-700">
                Payer note · {claim.insurerLabel}
              </p>
              <p className="mt-1 text-[11.5px] leading-[1.7] text-ink-muted">
                {claim.payerNote}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-line px-4 py-2.5">
          <Badge
            variant={claim.requiresPriorAuth ? "gold" : "sage"}
            className="gap-1"
          >
            {claim.requiresPriorAuth ? (
              <ShieldAlert className="size-2.5" />
            ) : (
              <ShieldCheck className="size-2.5" />
            )}
            {claim.requiresPriorAuth ? "Prior auth required" : "No prior auth"}
          </Badge>
          <Badge
            variant={claim.retroAuthAllowed ? "sage" : "neutral"}
            className="gap-1"
          >
            <CheckCircle2 className="size-2.5" />
            {claim.retroAuthAllowed ? "Retro auth allowed" : "No retro auth"}
          </Badge>
          <Badge variant="outline" className="gap-1">
            <LockKeyhole className="size-2.5 text-ink-muted/70" />
            {claim.portalName}
          </Badge>
        </div>

        {claim.officialReferences.length > 0 && (
          <div className="border-t border-line px-4 py-3">
            <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.1em] text-ink-muted/70">
              <Globe2 className="size-3" />
              Official sources
            </p>
            <div className="mt-1.5 space-y-1">
              {claim.officialReferences.slice(0, 3).map((reference) => (
                <a
                  key={reference.url}
                  href={reference.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="group flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[10.5px] text-ink-muted transition-colors hover:bg-canvas-deep/40 hover:text-gold-700"
                >
                  <Building2 className="size-3 shrink-0 text-ink-muted/45 group-hover:text-gold-700" />
                  <span className="truncate">{reference.label}</span>
                  <ArrowUpRight className="ml-auto size-3 shrink-0 text-ink-muted/45 group-hover:text-gold-700" />
                </a>
              ))}
            </div>
            <p className="mt-1.5 px-1.5 text-[9px] text-ink-muted/70">
              Deadlines are compliance snapshots. Re-verify before acting on a
              live claim.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export function SectionHeading({
  title,
  hint,
  icon,
  action,
}: {
  title: string;
  hint?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-1.5">
        {icon && <span className="text-ink-muted/70">{icon}</span>}
        <h3 className="text-[10px] font-bold uppercase tracking-[0.11em] text-ink-muted">
          {title}
        </h3>
        {hint && (
          <span className="truncate text-[9.5px] text-ink-muted/70">· {hint}</span>
        )}
      </div>
      {action}
    </div>
  );
}
