import { describe, expect, it } from "vitest";
import { normalizeCountry, SERVICE_COUNTRIES, isServicePostalCode } from "./countries";

describe("service countries", () => {
  it("keeps German five-digit validation", () => {
    expect(isServicePostalCode("68159", "DE")).toBe(true);
    expect(isServicePostalCode("D02 X285", "DE")).toBe(false);
  });
  it("accepts international postal codes without removing letters", () => {
    expect(isServicePostalCode("D02 X285", "IE")).toBe(true);
    expect(isServicePostalCode("1234 AB", "NL")).toBe(true);
    expect(isServicePostalCode("", "FR")).toBe(false);
  });
  it("covers 27 EU states plus CH, NO, GB", () => {
    expect(SERVICE_COUNTRIES).toHaveLength(30);
  });
  it("falls back to Germany for unknown codes", () => {
    expect(normalizeCountry("xx")).toBe("DE");
    expect(normalizeCountry("fr")).toBe("FR");
  });
});
