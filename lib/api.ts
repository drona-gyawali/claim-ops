import type {
  AiFixResponse,
  AiLetterResponse,
  AiSuggestResponse,
  AppealSubmitResponse,
  ClaimDetail,
  ClaimFilters,
  ClaimsResponse,
  CreateClaimPayload,
  DashboardSummary,
  EraCheckResponse,
  ManualUpdatePayload,
  ReconciliationUpdatePayload,
} from "@/lib/types";

export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

const ACTION_ACTOR = "Adi · Billing";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "x-user-name": ACTION_ACTOR,
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let details: unknown;
    try {
      const body = (await response.json()) as {
        error?: string;
        details?: unknown;
      };
      if (body.error) message = body.error;
      details = body.details;
    } catch {
      // Ignore non-JSON error bodies.
    }
    throw new ApiError(message, response.status, details);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function buildQuery(
  params: Record<string, string | number | undefined | null>,
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "" || value === "ALL") {
      continue;
    }
    query.set(key, String(value));
  }
  const value = query.toString();
  return value ? `?${value}` : "";
}

export function getDashboard(): Promise<DashboardSummary> {
  return request<DashboardSummary>("/api/dashboard");
}

export function getClaims(
  filters: ClaimFilters,
  page = 1,
  pageSize = 20,
): Promise<ClaimsResponse> {
  return request<ClaimsResponse>(
    `/api/claims${buildQuery({
      search: filters.search?.trim(),
      status: filters.status,
      insurer: filters.insurer,
      urgency: filters.urgency,
      page,
      pageSize,
    })}`,
  );
}

export function getClaim(id: string): Promise<ClaimDetail> {
  return request<ClaimDetail>(`/api/claims/${id}`);
}

export function runEraCheck(id: string): Promise<EraCheckResponse> {
  return request<EraCheckResponse>(`/api/admin/claims/${id}/check`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export function submitAppeal(
  id: string,
  note?: string,
): Promise<AppealSubmitResponse> {
  return request<AppealSubmitResponse>(`/api/claims/${id}/appeal`, {
    method: "POST",
    body: JSON.stringify({ note }),
  });
}

export function markClaimDuplicate(
  id: string,
  note?: string,
): Promise<ClaimDetail> {
  return request<ClaimDetail>(`/api/claims/${id}/duplicate`, {
    method: "POST",
    body: JSON.stringify({ note }),
  });
}

export function applyCodeFix(
  id: string,
  payload: {
    correction: string;
    updatedCptModifier?: string | null;
    updatedPlaceOfService?: string | null;
    updatedMemberId?: string | null;
  },
): Promise<ClaimDetail> {
  return request<ClaimDetail>(`/api/claims/${id}/fix`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function resubmitClaim(id: string, note?: string): Promise<ClaimDetail> {
  return request<ClaimDetail>(`/api/claims/${id}`, {
    method: "PATCH",
    body: JSON.stringify({
      status: "RESUBMITTED",
      note: note ?? "Corrected claim resubmitted to payer.",
    }),
  });
}

export function updateClaimManually(
  id: string,
  payload: ManualUpdatePayload,
): Promise<ClaimDetail> {
  return request<ClaimDetail>(`/api/admin/claims/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function updateReconciliation(
  id: string,
  payload: ReconciliationUpdatePayload,
): Promise<ClaimDetail> {
  return request<ClaimDetail>(`/api/claims/${id}/reconciliation`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function createClaim(
  payload: CreateClaimPayload,
): Promise<ClaimDetail> {
  return request<ClaimDetail>("/api/admin/claims", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function suggestDenial(
  claimId: string,
  refresh = false,
): Promise<AiSuggestResponse> {
  return request<AiSuggestResponse>("/api/ai/suggest", {
    method: "POST",
    body: JSON.stringify({ claimId, refresh }),
  });
}

export function generateAppealLetter(
  claimId: string,
  refresh = false,
): Promise<AiLetterResponse> {
  return request<AiLetterResponse>("/api/ai/appeal-letter", {
    method: "POST",
    body: JSON.stringify({ claimId, refresh }),
  });
}

export function detectCodeFix(
  claimId: string,
  refresh = false,
): Promise<AiFixResponse> {
  return request<AiFixResponse>("/api/ai/detect-fix", {
    method: "POST",
    body: JSON.stringify({ claimId, refresh }),
  });
}

export async function downloadClaimPdf(id: string): Promise<void> {
  const response = await fetch(`/api/claims/${id}/pdf`, {
    cache: "no-store",
    headers: { "x-user-name": ACTION_ACTOR },
  });
  if (!response.ok) {
    throw new ApiError("Could not generate the claim PDF.", response.status);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `claim-${id.slice(0, 8)}-report.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
