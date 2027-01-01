import { expect, it } from "vitest";
import { buildUkCsv } from "./UkTaxSummary";
import { toKilometers } from "@/lib/regional-tax";

it("exports UK tax-year trips in miles and GBP, excluding commute deductions", () => {
  const csv = buildUkCsv(
    [],
    [],
    [
      {
        id: "business",
        purpose: "client",
        km: toKilometers(20),
        trip_date: "2026-04-06",
        created_at: "2026-04-06",
        from_location: "London",
        to_location: "Job",
      },
      {
        id: "commute",
        purpose: "commute",
        km: toKilometers(10),
        trip_date: "2026-04-07",
        created_at: "2026-04-07",
        from_location: "Home",
        to_location: "Office",
      },
      {
        id: "previous-year",
        purpose: "client",
        km: toKilometers(20),
        trip_date: "2026-04-05",
        created_at: "2026-04-05",
        from_location: "London",
        to_location: "Job",
      },
    ],
    2026,
  );
  expect(csv).toContain("Amount GBP,Miles,Mileage allowance GBP");
  expect(csv).toContain("Job,,20.00,11.00");
  expect(csv).toContain("Office,,10.00,0.00");
  expect(csv).not.toContain("previous-year");
  expect(csv).toContain("Not an HMRC submission");
});
