import { translateUi, useUiLanguage } from "@/i18n/ui";
import { SectorCard } from "./SectorCard";

export function SecurityCards() {
  useUiLanguage();
  return (
    <>
      <SectorCard
        title={translateUi("§ 34a GewO Certified Operator Compliance")}
        subtitle={translateUi("Official Sachkundeprüfung shield required for security services.")}
      />
      <SectorCard
        title={translateUi("Guard Shift Patrol Allocation Matrix")}
        subtitle={translateUi("Weekly patrol roster across all assigned guards.")}
      />
      <SectorCard
        title={translateUi("Live CCTV Mobile Surveillance Stream")}
        subtitle={translateUi("Monitoring tiles for connected on-site cameras (placeholders).")}
      />
    </>
  );
}
