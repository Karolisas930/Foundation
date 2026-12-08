import { describe, expect, it } from "vitest";
import { normalizeCountry, SERVICE_COUNTRIES } from "./countries";

describe("service countries", () => {
  it("covers 27 EU states plus CH, NO, GB", () => {
    expect(SERVICE_COUNTRIES).toHaveLength(30);
  });
  it("falls back to Germany for unknown codes", () => {
    expect(normalizeCountry("xx")).toBe("DE");
    expect(normalizeCountry("fr")).toBe("FR");
  });
});
