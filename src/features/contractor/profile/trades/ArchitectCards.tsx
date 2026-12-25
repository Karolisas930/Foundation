import { translateUi, useUiLanguage } from "@/i18n/ui";
import { SectorCard } from "./SectorCard";

export function ArchitectCards() {
  useUiLanguage();
  return (
    <>
      <SectorCard
        title={translateUi("Official German HOAI Phase Progress Timeline")}
        subtitle={translateUi("Leistungsphasen mapping bubbles from LP 1 through LP 9.")}
      />
      <SectorCard
        title={translateUi("CAD Blueprint Vector Gallery")}
        subtitle={translateUi("Upload technical drawings into the three dedicated slots.")}
      />
      <SectorCard
        title={translateUi("Premium Architektenkammer Verified Profile")}
        subtitle={translateUi("Certified member of the German Chamber of Architects.")}
      />
    </>
  );
}
