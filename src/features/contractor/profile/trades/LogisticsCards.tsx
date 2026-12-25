import { translateUi, useUiLanguage } from "@/i18n/ui";
import { SectorCard } from "./SectorCard";

export function LogisticsCards() {
  useUiLanguage();
  return (
    <>
      <SectorCard
        title={translateUi("Güterkraftverkehrserlaubnis Freight Compliance")}
        subtitle={translateUi("Federal freight transport licence stamp — required for heavy haul.")}
      />
      <SectorCard
        title={translateUi("Heavy Machinery Fleet Matrix")}
        subtitle={translateUi("Excavators, containers, scaffolding and loader rentals.")}
      />
      <SectorCard
        title={translateUi("On-Site Bulk Material Delivery Dispatch Log")}
        subtitle={translateUi("Chronological dispatch timeline for the active workday.")}
      />
    </>
  );
}
