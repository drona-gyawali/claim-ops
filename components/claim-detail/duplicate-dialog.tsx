"use client";

import { useEffect, useState } from "react";
import { Archive, AlertCircle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMarkDuplicate } from "@/hooks/use-claim-actions";
import type { ClaimDetail } from "@/lib/types";

interface DuplicateDialogProps {
  claim: ClaimDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DuplicateDialog({
  claim,
  open,
  onOpenChange,
}: DuplicateDialogProps) {
  const markDuplicate = useMarkDuplicate();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setNote("");
    setError(null);
  }, [open, claim.id]);

  const confirm = async () => {
    setError(null);
    try {
      await markDuplicate.mutateAsync({
        claimId: claim.id,
        note: note.trim() || undefined,
      });
      toast.success("Duplicate claim voided");
      onOpenChange(false);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not void the claim.",
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="border-b border-line px-5 py-4 pr-14">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-canvas-deep/50 text-ink-muted">
              <Archive className="size-4" />
            </span>
            <div>
              <DialogTitle>Void this duplicate claim?</DialogTitle>
              <DialogDescription className="mt-1">
                The claim will be marked voided and removed from the active
                queue. Its denial, audit trail, and report stay available.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 px-5 py-4">
          <div className="flex items-start gap-2.5 rounded-lg border border-line bg-canvas/60 px-3 py-2.5">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-sage-600" />
            <p className="text-[12.5px] leading-5 text-ink-muted">
              Nothing is deleted, and no new claim is sent to the payer. The
              payer already denied this claim as a duplicate, so work the
              original claim for this service.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="duplicate-note">
              Note <span className="font-normal text-ink-muted">(optional)</span>
            </Label>
            <Textarea
              id="duplicate-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Original claim ID or reference, if known"
              maxLength={1000}
              rows={3}
              className="text-[13px]"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-clay-200 bg-clay-50 px-3 py-2 text-[12px] leading-5 text-clay-800">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
              {error}
            </div>
          )}
        </div>

        <DialogFooter className="border-t border-line px-5 py-3">
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={markDuplicate.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={() => void confirm()}
            loading={markDuplicate.isPending}
            disabled={markDuplicate.isPending}
          >
            <Archive />
            Void duplicate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
