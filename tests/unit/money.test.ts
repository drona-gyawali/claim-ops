import { describe, expect, it } from "vitest";
import {
  centsToMoney,
  moneyToCents,
  toMoneyString,
} from "@/lib/claims/money";

describe("money helpers", () => {
  it("formats numeric and string values to two decimals", () => {
    expect(toMoneyString(320)).toBe("320.00");
    expect(toMoneyString("320.5")).toBe("320.50");
  });

  it("converts to integer cents", () => {
    expect(moneyToCents("0.1")).toBe(10);
    expect(moneyToCents("0.2")).toBe(20);
    expect(moneyToCents("320.00")).toBe(32000);
    expect(moneyToCents(123.456)).toBe(12346);
  });

  it("adds cents without floating-point drift", () => {
    const cents = moneyToCents("0.1") + moneyToCents("0.2");
    expect(centsToMoney(cents)).toBe("0.30");
  });
});
