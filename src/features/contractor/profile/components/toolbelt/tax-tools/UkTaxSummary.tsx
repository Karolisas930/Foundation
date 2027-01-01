import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatGBP, toMiles, ukTaxYear, ukTripAllowances } from "@/lib/regional-tax";
import { csvEscape, type DbInvoice, type DbReceipt, type DbTrip } from "./tax-calc";

export function buildUkCsv(
  invoices: DbInvoice[],
  receipts: DbReceipt[],
  trips: DbTrip[],
  year: number,
) {
  const allowances = ukTripAllowances(trips);
  const rows: unknown[][] = [
    ["UK accountant summary", `${year}/${year + 1}`],
    [
      "Not an HMRC submission. Cars/vans, single vehicle ledger. Confirm eligibility with your accountant.",
    ],
    ["Type", "Date", "Reference", "Description", "Amount GBP", "Miles", "Mileage allowance GBP"],
  ];
  invoices
    .filter((i) => ukTaxYear((i.issued_at ?? i.created_at).slice(0, 10)) === year)
    .forEach((i) =>
      rows.push([
        "Invoice",
        (i.issued_at ?? i.created_at).slice(0, 10),
        i.number ?? i.id,
        i.client_name ?? "",
        Number(i.gross_total ?? 0).toFixed(2),
        "",
        "",
      ]),
    );
  receipts
    .filter((r) => ukTaxYear((r.receipt_date ?? r.created_at).slice(0, 10)) === year)
    .forEach((r) =>
      rows.push([
        "Receipt",
        (r.receipt_date ?? r.created_at).slice(0, 10),
        r.id,
        r.vendor ?? "",
        (Number(r.amount_cents) / 100).toFixed(2),
        "",
        "",
      ]),
    );
  trips
    .filter((t) => ukTaxYear((t.trip_date ?? t.created_at).slice(0, 10)) === year)
    .forEach((t) =>
      rows.push([
        "Trip",
        (t.trip_date ?? t.created_at).slice(0, 10),
        t.id,
        `${t.purpose ?? ""}: ${t.from_location ?? ""} → ${t.to_location ?? ""}`,
        "",
        toMiles(Number(t.km) || 0).toFixed(2),
        (allowances.get(t.id) ?? 0).toFixed(2),
      ]),
    );
  return "\uFEFF" + rows.map((r) => r.map(csvEscape).join(",")).join("\r\n");
}

export function UkTaxSummary({
  invoices,
  receipts,
  trips,
}: {
  invoices: DbInvoice[];
  receipts: DbReceipt[];
  trips: DbTrip[];
}) {
  const currentYear = ukTaxYear(new Date().toISOString().slice(0, 10));
  const [year, setYear] = useState(currentYear);
  const years = [
    ...new Set([
      currentYear,
      currentYear - 1,
      ...invoices.map((i) => ukTaxYear((i.issued_at ?? i.created_at).slice(0, 10))),
      ...receipts.map((r) => ukTaxYear((r.receipt_date ?? r.created_at).slice(0, 10))),
      ...trips.map((t) => ukTaxYear((t.trip_date ?? t.created_at).slice(0, 10))),
    ]),
  ].sort((a, b) => b - a);
  const periodTrips = trips.filter(
    (t) => ukTaxYear((t.trip_date ?? t.created_at).slice(0, 10)) === year,
  );
  const businessMiles = periodTrips
    .filter((t) => t.purpose === "client")
    .reduce((s, t) => s + toMiles(Number(t.km) || 0), 0);
  const allowances = ukTripAllowances(trips);
  const deduction = periodTrips.reduce((s, t) => s + (allowances.get(t.id) ?? 0), 0);
  const income = invoices
    .filter((i) => ukTaxYear((i.issued_at ?? i.created_at).slice(0, 10)) === year)
    .reduce((s, i) => s + Number(i.gross_total ?? 0), 0);
  const expenses = receipts
    .filter((r) => ukTaxYear((r.receipt_date ?? r.created_at).slice(0, 10)) === year)
    .reduce((s, r) => s + Number(r.amount_cents) / 100, 0);
  function download() {
    const url = URL.createObjectURL(
      new Blob([buildUkCsv(invoices, receipts, trips, year)], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `HMRC_accountant_summary_${year}-${year + 1}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  return (
    <section className="space-y-5 px-6 pt-5 text-foreground">
      <label className="block text-sm">
        UK tax year
        <select
          aria-label="UK tax year"
          className="ml-3 rounded-md border border-border bg-background p-2"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}/{y + 1}
            </option>
          ))}
        </select>
      </label>
      <p className="text-sm text-muted-foreground">
        6 April {year} – 5 April {year + 1}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {[
          ["Business miles", businessMiles.toFixed(1)],
          ["Mileage allowance estimate", formatGBP(deduction)],
          ["Invoices (gross)", formatGBP(income)],
          ["Receipts (gross)", formatGBP(expenses)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-2 text-xl font-semibold">{value}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Cars/vans: {year >= 2026 ? "55p" : "45p"} per mile for the first 10,000 business miles, then
        25p. Ordinary commuting is excluded. This estimate assumes one vehicle and eligible
        simplified expenses, not actual vehicle costs. Confirm eligibility and any missing trips
        with your accountant.
      </p>
      <Button onClick={download} className="w-full">
        HMRC accountant CSV
      </Button>
      <p className="text-xs text-muted-foreground">
        For your accountant only. No Government Gateway connection, HMRC submission or tax liability
        calculation. Amounts are treated as GBP; no currency conversion is performed.
      </p>
      <a
        className="text-xs underline"
        href="https://www.gov.uk/simpler-income-tax-simplified-expenses/vehicles"
        target="_blank"
        rel="noreferrer"
      >
        HMRC mileage guidance
      </a>
    </section>
  );
}
