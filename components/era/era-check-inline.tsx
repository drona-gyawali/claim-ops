"use client";

import { RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/claims/status-badge";
import { EraCheckFlow } from "@/components/era/era-check-flow";
import type { Claim } from "@/lib/types";

interface EraCheckInlineProps {
  claim: Claim;
  started: boolean;
  onStart: () => void;
  onOpenClaim?: () => void;
}

export function EraCheckInline({
  claim,
  started,
  onStart,
  onOpenClaim,
}: EraCheckInlineProps) {
  if (started) {
    return <EraCheckFlow claim={claim} compact onOpenClaim={onOpenClaim} />;
  }

  return (
    <div className="rounded-xl border border-line bg-gold-50/30 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface text-gold-700 shadow-sm ring-1 ring-inset ring-gold-200">
            <RefreshCw className="size-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[12.5px] font-semibold text-ink">
                Payer status
              </p>
              <StatusBadge status={claim.status} dot={false} />
            </div>
            <p className="mt-0.5 max-w-[330px] text-[11px] leading-5 text-ink-muted">
              Pull the latest ERA 835 response from {claim.insurerLabel}. The
              claim will update automatically with the payer&apos;s decision.
            </p>
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] text-ink-muted/70">
          <ShieldCheck className="size-3 text-sage-700" />
          Simulated connection · no live payer contacted
        </span>
        <Button size="sm" onClick={onStart}>
          <RefreshCw />
          Check insurance status
        </Button>
      </div>
    </div>
  );
}
