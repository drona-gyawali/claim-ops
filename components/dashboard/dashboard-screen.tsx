"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, RefreshCcw } from "lucide-react";
import { toast } from "sonner";
import { KpiCardGrid } from "@/components/dashboard/kpi-card-grid";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { ClaimsPanel, sortClaims } from "@/components/claims/claims-panel";
import type { SortKey, SortState } from "@/components/claims/claims-table";
import { ClaimDetailSheet } from "@/components/claim-detail/claim-detail-sheet";
import { EraCheckDialog } from "@/components/era/era-check-dialog";
import { Button } from "@/components/ui/button";
import { useDashboard } from "@/hooks/use-dashboard";
import { useClaims } from "@/hooks/use-claims";
import { CLAIM_STATUS_VALUES, INSURER_VALUES, URGENCY_VALUES } from "@/lib/domain";
import { downloadClaimPdf } from "@/lib/api";
import type {
  Claim,
  ClaimFilters,
  ClaimStatus,
  Insurer,
  Urgency,
} from "@/lib/types";

function pick<T extends string>(
  values: readonly T[],
  value: string | null,
): T | undefined {
  if (value && (values as readonly string[]).includes(value)) {
    return value as T;
  }
  return undefined;
}

export function DashboardScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramsString = searchParams.toString();

  const filters = useMemo<ClaimFilters>(() => {
    const params = new URLSearchParams(paramsString);
    return {
      search: params.get("search")?.trim() || undefined,
      status: pick<ClaimStatus>(CLAIM_STATUS_VALUES, params.get("status")),
      insurer: pick<Insurer>(INSURER_VALUES, params.get("insurer")),
      urgency: pick<Urgency>(URGENCY_VALUES, params.get("urgency")),
    };
  }, [paramsString]);

  const claimId = searchParams.get("claim");
  const [eraClaim, setEraClaim] = useState<Claim | null>(null);
  const [sort, setSort] = useState<SortState | null>({
    key: "deadline",
    direction: "asc",
  });

  const dashboard = useDashboard();
  const claimsQuery = useClaims(filters);

  const claims = useMemo(
    () => claimsQuery.data?.pages.flatMap((page) => page.claims) ?? [],
    [claimsQuery.data],
  );
  const sortedClaims = useMemo(() => sortClaims(claims, sort), [claims, sort]);
  const total = claimsQuery.data?.pages[0]?.total ?? 0;

  const initialLoading =
    (dashboard.isLoading && !dashboard.data) ||
    (claimsQuery.isLoading && !claimsQuery.data);

  const updateUrl = useCallback(
    (mutate: (params: URLSearchParams) => void, mode: "push" | "replace" = "replace") => {
      const params = new URLSearchParams(paramsString);
      mutate(params);
      const query = params.toString();
      const url = query ? `/dashboard?${query}` : "/dashboard";
      if (mode === "push") router.push(url, { scroll: false });
      else router.replace(url, { scroll: false });
    },
    [paramsString, router],
  );

  const handleFilterChange = (patch: Partial<ClaimFilters>) => {
    updateUrl((params) => {
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined || value === "" || value === "ALL") {
          params.delete(key);
        } else {
          params.set(key, String(value));
        }
      }
    });
  };

  const clearFilters = () => {
    updateUrl((params) => {
      params.delete("search");
      params.delete("status");
      params.delete("insurer");
      params.delete("urgency");
    });
  };

  const openClaim = (claim: Claim) => {
    updateUrl((params) => params.set("claim", claim.id), "push");
  };

  const closeClaim = () => {
    updateUrl((params) => params.delete("claim"));
  };

  const navigateClaim = (claim: Claim) => {
    updateUrl((params) => params.set("claim", claim.id));
  };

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

  const handleDownload = (claim: Claim) => {
    toast.promise(downloadClaimPdf(claim.id), {
      loading: "Preparing report",
      success: "Claim report downloaded",
      error: "Could not generate the report",
    });
  };

  if (initialLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] px-6 py-6 lg:px-8">
      {dashboard.data ? (
        <KpiCardGrid
          summary={dashboard.data}
          filters={filters}
          onFilterChange={handleFilterChange}
        />
      ) : (
        <div className="rounded-2xl border border-clay-200 bg-clay-50/70 p-4">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-clay-100 text-clay-700">
                <AlertCircle className="size-4" />
              </span>
              <div>
                <p className="text-[12px] font-semibold text-clay-800">
                  Metrics unavailable
                </p>
                <p className="text-[10.5px] text-clay-700/80">
                  {dashboard.error?.message ?? "Could not load summary totals."}
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => dashboard.refetch()}
            >
              <RefreshCcw />
              Retry
            </Button>
          </div>
        </div>
      )}

      <div className="mt-4">
        <ClaimsPanel
          claims={sortedClaims}
          total={total}
          filters={filters}
          activeClaimId={claimId}
          loading={claimsQuery.isFetching}
          loadingMore={claimsQuery.isFetchingNextPage}
          dimmed={claimsQuery.isPlaceholderData}
          hasMore={Boolean(claimsQuery.hasNextPage)}
          error={
            claimsQuery.isError
              ? (claimsQuery.error as Error)
              : null
          }
          sort={sort}
          onSort={handleSort}
          onFilterChange={handleFilterChange}
          onClearFilters={clearFilters}
          onRetry={() => claimsQuery.refetch()}
          onLoadMore={() => claimsQuery.fetchNextPage()}
          onOpenClaim={openClaim}
          onEraCheck={(claim) => setEraClaim(claim)}
          onDownload={handleDownload}
        />
      </div>

      <ClaimDetailSheet
        claimId={claimId}
        claims={sortedClaims}
        onNavigateClaim={navigateClaim}
        onClose={closeClaim}
      />

      <EraCheckDialog
        claim={eraClaim}
        open={Boolean(eraClaim)}
        onOpenChange={(open) => {
          if (!open) setEraClaim(null);
        }}
        onOpenClaim={openClaim}
      />
    </div>
  );
}
