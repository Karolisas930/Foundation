import { describe, expect, it } from "vitest";
import { suggestTradesForCompany } from "./suggest-trades";

describe("suggestTradesForCompany", () => {
  it("uses the map category", () => {
    expect(suggestTradesForCompany({ name: "Müller GmbH", category: "Electrician" })).toEqual([
      "Electrical Systems & Smart Home",
    ]);
  });
  it("guesses from German trade words in the name", () => {
    expect(suggestTradesForCompany({ name: "Gerüstbau Weber", category: "Office" })).toContain(
      "Scaffolding Services",
    );
    expect(suggestTradesForCompany({ name: "Dachdeckerei Schmidt" })).toContain("Roofing & Waterproofing");
  });
  it("suggests nothing when the company type is unknown", () => {
    expect(suggestTradesForCompany({ name: "Leonhard Weiss GmbH & Co KG", category: "Company" })).toEqual([]);
  });
});
