import { describe, expect, it } from "vitest";
import {
  taxExportLabel,
  toKilometers,
  toMiles,
  ukTaxYear,
  ukMileageAllowance,
  ukTripAllowances,
} from "./regional-tax";
describe("regional mileage", () => {
  it("keeps Germany on DATEV and UK on HMRC", () => {
    expect(taxExportLabel("DE")).toBe("DATEV & Tax Export");
    expect(taxExportLabel("GB")).toBe("HMRC & Tax Export");
  });
  it("round-trips miles through canonical kilometer storage", () => {
    expect(toKilometers(10)).toBeCloseTo(16.09344);
    expect(toMiles(toKilometers(10))).toBeCloseTo(10);
  });
  it("starts each UK tax year on April 6", () => {
    expect(ukTaxYear("2026-04-05")).toBe(2025);
    expect(ukTaxYear("2026-04-06")).toBe(2026);
  });
  it("uses the published 2026 rate and the 10000 mile threshold", () => {
    expect(ukMileageAllowance(11000, 2026)).toBe(5750);
    expect(ukMileageAllowance(11000, 2025)).toBe(4750);
    expect(ukMileageAllowance(10000, 2026)).toBe(5500);
  });
  it("allocates the threshold chronologically, excludes commuting, and resets next tax year", () => {
    const trips = [
      { id: "a", trip_date: "2026-04-06", purpose: "client", km: toKilometers(9990) },
      { id: "b", trip_date: "2026-05-06", purpose: "client", km: toKilometers(20) },
      { id: "c", trip_date: "2026-05-07", purpose: "commute", km: toKilometers(100) },
      { id: "d", trip_date: "2027-04-06", purpose: "client", km: toKilometers(20) },
    ];
    const amounts = ukTripAllowances(trips.reverse());
    expect(amounts.get("b")).toBe(8);
    expect(amounts.get("c")).toBe(0);
    expect(amounts.get("d")).toBe(11);
  });
});
