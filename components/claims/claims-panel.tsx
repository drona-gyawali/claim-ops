"use client";

import Link from "next/link";
import {
  AlertCircle,
  ClipboardList,
  Loader2,
  Plus,
  RefreshCcw,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ClaimsFilters } from "@/components/claims/claims-filters";
import { ClaimsTable, type SortKey, type SortState } from "@/components/claims/claims-table";
import { LoadMore } from "@/components/claims/load-more";
import { STATUS_ORDER } from "@/lib/formatters";
import type { Claim, ClaimFilters } from "@/lib/types";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

interface ClaimsPanelProps {
  claims: Claim[];
  total: number;
  filters: ClaimFilters;
  activeClaimId: string | null;
  loading: boolean;
  loadingMore: boolean;
  dimmed: boolean;
  hasMore: boolean;
  error: Error | null;
  onFilterChange: (patch: Partial<ClaimFilters>) => void;
  onClearFilters: () => void;
  onRetry: () => void;
  onLoadMore: () => void;
  onOpenClaim: (claim: Claim) => void;
  onEraCheck: (claim: Claim) => void;
  onDownload: (claim: Claim) => void;
}

function sortClaims(claims: Claim[], sort: SortState | null): Claim[] {
  if (!sort) return claims;
  const direction = sort.direction === "asc" ? 1 : -1;
  return [...claims].sort((a, b) => {
    let delta = 0;
    switch (sort.key) {
      case "patient":
        delta = a.patientName.localeCompare(b.patientName);
        break;
      case "insurer":
        delta = a.insurerLabel.localeCompare(b.insurerLabel);
        break;
      case "serviceDate":
        delta = a.serviceDate.localeCompare(b.serviceDate);
        break;
      case "amount":
        delta = Number.parseFloat(a.amountBilled) - Number.parseFloat(b.amountBilled);
        break;
      case "status":
        delta = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
        break;
      case "deadline":
        delta =
          (a.primaryDeadline?.daysLeft ?? Number.MAX_SAFE_INTEGER) -
          (b.primaryDeadline?.daysLeft ?? Number.MAX_SAFE_INTEGER);
        break;
      default:
        delta = 0;
    }
    return delta * direction;
  });
}

export function ClaimsPanel({
  claims,
  total,
  filters,
  activeClaimId,
  loading,
  loadingMore,
  dimmed,
  hasMore,
  error,
  onFilterChange,
  onClearFilters,
  onRetry,
  onLoadMore,
  onOpenClaim,
  onEraCheck,
  onDownload,
}: ClaimsPanelProps) {
  const [sort, setSort] = useState<SortState | null>({
    key: "deadline",
    direction: "asc",
  });

  const sorted = useMemo(() => sortClaims(claims, sort), [claims, sort]);

  const handleSort = (key: SortKey) => {
    setSort((previous) => {
      if (!previous || previous.key !== key) {
        return { key, direction: "asc" };
      }
      if (previous.direction === "asc") {
        return { key, direction: "desc" };
      }
      return null;
    });
  };

  const hasFilters = Boolean(
    filters.search ||
      (filters.status && filters.status !== "ALL") ||
      (filters.insurer && filters.insurer !== "ALL") ||
      (filters.urgency && filters.urgency !== "ALL"),
  );

  return (
    <Card className="overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line/70 px-5 pb-4 pt-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-[21px] font-semibold tracking-[-0.02em] text-ink">
              Claims
            </h2>
            <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-canvas-deep/60 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-ink-muted">
              {total}
            </span>
            {loading && (
              <Loader2 className="size-3 animate-spin text-ink-muted/50" />
            )}
          </div>
          <p className="mt-1 text-[10.5px] text-ink-muted">
            Earliest deadline first
          </p>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="text-[11px] font-semibold text-gold-800 underline-offset-4 hover:underline"
          >
            Reset view
          </button>
        )}
      </div>

      <ClaimsFilters
        filters={filters}
        onChange={onFilterChange}
        onClear={onClearFilters}
      />

      {error ? (
        <ErrorState message={error.message} onRetry={onRetry} />
      ) : claims.length === 0 ? (
        <EmptyState
          hasFilters={hasFilters}
          onClearFilters={onClearFilters}
        />
      ) : (
        <>
          <div
            className={cn(
              "overflow-x-auto bg-surface scrollbar-thin",
              dimmed && "pointer-events-none",
            )}
          >
            <ClaimsTable
              claims={sorted}
              activeClaimId={activeClaimId}
              sort={sort}
              onSort={handleSort}
              onOpenClaim={onOpenClaim}
              onEraCheck={onEraCheck}
              onDownload={onDownload}
              dimmed={dimmed}
            />
          </div>
          <LoadMore
            loaded={claims.length}
            total={total}
            hasMore={hasMore}
            loading={loadingMore}
            onLoadMore={onLoadMore}
          />
        </>
      )}
    </Card>
  );
}

function EmptyState({
  hasFilters,
  onClearFilters,
}: {
  hasFilters: boolean;
  onClearFilters: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl border border-line bg-canvas-deep/40">
        <ClipboardList className="size-5 text-ink-muted/60" />
      </div>
      <h3 className="mt-4 font-display text-[18px] font-semibold text-ink">
        No claims here
      </h3>
      <p className="mt-1 max-w-sm text-[11.5px] leading-5 text-ink-muted">
        {hasFilters
          ? "Try a broader filter or reset the view."
          : "Create a claim to start the queue."}
      </p>
      <div className="mt-5 flex items-center gap-2">
        {hasFilters && (
          <Button variant="secondary" size="sm" onClick={onClearFilters}>
            <RefreshCcw />
            Reset view
          </Button>
        )}
        <Button asChild size="sm">
          <Link href="/admin">
            <Plus />
            New claim
          </Link>
        </Button>
      </div>
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl border border-clay-200 bg-clay-50">
        <AlertCircle className="size-5 text-clay-600" />
      </div>
      <h3 className="mt-3 font-display text-[18px] font-semibold text-ink">
        Could not load claims
      </h3>
      <p className="mt-1 max-w-sm text-[11.5px] text-ink-muted">{message}</p>
      <Button variant="secondary" size="sm" onClick={onRetry} className="mt-4">
        <RefreshCcw />
        Try again
      </Button>
    </div>
  );
}
