"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  INSURER_OPTIONS,
  STATUS_OPTIONS,
  URGENCY_OPTIONS,
} from "@/lib/constants";
import type {
  ClaimFilters,
  ClaimStatus,
  Insurer,
  Urgency,
} from "@/lib/types";

interface ClaimsFiltersProps {
  filters: ClaimFilters;
  onChange: (patch: Partial<ClaimFilters>) => void;
  onClear: () => void;
}

export function ClaimsFilters({
  filters,
  onChange,
  onClear,
}: ClaimsFiltersProps) {
  const [search, setSearch] = useState(filters.search ?? "");
  const debouncedSearch = useDebouncedValue(search, 320);

  useEffect(() => {
    setSearch(filters.search ?? "");
  }, [filters.search]);

  useEffect(() => {
    const next = debouncedSearch.trim();
    const current = filters.search ?? "";
    if (next !== current) {
      onChange({ search: next || undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const hasFilters = Boolean(
    filters.search ||
      (filters.status && filters.status !== "ALL") ||
      (filters.insurer && filters.insurer !== "ALL") ||
      (filters.urgency && filters.urgency !== "ALL"),
  );

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line/70 bg-surface px-5 py-3">
      <div className="relative min-w-[200px] flex-1 sm:max-w-[280px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted/50" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search patient"
          className="h-9 pl-8 pr-8 text-[12px]"
          aria-label="Search claims by patient name"
        />
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              onChange({ search: undefined });
            }}
            className="absolute right-2 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted/50 hover:bg-canvas-deep/60 hover:text-ink"
            aria-label="Clear search"
          >
            <X className="size-3" />
          </button>
        )}
      </div>

      <Select
        value={filters.status ?? "ALL"}
        onValueChange={(value) =>
          onChange({ status: value as ClaimStatus | "ALL" })
        }
      >
        <SelectTrigger className="h-9 w-[136px] text-[12px]" aria-label="Filter by status">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All statuses</SelectItem>
          {STATUS_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.insurer ?? "ALL"}
        onValueChange={(value) =>
          onChange({ insurer: value as Insurer | "ALL" })
        }
      >
        <SelectTrigger
          className="h-9 w-[158px] text-[12px]"
          aria-label="Filter by insurance"
        >
          <SelectValue placeholder="Payer" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All payers</SelectItem>
          {INSURER_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.urgency ?? "ALL"}
        onValueChange={(value) =>
          onChange({ urgency: value as Urgency | "ALL" })
        }
      >
        <SelectTrigger className="h-9 w-[150px] text-[12px]" aria-label="Filter by urgency">
          <SelectValue placeholder="Deadline" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All deadlines</SelectItem>
          {URGENCY_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasFilters && (
        <button
          type="button"
          onClick={onClear}
          className="ml-auto inline-flex items-center gap-1 text-[10.5px] font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          <X className="size-3" />
          Clear
        </button>
      )}
    </div>
  );
}
