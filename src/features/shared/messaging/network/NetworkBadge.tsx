import { UiText, useUiLanguage } from "@/i18n/ui";
export function NetworkBadge() {
  useUiLanguage();
  return (
    <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
      <UiText source={"B2B · Trade Network"} /></span>
  );
}
