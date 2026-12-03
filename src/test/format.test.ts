import { describe, expect, it } from "vitest";
import { formatCompactDollars, formatPct, formatPrice, UNKNOWN } from "@/lib/format";

describe("formatters", () => {
  it("shows unknown values as an em dash, never 0", () => {
    expect(formatPrice(null)).toBe(UNKNOWN);
    expect(formatPct(null)).toBe("—");
  });

  it("keeps zero as a real value", () => {
    expect(formatPct(0)).toBe("0.0%");
  });

  it("abbreviates dollar volume", () => {
    expect(formatCompactDollars(12_400_000)).toBe("$12.4M");
  });
});
