import { z } from "zod";

const money = z.preprocess(
  (value) => {
    if (
      typeof value === "string" &&
      value.trim() !== "" &&
      Number.isFinite(Number(value))
    ) {
      return Number(value);
    }
    return value;
  },
  z
    .number()
    .finite()
    .min(0, "Amount must not be negative")
    .max(9_999_999.99, "Amount is too large"),
);

export const reconciliationUpdateSchema = z.object({
  contractualAdjustment: money,
  patientResponsibility: money,
  deniedAmount: money,
  underpayment: money,
  expectedAllowed: money.optional().nullable(),
  note: z.string().trim().max(500).optional(),
});

export type ReconciliationUpdateInput = z.infer<
  typeof reconciliationUpdateSchema
>;
