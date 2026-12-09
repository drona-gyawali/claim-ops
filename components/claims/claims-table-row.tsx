"use client";

import { ChevronRight, Download, RefreshCw } from "lucide-react";
import { TableCell, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { StatusBadge } from "@/components/claims/status-badge";
import { UrgencyBadge } from "@/components/claims/urgency-badge";
import { INSURER_SHORT_LABELS } from "@/lib/constants";
import {
  amountAtRisk,
  formatCurrency,
  formatDateNumeric,
  initials,
  isTerminalStatus,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Claim } from "@/lib/types";

const AVATARS = [
  "bg-gold-50 text-gold-800 ring-gold-100",
  "bg-sage-50 text-sage-700 ring-sage-100",
  "bg-canvas-deep/70 text-ink-muted ring-line",
  "bg-clay-50 text-clay-700 ring-clay-100",
];

function avatarStyle(name: string) {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash + name.charCodeAt(index)) % AVATARS.length;
  }
  return AVATARS[hash];
}

interface ClaimsTableRowProps {
  claim: Claim;
  active: boolean;
  onOpen: (claim: Claim) => void;
  onEraCheck: (claim: Claim) => void;
  onDownload: (claim: Claim) => void;
}

export function ClaimsTableRow({
  claim,
  active,
  onOpen,
  onEraCheck,
  onDownload,
}: ClaimsTableRowProps) {
  const terminal = isTerminalStatus(claim.status);
  const expired = claim.urgency === "EXPIRED" && !terminal;
  const paid = claim.status === "PAID";
  const canCheck = claim.status === "PENDING" || claim.status === "RESUBMITTED";
  const atRisk = amountAtRisk(claim);

  return (
    <TableRow
      onClick={() => onOpen(claim)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(claim);
        }
      }}
      tabIndex={0}
      aria-label={`Open claim for ${claim.patientName}`}
      className={cn(
        "group h-[62px] cursor-pointer border-line/60 transition-colors focus-visible:bg-gold-50/50 focus-visible:outline-none",
        expired && "bg-clay-50/25",
        active && "bg-gold-50/55",
      )}
    >
      <TableCell className="relative">
        {(expired || active) && (
          <span
            className={cn(
              "absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full",
              active ? "bg-gold-500" : "bg-clay-500",
            )}
          />
        )}
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ring-1 ring-inset",
              avatarStyle(claim.patientName),
            )}
          >
            {initials(claim.patientName)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-semibold text-ink">
              {claim.patientName}
            </p>
            <p className="truncate text-[10px] text-ink-muted/80">
              {claim.serviceType}
            </p>
          </div>
        </div>
      </TableCell>

      <TableCell>
        <div className="min-w-0">
          <p className="truncate text-[11.5px] font-medium text-ink">
            {INSURER_SHORT_LABELS[claim.insurer] ?? claim.insurerLabel}
          </p>
          <p className="truncate text-[10px] text-ink-muted/75">
            {claim.denialCode
              ? claim.denialCode
              : claim.providerName}
          </p>
        </div>
      </TableCell>

      <TableCell>
        <div>
          <p className="text-[11.5px] font-medium tabular-nums text-ink">
            {formatDateNumeric(claim.serviceDate)}
          </p>
          <p className="text-[10px] text-ink-muted/75">
            {claim.placeOfService === "02"
              ? "Telehealth"
              : claim.placeOfService === "11"
                ? "Office"
                : "—"}
          </p>
        </div>
      </TableCell>

      <TableCell className="text-right">
        <p className="text-[12.5px] font-semibold tabular-nums text-ink">
          {formatCurrency(claim.amountBilled)}
        </p>
        {paid ? (
          <p className="text-[10px] font-medium tabular-nums text-sage-700">
            Paid {formatCurrency(claim.amountPaid)}
          </p>
        ) : atRisk > 0 && !terminal ? (
          <p className="text-[10px] tabular-nums text-clay-600">
            Risk {formatCurrency(atRisk)}
          </p>
        ) : (
          <p className="text-[10px] text-ink-muted/40">—</p>
        )}
      </TableCell>

      <TableCell>
        <StatusBadge status={claim.status} />
      </TableCell>

      <TableCell>
        <UrgencyBadge claim={claim} showKind />
      </TableCell>

      <TableCell className="pr-4 text-right">
        <div
          className="flex items-center justify-end"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          {canCheck ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onEraCheck(claim)}
                  className="text-ink-muted/60 hover:bg-gold-50 hover:text-gold-800"
                  aria-label={`Check payer status for ${claim.patientName}`}
                >
                  <RefreshCw className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Check payer status</TooltipContent>
            </Tooltip>
          ) : paid ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onDownload(claim)}
                  className="text-ink-muted/60 hover:bg-canvas-deep/60 hover:text-ink"
                  aria-label="Download claim PDF"
                >
                  <Download className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Download claim report</TooltipContent>
            </Tooltip>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => onOpen(claim)}
              className="text-ink-muted/50 hover:bg-canvas-deep/60 hover:text-ink"
              aria-label={`Open claim for ${claim.patientName}`}
            >
              <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}
