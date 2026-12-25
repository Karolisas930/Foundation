import { UiText, translateUi, useUiLanguage } from "@/i18n/ui";
/**
 * VAT breakdown — collected, paid, balance — for the current period.
 */
import { Landmark } from "lucide-react";
import { fmtEuroCompact } from "./tax-calc";
import { SectionHeading, StatCard } from "./TaxToolsUi";

interface Props {
  vatCollected: number;
  vatPaid: number;
  vatBalance: number;
}

export function TaxVatFields({ vatCollected, vatPaid, vatBalance }: Props) {
  useUiLanguage();
  return (
    <section className="px-6 pt-5">
      <SectionHeading icon={Landmark}><UiText source={"VAT"} /></SectionHeading>
      <div className="mt-2 grid grid-cols-3 gap-2.5">
        <StatCard label={translateUi("Collected")} value={fmtEuroCompact(vatCollected)} hint={translateUi("from invoices")} />
        <StatCard label={translateUi("Paid")} value={fmtEuroCompact(vatPaid)} hint={translateUi("input VAT")} />
        <StatCard
          label={translateUi("Balance")}
          value={fmtEuroCompact(vatBalance)}
          hint={vatBalance >= 0 ? translateUi("payable") : translateUi("refund")}
          accent={vatBalance >= 0 ? "text-orange" : "text-emerald-300"}
        />
      </div>
    </section>
  );
}
