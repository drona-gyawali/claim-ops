import type { ClaimStatus, Insurer, Urgency } from "@/lib/types";

export const INSURER_OPTIONS: Array<{ value: Insurer; label: string }> = [
  { value: "TX_MEDICAID_TMHP", label: "Texas Medicaid (TMHP)" },
  { value: "TX_MEDICAID_SUPERIOR", label: "Superior HealthPlan" },
  { value: "TX_MEDICAID_MOLINA", label: "Molina Healthcare TX" },
  { value: "TX_MEDICAID_BCBSTX", label: "BCBSTX STAR/CHIP" },
  { value: "MEDICARE", label: "Medicare Part B" },
  { value: "BCBSTX_COMMERCIAL", label: "BCBS TX Commercial" },
  { value: "UNITEDHEALTHCARE", label: "UnitedHealthcare" },
  { value: "AETNA", label: "Aetna" },
  { value: "CIGNA", label: "Cigna" },
];

export const INSURER_LABELS: Record<Insurer, string> = INSURER_OPTIONS.reduce(
  (acc, option) => {
    acc[option.value] = option.label;
    return acc;
  },
  {} as Record<Insurer, string>,
);

export const STATUS_OPTIONS: Array<{ value: ClaimStatus; label: string }> = [
  { value: "PENDING", label: "Pending" },
  { value: "DENIED", label: "Denied" },
  { value: "APPEAL_IN_PROGRESS", label: "Appeal in progress" },
  { value: "CORRECTED", label: "Corrected" },
  { value: "RESUBMITTED", label: "Resubmitted" },
  { value: "PAID", label: "Paid" },
  { value: "APPEAL_DENIED", label: "Appeal denied" },
  { value: "VOID", label: "Voided" },
];

export const URGENCY_OPTIONS: Array<{ value: Urgency; label: string }> = [
  { value: "RED", label: "Act today (0–10d)" },
  { value: "YELLOW", label: "Act soon (11–20d)" },
  { value: "GREEN", label: "On track (21d+)" },
  { value: "EXPIRED", label: "Past deadline" },
];

export const INSURER_SHORT_LABELS: Record<Insurer, string> = {
  TX_MEDICAID_TMHP: "TX Medicaid",
  TX_MEDICAID_SUPERIOR: "Superior",
  TX_MEDICAID_MOLINA: "Molina",
  TX_MEDICAID_BCBSTX: "BCBSTX STAR",
  MEDICARE: "Medicare B",
  BCBSTX_COMMERCIAL: "BCBS Commercial",
  UNITEDHEALTHCARE: "UnitedHealthcare",
  AETNA: "Aetna",
  CIGNA: "Cigna",
};
