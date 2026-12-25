import { translateUi, useUiLanguage } from "@/i18n/ui";
import { SectorCard } from "./SectorCard";

export function BusinessCards() {
  useUiLanguage();
  return (
    <>
      <SectorCard
        title={translateUi("Multi-Crew Allocation Matrix")}
        subtitle={translateUi("Active site field teams across Mannheim & Heidelberg.")}
      />
      <SectorCard
        title={translateUi("Team & Crew Onboarding")}
        subtitle={translateUi("Invite field crew members to access the company dashboard.")}
      />
      <SectorCard
        title={translateUi("Išlaidos Mobile Expense Capture")}
        subtitle={translateUi("Drop or photograph receipts straight from the smartphone.")}
      />
    </>
  );
}
