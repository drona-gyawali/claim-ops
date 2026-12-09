import { describe, expect, it } from "vitest";
import { formatCurrency, formatCurrencyWhole } from "@/lib/formatters";

describe("currency formatting", () => {
  it("formats raw money strings and numbers", () => {
    expect(formatCurrency("220.00")).toBe("$220.00");
    expect(formatCurrency(220)).toBe("$220.00");
    expect(formatCurrencyWhole("4120.00")).toBe("$4,120");
  });

  it("does not zero out an already formatted amount", () => {
    expect(formatCurrency("$220.00")).toBe("$220.00");
    expect(formatCurrency("$1,659.47")).toBe("$1,659.47");
    expect(formatCurrencyWhole("$4,120")).toBe("$4,120");
  });
});
