import { translateUi, useUiLanguage } from "@/i18n/ui";
import { SectorCard } from "./SectorCard";

export function DisposalCards() {
  useUiLanguage();
  return (
    <>
      <SectorCard
        title={translateUi("Environmental Compliance Stamp")}
        subtitle={translateUi("Verified legal accreditation under German waste law.")}
      />
      <SectorCard
        title={translateUi("Container Fleet Matrix")}
        subtitle={translateUi("Live drop-off availability and commercial skip rental pricing.")}
      />
      <SectorCard
        title={translateUi("Electronic Waste Manifest Pipeline")}
        subtitle={translateUi("Live eANV Manifest Status — digital bills of lading and eco-legal tracking.")}
      />
    </>
  );
}
