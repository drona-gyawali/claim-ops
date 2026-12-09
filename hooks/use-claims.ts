"use client";

import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import { getClaims } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import type { ClaimFilters, Urgency } from "@/lib/types";

export function useClaims(filters: ClaimFilters) {
  return useInfiniteQuery({
    queryKey: queryKeys.claims(filters),
    queryFn: ({ pageParam }) => getClaims(filters, pageParam, 20),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: true,
  });
}

export function useUrgencyFeed(urgency: Urgency, limit = 3, enabled = true) {
  return useQuery({
    queryKey: ["claims", "feed", urgency, limit],
    queryFn: () => getClaims({ urgency }, 1, limit),
    enabled,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

/** Full claim list used by the admin queue and status check. */
export function useClaimOptions() {
  return useQuery({
    queryKey: ["claims", "options"],
    queryFn: () => getClaims({}, 1, 100),
    staleTime: 30_000,
  });
}
