"use client";

import {
  AlertTriangle,
  Clock3,
  FileText,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { KpiCard } from "@/components/dashboard/kpi-card";
import {
  formatCurrencyWhole,
  percentOf,
} from "@/lib/formatters";
import type {
  ClaimFilters,
  ClaimStatus,
  DashboardSummary,
  Urgency,
} from "@/lib/types";

interface KpiCardGridProps {
  summary: DashboardSummary;
  filters: ClaimFilters;
  onFilterChange: (patch: Partial<ClaimFilters>) => void;
}

type FilterPatch = Partial<ClaimFilters>;

function statusFilter(status: ClaimStatus): FilterPatch {
  return { status, urgency: "ALL" };
}

export function KpiCardGrid({
  summary,
  filters,
  onFilterChange,
}: KpiCardGridProps) {
  const openWork =
    summary.denied +
    summary.appealInProgress +
    summary.corrected +
    summary.resubmitted;

  const isStatus = (status: ClaimStatus) => filters.status === status;
  const isUrgent = filters.urgency === "RED";
  const isTotal =
    (!filters.status || filters.status === "ALL") &&
    (!filters.urgency || filters.urgency === "ALL") &&
    !filters.search &&
    (!filters.insurer || filters.insurer === "ALL");

  const toggleStatus = (status: ClaimStatus) => {
    onFilterChange(
      isStatus(status) ? { status: "ALL" } : statusFilter(status),
    );
  };

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <KpiCard
        title="Open claims"
        value={summary.totalClaims}
        subtitle={`${openWork} awaiting resolution`}
        icon={FileText}
        accentColor="gold"
        active={isTotal}
        onClick={() =>
          isTotal
            ? undefined
            : onFilterChange({
                status: "ALL",
                urgency: "ALL",
                insurer: "ALL",
                search: undefined,
              })
        }
        hint="Show all claims"
      />
      <KpiCard
        title="At risk"
        value={formatCurrencyWhole(summary.atRisk)}
        subtitle={`${openWork} open ${openWork === 1 ? "claim" : "claims"}`}
        icon={AlertTriangle}
        accentColor="clay"
        hint="Recoverable revenue — excludes contractual adjustments and patient responsibility"
      />
      <KpiCard
        title="Collected"
        value={formatCurrencyWhole(summary.totalPaid)}
        subtitle={`${percentOf(summary.paid, summary.totalClaims)}% of claims paid`}
        icon={TrendingUp}
        accentColor="sage"
        active={isStatus("PAID")}
        onClick={() => toggleStatus("PAID")}
        hint="Filter to paid claims"
      />
      <KpiCard
        title="Denied"
        value={summary.denied}
        subtitle={`${summary.appealInProgress} in appeal`}
        icon={XCircle}
        accentColor="clay"
        active={isStatus("DENIED")}
        onClick={() => toggleStatus("DENIED")}
        hint="Filter to denied claims"
      />
      <KpiCard
        title="Due soon"
        value={summary.urgentToday}
        subtitle={
          summary.expired > 0
            ? `${summary.expired} past deadline`
            : "Inside the 10-day window"
        }
        icon={Clock3}
        accentColor="gold"
        active={isUrgent}
        pulse={summary.urgentToday > 0}
        onClick={() =>
          onFilterChange(
            isUrgent
              ? { urgency: "ALL" }
              : { urgency: "RED" as Urgency, status: "ALL" },
          )
        }
        hint="Filter to claims needing action today"
      />
    </div>
  );
}
