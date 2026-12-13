import type {
  ClaimStatus,
  DenialType,
  Insurer,
  Urgency,
} from "@/lib/domain";
import type { DenialAnalysis, CodeFixResponse } from "@/lib/validators/ai";

export type { ClaimStatus, DenialType, Insurer, Urgency };
export type { DenialAnalysis, CodeFixResponse };

export type DeadlineKind = "FILING" | "CORRECTION" | "APPEAL";

export interface Deadline {
  kind: DeadlineKind;
  date: string;
  daysLeft: number;
  urgency: Urgency;
  sourceUrl: string | null;
  verifiedAt: string | null;
}

export interface Claim {
  id: string;
  patientName: string;
  memberId: string | null;
  serviceDate: string;
  serviceType: string;
  cptCode: string;
  cptModifier: string | null;
  icdCode: string;
  diagnosisLabel: string;
  placeOfService: string | null;
  providerName: string;
  insurer: Insurer;
  insurerLabel: string;
  amountBilled: string;
  amountPaid: string;
  status: ClaimStatus;
  reconciliationContractualAdjustment: string | null;
  reconciliationPatientResponsibility: string | null;
  reconciliationDeniedAmount: string | null;
  reconciliationUnderpayment: string | null;
  reconciliationExpectedAllowed: string | null;
  reconciliationSource: string | null;
  reconciliationNote: string | null;
  reconciliationReviewedBy: string | null;
  reconciliationReviewedAt: string | null;
  denialReason: string | null;
  denialCode: string | null;
  denialType: DenialType | null;
  denialDate: string | null;
  filingDeadline: string;
  correctionDeadline: string | null;
  appealDeadline: string | null;
  filingDeadlineSourceUrl: string | null;
  correctionDeadlineSourceUrl: string | null;
  appealDeadlineSourceUrl: string | null;
  payerRulesVerifiedAt: string | null;
  appealSubmittedAt: string | null;
  correctionApplied: string | null;
  correctionAppliedAt: string | null;
  resubmittedAt: string | null;
  createdAt: string;
  updatedAt: string;
  daysUntilFilingDeadline: number;
  daysUntilCorrectionDeadline: number | null;
  daysUntilAppealDeadline: number | null;
  urgency: Urgency;
  primaryDeadline: Deadline | null;
  deadlines: Deadline[];
}

export interface OfficialReference {
  label: string;
  url: string;
  lastVerified: string | null;
}

export interface AuditEntry {
  id: string;
  claimId: string;
  action: string;
  fromStatus: ClaimStatus | null;
  toStatus: ClaimStatus | null;
  note: string | null;
  actor: string;
  createdAt: string;
}

export interface ClaimDetail extends Claim {
  payerNote: string;
  portalUrl: string;
  portalName: string;
  requiresPriorAuth: boolean;
  retroAuthAllowed: boolean;
  officialReferences: OfficialReference[];
  auditLog: AuditEntry[];
}

export interface DashboardSummary {
  totalClaims: number;
  paid: number;
  pending: number;
  denied: number;
  appealInProgress: number;
  corrected: number;
  resubmitted: number;
  appealDenied: number;
  totalBilled: string;
  totalPaid: string;
  atRisk: string;
  urgentToday: number;
  expired: number;
  asOf: string;
}

export interface ClaimsResponse {
  claims: Claim[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
}

export interface ClaimFilters {
  search?: string;
  status?: ClaimStatus | "ALL";
  insurer?: Insurer | "ALL";
  urgency?: Urgency | "ALL";
}

export interface AiMeta {
  claimId: string;
  cached: boolean;
  provider: string;
  model: string;
  promptVersion: string;
  generatedAt: string;
  usedFallback: boolean;
  warning?: string;
}

export interface AiSuggestResponse extends AiMeta {
  analysis: DenialAnalysis;
}

export interface AiLetterResponse extends AiMeta {
  letter: string;
}

export interface AiFixResponse extends AiMeta {
  fix: CodeFixResponse;
}

export interface MockInsuranceResult {
  status: "PAID" | "DENIED" | "PENDING";
  amountPaid?: string;
  paidDate?: string;
  denialReason?: string;
  denialCode?: string;
  note: string;
  reconciliation?: {
    contractualAdjustment: string;
    patientResponsibility: string;
    deniedAmount: string;
    underpayment: string;
    expectedAllowed?: string;
  };
}

export interface EraCheckResponse {
  claim: Claim;
  mockResult: MockInsuranceResult;
  message: string;
}

export interface AppealSubmitResponse extends Claim {
  warning?: string;
}

export interface CreateClaimPayload {
  patientName: string;
  memberId?: string | null;
  serviceDate: string;
  serviceType: string;
  cptCode: string;
  cptModifier?: string | null;
  icdCode: string;
  diagnosisLabel: string;
  placeOfService?: "02" | "11";
  providerName: string;
  insurer: Insurer;
  amountBilled: number;
}

export interface ManualUpdatePayload {
  status?: ClaimStatus;
  amountPaid?: number;
  memberId?: string | null;
  denialReason?: string;
  denialCode?: string;
  denialDate?: string;
  note?: string;
}

export interface ReconciliationUpdatePayload {
  contractualAdjustment: number;
  patientResponsibility: number;
  deniedAmount: number;
  underpayment: number;
  expectedAllowed?: number | null;
  note?: string;
}
