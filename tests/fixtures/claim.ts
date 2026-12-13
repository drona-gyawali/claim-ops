import type { Claim } from "@/lib/db/schema";
import { INSURANCE_RULES } from "@/lib/insurance/rules";
import {
  denialDeadlineSnapshot,
  filingDeadlineSnapshot,
} from "@/lib/insurance/deadline-snapshot";

export function makeClaim(overrides: Partial<Claim> = {}): Claim {
  const insurer = overrides.insurer ?? "TX_MEDICAID_TMHP";
  const serviceDate = overrides.serviceDate ?? "2026-10-15";
  const filing = filingDeadlineSnapshot(insurer, serviceDate);

  return {
    id: "11111111-1111-4111-8111-111111111111",
    patientName: "Maria Rodriguez",
    memberId: "MEM-000001",
    serviceDate,
    serviceType: "Individual Therapy 60 min",
    cptCode: "90837",
    cptModifier: null,
    icdCode: "F32.1",
    diagnosisLabel: "Major Depressive Disorder, moderate",
    placeOfService: "11",
    providerName: "Dr. Sarah Mitchell",
    insurer,
    insurerLabel: INSURANCE_RULES[insurer].label,
    amountBilled: "320.00",
    amountPaid: "0.00",
    status: "PENDING",
    reconciliationContractualAdjustment: null,
    reconciliationPatientResponsibility: null,
    reconciliationDeniedAmount: null,
    reconciliationUnderpayment: null,
    reconciliationExpectedAllowed: null,
    reconciliationSource: null,
    reconciliationNote: null,
    reconciliationReviewedBy: null,
    reconciliationReviewedAt: null,
    denialReason: null,
    denialCode: null,
    denialType: null,
    denialDate: null,
    filingDeadline: filing.filingDeadline,
    correctionDeadline: null,
    appealDeadline: null,
    filingDeadlineSourceUrl: filing.filingDeadlineSourceUrl,
    correctionDeadlineSourceUrl: null,
    appealDeadlineSourceUrl: null,
    payerRulesVerifiedAt: filing.payerRulesVerifiedAt,
    appealSubmittedAt: null,
    correctionApplied: null,
    correctionAppliedAt: null,
    resubmittedAt: null,
    createdAt: new Date("2026-10-20T10:00:00.000Z"),
    updatedAt: new Date("2026-10-20T10:00:00.000Z"),
    ...overrides,
  };
}

export function makeDeniedClaim(overrides: Partial<Claim> = {}): Claim {
  const insurer = overrides.insurer ?? "TX_MEDICAID_TMHP";
  const denialDate = overrides.denialDate ?? "2026-11-20";
  const denial = denialDeadlineSnapshot(insurer, denialDate);

  return makeClaim({
    status: "DENIED",
    denialReason: "Prior Authorization Not Obtained",
    denialCode: "CO-197",
    denialType: "PRIOR_AUTH",
    denialDate,
    ...denial,
    ...overrides,
  });
}
