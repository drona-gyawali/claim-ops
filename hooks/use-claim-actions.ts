"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  applyCodeFix,
  createClaim,
  markClaimDuplicate,
  resubmitClaim,
  runEraCheck,
  submitAppeal,
  updateClaimManually,
  updateReconciliation,
} from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import type { ClaimDetail } from "@/lib/types";

function useInvalidateClaimData() {
  const queryClient = useQueryClient();

  return (claimId?: string) => {
    if (claimId) {
      queryClient.invalidateQueries({ queryKey: queryKeys.claim(claimId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.aiSuggest(claimId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.aiDetectFix(claimId) });
    }
    queryClient.invalidateQueries({ queryKey: ["claims"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
  };
}

export function useEraCheck() {
  const invalidate = useInvalidateClaimData();

  return useMutation({
    mutationFn: (claimId: string) => runEraCheck(claimId),
    onSuccess: (data) => {
      invalidate(data.claim.id);
    },
    // A rejected check usually means the claim moved to a status that cannot
    // be checked. Refresh it so the UI stops offering a retry that can't work.
    onError: (_error, claimId) => {
      invalidate(claimId);
    },
  });
}

export function useAppealSubmission() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateClaimData();

  return useMutation({
    mutationFn: ({
      claimId,
      note,
    }: {
      claimId: string;
      note?: string;
    }) => submitAppeal(claimId, note),
    onSuccess: (data) => {
      queryClient.setQueryData<ClaimDetail | undefined>(
        queryKeys.claim(data.id),
        (old) => (old ? { ...old, ...data } : old),
      );
      invalidate(data.id);
    },
  });
}

export function useMarkDuplicate() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateClaimData();

  return useMutation({
    mutationFn: ({ claimId, note }: { claimId: string; note?: string }) =>
      markClaimDuplicate(claimId, note),
    onSuccess: (data) => {
      queryClient.setQueryData<ClaimDetail | undefined>(
        queryKeys.claim(data.id),
        (old) => (old ? { ...old, ...data } : old),
      );
      invalidate(data.id);
    },
  });
}

export function useCodeFix() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateClaimData();

  return useMutation({
    mutationFn: ({
      claimId,
      correction,
      updatedCptModifier,
      updatedPlaceOfService,
      updatedMemberId,
    }: {
      claimId: string;
      correction: string;
      updatedCptModifier?: string | null;
      updatedPlaceOfService?: string | null;
      updatedMemberId?: string | null;
    }) =>
      applyCodeFix(claimId, {
        correction,
        updatedCptModifier,
        updatedPlaceOfService,
        updatedMemberId,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData<ClaimDetail | undefined>(
        queryKeys.claim(data.id),
        (old) => (old ? { ...old, ...data } : old),
      );
      invalidate(data.id);
    },
  });
}

export function useResubmitClaim() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateClaimData();

  return useMutation({
    mutationFn: ({ claimId, note }: { claimId: string; note?: string }) =>
      resubmitClaim(claimId, note),
    onSuccess: (data) => {
      queryClient.setQueryData<ClaimDetail | undefined>(
        queryKeys.claim(data.id),
        (old) => (old ? { ...old, ...data } : old),
      );
      invalidate(data.id);
    },
  });
}

export function useManualUpdate() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateClaimData();

  return useMutation({
    mutationFn: ({
      claimId,
      payload,
    }: {
      claimId: string;
      payload: Parameters<typeof updateClaimManually>[1];
    }) => updateClaimManually(claimId, payload),
    onSuccess: (data) => {
      queryClient.setQueryData<ClaimDetail | undefined>(
        queryKeys.claim(data.id),
        (old) => (old ? { ...old, ...data } : old),
      );
      invalidate(data.id);
    },
  });
}

export function useCreateClaim() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateClaimData();

  return useMutation({
    mutationFn: createClaim,
    onSuccess: () => {
      invalidate();
    },
  });
}

export function useUpdateReconciliation() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateClaimData();

  return useMutation({
    mutationFn: ({
      claimId,
      payload,
    }: {
      claimId: string;
      payload: Parameters<typeof updateReconciliation>[1];
    }) => updateReconciliation(claimId, payload),
    onSuccess: (data) => {
      queryClient.setQueryData<ClaimDetail | undefined>(
        queryKeys.claim(data.id),
        (old) => (old ? { ...old, ...data } : old),
      );
      invalidate(data.id);
    },
  });
}
