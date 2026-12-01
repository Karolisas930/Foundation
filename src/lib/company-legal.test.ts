import { describe, expect, it } from "vitest";
import { buildLegalInfo, mergeLegalInfo, normalizeVatId } from "./company-legal";

describe("company legal info", () => {
  it("normalizes VAT IDs", () => {
    expect(normalizeVatId(" de 123.456-789 ")).toBe("DE123456789");
  });
  it("builds Impressum and invoice fields from registration", () => {
    const li = buildLegalInfo({ companyName: "Müller GmbH", directorName: "Max Müller", vatId: "de123456789", city: "" });
    expect(li).toEqual({ company: "Müller GmbH", director: "Max Müller", responsible: "Max Müller", vat: "DE123456789" });
  });
  it("keeps saved values the new form left blank", () => {
    expect(mergeLegalInfo({ vat: "DE1", register: "HRB 1" }, { register: "HRB 2" })).toEqual({ vat: "DE1", register: "HRB 2" });
  });
});
