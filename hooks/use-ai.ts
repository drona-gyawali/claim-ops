"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  detectCodeFix,
  generateAppealLetter,
  suggestDenial,
} from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import type { Claim, ClaimDetail } from "@/lib/types";

function hasDenialInfo(claim?: Claim | ClaimDetail | null): boolean {
  return Boolean(claim?.denialReason || claim?.denialCode || claim?.denialDate);
}

export function useAiSuggestion(claim?: ClaimDetail) {
  const queryClient = useQueryClient();
  const claimId = claim?.id;

  const query = useQuery({
    queryKey: queryKeys.aiSuggest(claimId ?? "none"),
    queryFn: () => suggestDenial(claimId as string),
    enabled: Boolean(claimId && hasDenialInfo(claim)),
    staleTime: 5 * 60_000,
    retry: 1,
  });

  const refresh = useMutation({
    mutationFn: () => suggestDenial(claimId as string, true),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.aiSuggest(claimId as string), data);
    },
  });

  return { query, refresh };
}

export function useAiLetter(claimId: string | null, open: boolean) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.aiLetter(claimId ?? "none"),
    queryFn: () => generateAppealLetter(claimId as string),
    enabled: Boolean(claimId && open),
    staleTime: 5 * 60_000,
    retry: 1,
  });

  const refresh = useMutation({
    mutationFn: () => generateAppealLetter(claimId as string, true),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.aiLetter(claimId as string), data);
    },
  });

  return { ...query, refresh };
}

export function useAiDetectFix(claim?: ClaimDetail) {
  const queryClient = useQueryClient();
  const claimId = claim?.id;

  const query = useQuery({
    queryKey: queryKeys.aiDetectFix(claimId ?? "none"),
    queryFn: () => detectCodeFix(claimId as string),
    enabled: Boolean(claimId && hasDenialInfo(claim)),
    staleTime: 5 * 60_000,
    retry: 1,
  });

  const refresh = useMutation({
    mutationFn: () => detectCodeFix(claimId as string, true),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.aiDetectFix(claimId as string), data);
    },
  });

  return { query, refresh };
}
