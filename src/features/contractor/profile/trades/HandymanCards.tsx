import { translateUi, useUiLanguage } from "@/i18n/ui";
import { SectorCard } from "./SectorCard";

export function HandymanCards() {
  useUiLanguage();
  return (
    <>
      <SectorCard
        title={translateUi("7-Day Quick Booking Calendar Strip")}
        subtitle={translateUi("Horizontal booking lane — tap a day to reserve a job slot.")}
      />
      <SectorCard
        title={translateUi("Mileage Radius")}
        subtitle={translateUi("Adjust how far you are willing to travel for jobs.")}
      />
    </>
  );
}
