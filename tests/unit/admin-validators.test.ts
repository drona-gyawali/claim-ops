import { describe, expect, it } from "vitest";
import {
  adminCreateClaimSchema,
  adminUpdateClaimSchema,
} from "@/lib/validators/claim";

const validAdminClaim = {
  patientName: "Maria Rodriguez",
  serviceDate: "2026-10-15",
  serviceType: "Individual Therapy 60 min",
  cptCode: "90837",
  cptModifier: "95",
  icdCode: "F32.1",
  diagnosisLabel: "Major Depressive Disorder",
  placeOfService: "02",
  providerName: "Dr. Sarah Mitchell",
  insurer: "TX_MEDICAID_TMHP",
  amountBilled: 320,
};

describe("adminCreateClaimSchema", () => {
  it("accepts the admin form payload without insurerLabel", () => {
    expect(adminCreateClaimSchema.safeParse(validAdminClaim).success).toBe(true);
  });

  it("accepts numeric strings for amountBilled", () => {
    const parsed = adminCreateClaimSchema.safeParse({
      ...validAdminClaim,
      amountBilled: "320.00",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.amountBilled).toBe(320);
  });

  it("accepts a member ID", () => {
    const parsed = adminCreateClaimSchema.safeParse({
      ...validAdminClaim,
      memberId: "TX-123456789",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.memberId).toBe("TX-123456789");
  });

  it("rejects an invalid CPT code", () => {
    expect(
      adminCreateClaimSchema.safeParse({
        ...validAdminClaim,
        cptCode: "INVALID",
      }).success,
    ).toBe(false);
  });

  it("rejects a negative amount", () => {
    expect(
      adminCreateClaimSchema.safeParse({
        ...validAdminClaim,
        amountBilled: -1,
      }).success,
    ).toBe(false);
  });

  it("rejects a place of service outside 02/11", () => {
    expect(
      adminCreateClaimSchema.safeParse({
        ...validAdminClaim,
        placeOfService: "99",
      }).success,
    ).toBe(false);
  });

  it("rejects an unknown insurer", () => {
    expect(
      adminCreateClaimSchema.safeParse({
        ...validAdminClaim,
        insurer: "FAKE_CO",
      }).success,
    ).toBe(false);
  });
});

describe("adminUpdateClaimSchema", () => {
  it("requires a denialReason when status is DENIED", () => {
    expect(adminUpdateClaimSchema.safeParse({ status: "DENIED" }).success).toBe(
      false,
    );
  });

  it("accepts DENIED with a denialReason", () => {
    expect(
      adminUpdateClaimSchema.safeParse({
        status: "DENIED",
        denialReason: "Prior Authorization Not Obtained",
        denialCode: "CO-197",
        denialDate: "2026-11-20",
      }).success,
    ).toBe(true);
  });

  it("requires amountPaid when status is PAID", () => {
    expect(adminUpdateClaimSchema.safeParse({ status: "PAID" }).success).toBe(
      false,
    );
  });

  it("accepts PAID with an amountPaid number or numeric string", () => {
    expect(
      adminUpdateClaimSchema.safeParse({ status: "PAID", amountPaid: 280 })
        .success,
    ).toBe(true);

    const parsed = adminUpdateClaimSchema.safeParse({
      status: "PAID",
      amountPaid: "280.00",
      note: "Payment received",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.amountPaid).toBe(280);
  });

  it("rejects negative payments", () => {
    expect(
      adminUpdateClaimSchema.safeParse({ amountPaid: -10 }).success,
    ).toBe(false);
  });

  it("rejects an invalid denial date", () => {
    expect(
      adminUpdateClaimSchema.safeParse({ denialDate: "2026-02-30" }).success,
    ).toBe(false);
  });
});
