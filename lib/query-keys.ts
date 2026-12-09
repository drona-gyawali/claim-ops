import type { ClaimFilters } from "@/lib/types";

export const queryKeys = {
  dashboard: ["dashboard"] as const,
  claims: (filters: ClaimFilters) => ["claims", filters] as const,
  claim: (id: string) => ["claim", id] as const,
  aiSuggest: (id: string) => ["ai", "suggest", id] as const,
  aiLetter: (id: string) => ["ai", "letter", id] as const,
  aiDetectFix: (id: string) => ["ai", "detect-fix", id] as const,
};
