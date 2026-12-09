"use client";

import { useQuery } from "@tanstack/react-query";
import { getClaim } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

export function useClaim(id: string | null) {
  return useQuery({
    queryKey: queryKeys.claim(id ?? "none"),
    queryFn: () => getClaim(id as string),
    enabled: Boolean(id),
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });
}
