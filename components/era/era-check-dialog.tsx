"use client";

import { Activity } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { EraCheckFlow } from "@/components/era/era-check-flow";
import type { Claim } from "@/lib/types";

interface EraCheckDialogProps {
  claim: Claim | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenClaim?: (claim: Claim) => void;
}

export function EraCheckDialog({
  claim,
  open,
  onOpenChange,
  onOpenClaim,
}: EraCheckDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {claim && (
        <DialogContent className="max-w-[580px] gap-0 p-0">
          <DialogHeader className="border-b border-line px-5 py-4 pr-14">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-gold-50 text-gold-700 ring-1 ring-inset ring-gold-200">
                <Activity className="size-5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <DialogTitle>ERA 835 status check</DialogTitle>
                  <Badge variant="neutral" className="text-[9px] uppercase tracking-[0.08em]">
                    Simulated
                  </Badge>
                </div>
                <DialogDescription>
                  Fetch the payer&apos;s latest adjudication for this claim.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="max-h-[calc(90vh-86px)] overflow-y-auto px-5 py-4 scrollbar-thin">
            <EraCheckFlow
              key={claim.id}
              claim={claim}
              onOpenClaim={
                onOpenClaim
                  ? () => {
                      onOpenChange(false);
                      onOpenClaim(claim);
                    }
                  : undefined
              }
            />
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
