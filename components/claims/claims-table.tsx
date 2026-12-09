"use client";

import { ArrowUpDown, ChevronDown, ChevronUp } from "lucide-react";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ClaimsTableRow } from "@/components/claims/claims-table-row";
import { cn } from "@/lib/utils";
import type { Claim } from "@/lib/types";

export type SortKey =
  | "patient"
  | "insurer"
  | "serviceDate"
  | "amount"
  | "status"
  | "deadline";

export interface SortState {
  key: SortKey;
  direction: "asc" | "desc";
}

interface ClaimsTableProps {
  claims: Claim[];
  activeClaimId: string | null;
  sort: SortState | null;
  onSort: (key: SortKey) => void;
  onOpenClaim: (claim: Claim) => void;
  onEraCheck: (claim: Claim) => void;
  onDownload: (claim: Claim) => void;
  dimmed?: boolean;
}

const COLUMNS: Array<{
  key: SortKey | null;
  label: string;
  className: string;
  alignRight?: boolean;
}> = [
  { key: "patient", label: "Patient", className: "w-[240px] pl-5" },
  { key: "insurer", label: "Payer", className: "w-[160px]" },
  { key: "serviceDate", label: "Service", className: "w-[128px]" },
  {
    key: "amount",
    label: "Billed",
    className: "w-[108px] text-right",
    alignRight: true,
  },
  { key: "status", label: "Status", className: "w-[132px]" },
  { key: "deadline", label: "Deadline", className: "w-[126px]" },
  { key: null, label: "", className: "w-[64px] pr-4 text-right" },
];

export function ClaimsTable({
  claims,
  activeClaimId,
  sort,
  onSort,
  onOpenClaim,
  onEraCheck,
  onDownload,
  dimmed,
}: ClaimsTableProps) {
  return (
    <div className="relative">
      <Table className="min-w-[900px] table-fixed">
        <TableHeader>
          <TableRow className="border-line/70 bg-canvas-deep/25 hover:bg-canvas-deep/25">
            {COLUMNS.map((column) => {
              const active = column.key !== null && sort?.key === column.key;
              const ariaSort =
                column.key === null
                  ? undefined
                  : active
                    ? sort?.direction === "asc"
                      ? "ascending"
                      : "descending"
                    : "none";
              return (
                <TableHead
                  key={column.label || "actions"}
                  aria-sort={ariaSort}
                  className={cn(
                    "h-9 border-b border-line/70 text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-muted/70",
                    column.className,
                  )}
                >
                  {column.key ? (
                    <button
                      type="button"
                      onClick={() => onSort(column.key as SortKey)}
                      className={cn(
                        "group/sort inline-flex items-center gap-1 rounded text-left uppercase tracking-[0.1em] transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40",
                        column.alignRight && "ml-auto",
                        active && "text-gold-800",
                      )}
                    >
                      {column.label}
                      {active ? (
                        sort?.direction === "asc" ? (
                          <ChevronUp className="size-3 text-gold-600" />
                        ) : (
                          <ChevronDown className="size-3 text-gold-600" />
                        )
                      ) : (
                        <ArrowUpDown className="size-2.5 opacity-0 transition-opacity group-hover/sort:opacity-60" />
                      )}
                    </button>
                  ) : (
                    column.label
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody
          className={cn(
            "transition-opacity duration-200",
            dimmed && "pointer-events-none opacity-40",
          )}
        >
          {claims.map((claim) => (
            <ClaimsTableRow
              key={claim.id}
              claim={claim}
              active={claim.id === activeClaimId}
              onOpen={onOpenClaim}
              onEraCheck={onEraCheck}
              onDownload={onDownload}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
