import { notFound } from "@/lib/api/errors";
import { claimIdSchema } from "@/lib/validators/claim";

/** Validate a claim id from a route param. Malformed ids return 404. */
export function parseClaimId(id: string): string {
  const parsed = claimIdSchema.safeParse(id);
  if (!parsed.success) {
    throw notFound("Claim not found");
  }
  return parsed.data;
}
