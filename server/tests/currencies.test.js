import { describe, expect, it } from "vitest";
import { convertMinorUnits, normalizeCurrency } from "../src/services/currencies.js";

describe("currency utilities", () => {
  it("normalizes supported currencies", () => {
    expect(normalizeCurrency(" usd ")).toBe("USD");
  });

  it("rejects unsupported currencies", () => {
    expect(() => normalizeCurrency("JPY")).toThrow();
  });

  it("converts integer minor units through integer micro-rates", () => {
    expect(convertMinorUnits(100, 1_500_000)).toBe(150);
  });

  it("rejects invalid amounts and rates", () => {
    expect(() => convertMinorUnits(-1, 1_000_000)).toThrow();
    expect(() => convertMinorUnits(100, 0)).toThrow();
  });
});
