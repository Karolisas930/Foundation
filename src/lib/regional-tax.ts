/** Trips stay in canonical kilometers; only UK entry/display uses miles. */
export const KM_PER_MILE = 1.609344;
export function isUkCountry(country: string | null | undefined) {
  return ["GB", "UK"].includes((country ?? "").trim().toUpperCase());
}
export function taxExportLabel(country: string | null | undefined) {
  return isUkCountry(country) ? "HMRC & Tax Export" : "DATEV & Tax Export";
}
export function toMiles(km: number) {
  return km / KM_PER_MILE;
}
export function toKilometers(miles: number) {
  return miles * KM_PER_MILE;
}
export function ukTaxYear(date: string) {
  const year = Number(date.slice(0, 4));
  return date.slice(5, 10) < "04-06" ? year - 1 : year;
}
/** GOV.UK simplified vehicle expenses, cars/vans, one vehicle ledger.
 * https://www.gov.uk/simpler-income-tax-simplified-expenses/vehicles */
export function ukMileageAllowance(miles: number, year: number) {
  const safe = Number.isFinite(miles) ? Math.max(0, miles) : 0;
  const firstRate = year >= 2026 ? 0.55 : 0.45;
  return (
    Math.round((Math.min(safe, 10000) * firstRate + Math.max(0, safe - 10000) * 0.25) * 100) / 100
  );
}
export type MileageTrip = {
  id: string;
  km: number | string | null;
  purpose: string | null;
  trip_date: string | null;
  created_at?: string;
};
export function ukTripAllowances(trips: MileageTrip[]) {
  const totals = new Map<number, number>();
  const result = new Map<string, number>();
  [...trips]
    .sort(
      (a, b) =>
        (a.trip_date ?? a.created_at ?? "").localeCompare(b.trip_date ?? b.created_at ?? "") ||
        a.id.localeCompare(b.id),
    )
    .forEach((t) => {
      const year = ukTaxYear(t.trip_date ?? t.created_at ?? "");
      const prior = totals.get(year) ?? 0;
      const miles = t.purpose === "client" ? Math.max(0, toMiles(Number(t.km) || 0)) : 0;
      result.set(
        t.id,
        Math.round(
          (ukMileageAllowance(prior + miles, year) - ukMileageAllowance(prior, year)) * 100,
        ) / 100,
      );
      totals.set(year, prior + miles);
    });
  return result;
}
export const formatGBP = (value: number) =>
  value.toLocaleString("en-GB", { style: "currency", currency: "GBP" });
