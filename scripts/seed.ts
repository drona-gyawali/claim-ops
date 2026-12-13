import { config } from "dotenv";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import {
  claimAuditLog,
  claims,
  type NewClaim,
  type NewClaimAuditEntry,
} from "@/lib/db/schema";
import type { ClaimStatus, DenialType, Insurer } from "@/lib/domain";
import { filingDeadlineSnapshot, denialDeadlineSnapshot } from "@/lib/insurance/deadline-snapshot";
import { INSURANCE_RULES, todayISO } from "@/lib/insurance/rules";
import { toMoneyString } from "@/lib/claims/money";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const reset = process.argv.includes("--reset") || process.env.SEED_RESET === "1";

function shiftDate(days: number): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function daysAgo(days: number): string {
  return shiftDate(-days);
}

function dateTimeAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

/** Local noon on an ISO date, optionally shifted by whole days. */
function dateTimeFromISO(isoDate: string, addDays = 0): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  date.setDate(date.getDate() + addDays);
  return date;
}

/** Synthetic payer subscriber IDs; claims denied for CO-16 stay empty. */
function syntheticMemberId(index: number): string {
  return `MEM-${String(100000 + index * 137).padStart(6, "0")}`;
}

const PATIENTS = [
  "Maria Rodriguez",
  "James Whitfield",
  "Aaliyah Johnson",
  "Roberto Gonzalez",
  "Emily Chen",
  "Darnell Williams",
  "Sofia Martinez",
  "Tyler Brooks",
  "Priya Patel",
  "Marcus Reed",
  "Olivia Ramirez",
  "Elijah Thompson",
  "Hannah Nguyen",
  "Carlos Mendoza",
  "Jasmine Carter",
  "Noah Kim",
  "Fatima Al-Hassan",
  "Lucas Bennett",
  "Grace Okafor",
  "Diego Herrera",
  "Chloe Sullivan",
  "Andre Jackson",
  "Nina Petrova",
  "Samuel Ortiz",
  "Layla Haddad",
  "Ethan Park",
  "Rosa Delgado",
  "Malik Robinson",
  "Isabel Flores",
  "Caleb Foster",
];

const PROVIDERS = [
  "Dr. Sarah Mitchell",
  "Dr. David Okafor",
  "Dr. Elena Ramirez",
  "Dr. Michael Chen",
  "Dr. Amber Thompson",
  "Dr. Luis Herrera",
];

const SERVICES: Array<{
  serviceType: string;
  cptCode: string;
  modifier: string | null;
  placeOfService: string;
  amount: number;
}> = [
  {
    serviceType: "Individual Therapy 60 min",
    cptCode: "90837",
    modifier: null,
    placeOfService: "11",
    amount: 320,
  },
  {
    serviceType: "Individual Therapy 45 min",
    cptCode: "90834",
    modifier: "95",
    placeOfService: "02",
    amount: 220,
  },
  {
    serviceType: "Individual Therapy 30 min",
    cptCode: "90832",
    modifier: "95",
    placeOfService: "02",
    amount: 140,
  },
  {
    serviceType: "Group Psychotherapy 60 min",
    cptCode: "90853",
    modifier: "HQ",
    placeOfService: "11",
    amount: 95,
  },
  {
    serviceType: "Psychiatric Diagnostic Evaluation",
    cptCode: "90791",
    modifier: null,
    placeOfService: "11",
    amount: 420,
  },
  {
    serviceType: "Psychiatric Evaluation with Medical Services",
    cptCode: "90792",
    modifier: null,
    placeOfService: "11",
    amount: 485,
  },
  {
    serviceType: "Family Therapy 50 min",
    cptCode: "90847",
    modifier: "95",
    placeOfService: "02",
    amount: 265,
  },
  {
    serviceType: "Office Visit Moderate Complexity",
    cptCode: "99213",
    modifier: null,
    placeOfService: "11",
    amount: 175,
  },
  {
    serviceType: "Skills Training (Medicaid)",
    cptCode: "H2014",
    modifier: null,
    placeOfService: "11",
    amount: 120,
  },
];

const DIAGNOSES = [
  { icdCode: "F32.1", diagnosisLabel: "Major Depressive Disorder, moderate" },
  { icdCode: "F41.1", diagnosisLabel: "Generalized Anxiety Disorder" },
  { icdCode: "F20.9", diagnosisLabel: "Schizophrenia, unspecified" },
  { icdCode: "F31.9", diagnosisLabel: "Bipolar Disorder, unspecified" },
  { icdCode: "F43.10", diagnosisLabel: "Post-Traumatic Stress Disorder" },
  { icdCode: "F90.0", diagnosisLabel: "ADHD, inattentive type" },
  { icdCode: "F33.0", diagnosisLabel: "Recurrent depressive disorder" },
  { icdCode: "F41.0", diagnosisLabel: "Panic disorder" },
];

const DENIAL_EXAMPLES: Array<{
  reason: string;
  code: string;
  type: DenialType;
}> = [
  {
    reason: "Missing modifier 95 for telehealth service",
    code: "CO-4",
    type: "CODING_ERROR",
  },
  {
    reason: "Prior Authorization Not Obtained",
    code: "CO-197",
    type: "PRIOR_AUTH",
  },
  {
    reason: "Patient not eligible on date of service",
    code: "CO-27",
    type: "ELIGIBILITY",
  },
  {
    reason: "Claim filed after the timely filing deadline",
    code: "CO-29",
    type: "TIMELY_FILING",
  },
  {
    reason: "Duplicate claim submitted",
    code: "CO-18",
    type: "DUPLICATE",
  },
  {
    reason: "Service not covered under plan benefits",
    code: "CO-96",
    type: "NOT_COVERED",
  },
  {
    reason: "Missing member ID on claim",
    code: "CO-16",
    type: "MISSING_INFO",
  },
];

const STATUS_PLAN: ClaimStatus[] = [
  "PENDING",
  "PENDING",
  "DENIED",
  "PAID",
  "APPEAL_IN_PROGRESS",
  "PENDING",
  "DENIED",
  "PAID",
  "CORRECTED",
  "PENDING",
  "DENIED",
  "PAID",
  "RESUBMITTED",
  "PENDING",
  "APPEAL_IN_PROGRESS",
  "PAID",
  "DENIED",
  "PENDING",
  "PAID",
  "DENIED",
  "CORRECTED",
  "PENDING",
  "PAID",
  "APPEAL_DENIED",
  "APPEAL_IN_PROGRESS",
  "PENDING",
  "DENIED",
  "PAID",
  "RESUBMITTED",
  "VOID",
];

const INSURER_PLAN: Insurer[] = [
  "TX_MEDICAID_TMHP",
  "TX_MEDICAID_TMHP",
  "TX_MEDICAID_TMHP",
  "TX_MEDICAID_TMHP",
  "TX_MEDICAID_TMHP",
  "TX_MEDICAID_SUPERIOR",
  "TX_MEDICAID_SUPERIOR",
  "TX_MEDICAID_SUPERIOR",
  "TX_MEDICAID_SUPERIOR",
  "TX_MEDICAID_MOLINA",
  "TX_MEDICAID_MOLINA",
  "TX_MEDICAID_MOLINA",
  "TX_MEDICAID_BCBSTX",
  "TX_MEDICAID_BCBSTX",
  "TX_MEDICAID_BCBSTX",
  "MEDICARE",
  "MEDICARE",
  "MEDICARE",
  "MEDICARE",
  "BCBSTX_COMMERCIAL",
  "BCBSTX_COMMERCIAL",
  "BCBSTX_COMMERCIAL",
  "UNITEDHEALTHCARE",
  "UNITEDHEALTHCARE",
  "UNITEDHEALTHCARE",
  "AETNA",
  "AETNA",
  "AETNA",
  "CIGNA",
  "CIGNA",
];

function serviceDateForStatus(
  status: ClaimStatus,
  insurer: Insurer,
  index: number,
): { serviceDate: string; denialDate: string | null; denialDaysAgo: number | null } {
  const rule = INSURANCE_RULES[insurer];

  if (status === "RESUBMITTED") {
    // Denied 40 days ago, corrected and resubmitted 6 days ago: inside every
    // payer's 90+ day correction window.
    return {
      serviceDate: daysAgo(52),
      denialDate: daysAgo(40),
      denialDaysAgo: 40,
    };
  }

  if (
    status === "DENIED" ||
    status === "APPEAL_IN_PROGRESS" ||
    status === "CORRECTED" ||
    status === "APPEAL_DENIED" ||
    status === "VOID"
  ) {
    const targets = [5, 18, 45, 100];
    const targetRemaining = targets[index % targets.length];
    const appealDaysAgo = Math.max(
      rule.appealDeadlineDays - targetRemaining,
      1,
    );
    const denialDaysAgo =
      status === "APPEAL_DENIED"
        ? rule.appealDeadlineDays + 20
        : status === "CORRECTED"
          ? Math.max(rule.correctedClaimDays - 45, 10)
          : appealDaysAgo;
    return {
      serviceDate: daysAgo(denialDaysAgo + 12),
      denialDate: daysAgo(denialDaysAgo),
      denialDaysAgo,
    };
  }

  if (status === "PENDING") {
    const targets = [4, 12, 24, 60];
    const targetRemaining = targets[index % targets.length];
    const age = Math.max(rule.filingDeadlineDays - targetRemaining, 3);
    return { serviceDate: daysAgo(age), denialDate: null, denialDaysAgo: null };
  }

  return {
    serviceDate: daysAgo(20 + (index % 45)),
    denialDate: null,
    denialDaysAgo: null,
  };
}

async function main() {
  // Imported after dotenv so DATABASE_URL is available when the pool is created.
  const { db, closeDb } = await import("@/lib/db");

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(claims);

  if (count > 0 && !reset) {
    console.log(
      `Database already has ${count} claim(s). Re-run with --reset to reseed.`,
    );
    await closeDb();
    return;
  }

  const rows: NewClaim[] = STATUS_PLAN.map((status, index) => {
    const insurer = INSURER_PLAN[index];
    const rule = INSURANCE_RULES[insurer];
    const diagnosis = DIAGNOSES[index % DIAGNOSES.length];
    const patientName = PATIENTS[index];
    const providerName = PROVIDERS[index % PROVIDERS.length];
    const { serviceDate, denialDate } = serviceDateForStatus(
      status,
      insurer,
      index,
    );

    const denied = denialDate !== null;
    const denial =
      denied &&
      (status === "CORRECTED" ||
        (status === "DENIED" && insurer === "AETNA"))
        ? DENIAL_EXAMPLES.find(
            (example) => example.type === "CODING_ERROR",
          )!
        : denied && status === "VOID"
          ? DENIAL_EXAMPLES.find((example) => example.type === "DUPLICATE")!
          : denied
            ? DENIAL_EXAMPLES[index % DENIAL_EXAMPLES.length]
            : null;
    const codingDenial = denial?.type === "CODING_ERROR";

    // Coding-error examples use a telehealth service so the missing/supplied
    // modifier 95 and place of service 02 stay internally consistent.
    const service = codingDenial
      ? SERVICES[1]
      : SERVICES[index % SERVICES.length];

    const filing = filingDeadlineSnapshot(insurer, serviceDate);
    const amountBilled = toMoneyString(
      service.amount + (index % 4) * 15,
    );
    const paid =
      status === "PAID"
        ? toMoneyString(Number(amountBilled) * (index % 3 === 0 ? 0.8 : 1))
        : "0.00";

    // Coding-error denials show the correction window alongside the appeal
    // window. Aetna's correction window (90 days) is shorter than its appeal
    // window (180 days), which exercises the multi-deadline urgency logic.
    const denialSnapshot = denialDate
      ? denialDeadlineSnapshot(insurer, denialDate)
      : {};

    // Keep the synthetic timeline plausible: the claim is created just after
    // the service, the denial follows, then any appeal/correction/resubmission.
    const createdAt = dateTimeFromISO(serviceDate, 1);
    const appealSubmittedAt =
      status === "APPEAL_IN_PROGRESS"
        ? dateTimeAgo(10)
        : status === "APPEAL_DENIED" && denialDate
          ? dateTimeFromISO(denialDate, 30)
          : null;
    const correctionAppliedAt =
      status === "CORRECTED" ? dateTimeAgo(8) : null;
    const resubmittedAt =
      status === "RESUBMITTED" ? dateTimeAgo(6) : null;
    const updatedAt =
      status === "PAID"
        ? dateTimeAgo(10)
        : status === "APPEAL_DENIED"
          ? dateTimeAgo(5)
          : status === "VOID"
            ? dateTimeAgo(3)
            : appealSubmittedAt ??
              correctionAppliedAt ??
              resubmittedAt ??
              (denialDate ? dateTimeFromISO(denialDate, 1) : createdAt);

    const row: NewClaim = {
      id: randomUUID(),
      patientName,
      // The missing-information demo claim intentionally has no member ID so
      // the correction workflow has something real to add.
      memberId:
        denial?.type === "MISSING_INFO" && status === "DENIED"
          ? null
          : syntheticMemberId(index),
      serviceDate,
      serviceType: service.serviceType,
      cptCode: service.cptCode,
      cptModifier: codingDenial
        ? status === "CORRECTED" || status === "RESUBMITTED"
          ? "95"
          : null
        : service.modifier,
      icdCode: diagnosis.icdCode,
      diagnosisLabel: diagnosis.diagnosisLabel,
      placeOfService: codingDenial ? "02" : service.placeOfService,
      providerName,
      insurer,
      insurerLabel: rule.label,
      amountBilled,
      amountPaid: paid,
      status,
      denialReason: denial?.reason ?? null,
      denialCode: denial?.code ?? null,
      denialType: denial?.type ?? null,
      denialDate,
      ...filing,
      ...denialSnapshot,
      appealSubmittedAt,
      correctionApplied:
        status === "CORRECTED"
          ? "Added modifier 95 for telehealth and corrected the place of service to 02"
          : null,
      correctionAppliedAt,
      resubmittedAt,
      createdAt,
      updatedAt,
    };

    return row;
  });

  await db.transaction(async (tx) => {
    if (reset) {
      await tx.delete(claims);
    }

    await tx.insert(claims).values(rows);

    const auditRows: NewClaimAuditEntry[] = [];
    for (const row of rows) {
      const status = row.status as ClaimStatus;
      const claimId = row.id!;
      const createdAt = row.createdAt as Date;
      const addAudit = (
        action: string,
        fromStatus: ClaimStatus | null,
        toStatus: ClaimStatus | null,
        note: string,
        at: Date,
      ) => {
        auditRows.push({
          claimId,
          action,
          fromStatus,
          toStatus,
          note,
          actor: "seed",
          createdAt: at,
        });
      };

      addAudit(
        "CLAIM_CREATED",
        null,
        "PENDING",
        "Synthetic seeded claim",
        createdAt,
      );

      if (!row.denialDate) {
        if (status === "PAID") {
          addAudit(
            "STATUS_CHANGED",
            "PENDING",
            "PAID",
            "Payment posted",
            row.updatedAt as Date,
          );
        }
        continue;
      }

      addAudit(
        "STATUS_CHANGED",
        "PENDING",
        "DENIED",
        `${row.denialCode ?? "Denial"} — ${row.denialReason ?? "Denial received"}`,
        dateTimeFromISO(row.denialDate, 1),
      );

      if (
        status === "APPEAL_IN_PROGRESS" ||
        status === "APPEAL_DENIED"
      ) {
        addAudit(
          "APPEAL_SUBMITTED",
          "DENIED",
          "APPEAL_IN_PROGRESS",
          "Appeal sent to payer portal",
          row.appealSubmittedAt as Date,
        );
      }

      if (status === "APPEAL_DENIED") {
        addAudit(
          "STATUS_CHANGED",
          "APPEAL_IN_PROGRESS",
          "APPEAL_DENIED",
          "Appeal upheld by payer",
          row.updatedAt as Date,
        );
      }

      if (status === "CORRECTED") {
        addAudit(
          "CORRECTION_APPLIED",
          "DENIED",
          "CORRECTED",
          row.correctionApplied ?? "Coding correction applied",
          row.correctionAppliedAt as Date,
        );
      }

      if (status === "RESUBMITTED") {
        addAudit(
          "STATUS_CHANGED",
          "DENIED",
          "RESUBMITTED",
          "Corrected claim resubmitted",
          row.resubmittedAt as Date,
        );
      }

      if (status === "VOID") {
        addAudit(
          "DUPLICATE_VOIDED",
          "DENIED",
          "VOID",
          "Marked as duplicate and voided; original claim must be worked separately.",
          row.updatedAt as Date,
        );
      }
    }

    if (auditRows.length > 0) {
      await tx.insert(claimAuditLog).values(auditRows);
    }
  });

  const counts = rows.reduce<Record<string, number>>((acc, row) => {
    const key = row.status ?? "PENDING";
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  console.log(`Seeded ${rows.length} claims as of ${todayISO()}.`);
  console.log(counts);
  console.log(
    `Payer rules: ${Object.keys(INSURANCE_RULES).length} payers, last verified ${Object.values(INSURANCE_RULES)[0].lastVerified}.`,
  );

  await closeDb();
}

main().catch(async (error) => {
  console.error("Seed failed", error);
  const { closeDb } = await import("@/lib/db");
  await closeDb();
  process.exit(1);
});
