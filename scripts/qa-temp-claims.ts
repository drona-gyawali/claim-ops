import { config } from "dotenv";
config({ path: ".env.local" });

import { eq } from "drizzle-orm";
import { closeDb, db } from "../lib/db";
import { claims } from "../lib/db/schema";

async function main() {
  async function base(id: string) {
    const [row] = await db
      .select()
      .from(claims)
      .where(eq(claims.id, id))
      .limit(1);
    if (!row) throw new Error(`missing base claim ${id}`);
    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = row;
    return rest;
  }

  const denied = await base("0cc1813b-708a-4c77-a941-1dd1cdeca68c"); // Aaliyah
  const missing = await base("c7e5ce1a-be74-4ee6-88d0-d206b057b4e7"); // Sofia

  const rows = await db
    .insert(claims)
    .values([
      {
        ...denied,
        patientName: "QA Coding Error",
        status: "DENIED" as const,
        denialType: "CODING_ERROR" as const,
        denialCode: "CO-4",
        denialReason: "Procedure code inconsistent with the modifier",
        denialDate: "2026-12-04",
        correctionDeadline: "2026-12-16",
        appealDeadline: "2027-01-02",
        filingDeadline: "2026-12-30",
        amountBilled: "250.00",
        amountPaid: "0.00",
        appealSubmittedAt: null,
        correctionApplied: null,
        correctionAppliedAt: null,
        resubmittedAt: null,
      },
      {
        ...missing,
        patientName: "QA Missing Info",
        status: "DENIED" as const,
        denialType: "MISSING_INFO" as const,
        denialCode: "CO-16",
        denialReason: "Claim is missing required information",
        denialDate: "2026-12-04",
        correctionDeadline: "2026-12-18",
        appealDeadline: "2027-01-05",
        filingDeadline: "2026-12-30",
        amountBilled: "295.00",
        amountPaid: "0.00",
        appealSubmittedAt: null,
        correctionApplied: null,
        correctionAppliedAt: null,
        resubmittedAt: null,
      },
      {
        ...denied,
        patientName: "QA Prior Auth",
        status: "DENIED" as const,
        denialType: "PRIOR_AUTH" as const,
        denialCode: "CO-15",
        denialReason: "Prior authorization was not obtained",
        denialDate: "2026-12-04",
        appealDeadline: "2027-01-02",
        filingDeadline: "2026-12-30",
        amountBilled: "175.00",
        amountPaid: "0.00",
        appealSubmittedAt: null,
        correctionApplied: null,
        correctionAppliedAt: null,
        resubmittedAt: null,
      },
      {
        ...denied,
        patientName: "QA Duplicate",
        status: "DENIED" as const,
        denialType: "DUPLICATE" as const,
        denialCode: "CO-18",
        denialReason: "Duplicate claim submitted",
        denialDate: "2026-12-04",
        appealDeadline: "2027-01-02",
        filingDeadline: "2026-12-30",
        amountBilled: "120.00",
        amountPaid: "0.00",
        appealSubmittedAt: null,
        correctionApplied: null,
        correctionAppliedAt: null,
        resubmittedAt: null,
      },
    ])
    .returning({ id: claims.id, patientName: claims.patientName });

  console.log(JSON.stringify(rows, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
