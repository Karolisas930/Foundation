import { useTranslation } from "react-i18next";
import i18n from "./config";

/** Static, developer-authored interface copy only. Never pass customer content here. */
export function translateUi(source: string): string {
  const text = String(i18n.t(source, { ns: "ui", defaultValue: source, keySeparator: false, nsSeparator: false }));
  // JSX entities become literal strings after extraction; retain their original display.
  const entities: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: "\u00a0", middot: "·", euro: "€" };
  return text.replace(/&([a-z]+);/g, (match, entity: string) => entities[entity] ?? match);
}

/** Subscribe a screen without remounting it or clearing unsaved form input. */
export function useUiLanguage() {
  useTranslation("ui");
}

export function UiText({ source }: { source: string }) {
  useUiLanguage();
  return <>{translateUi(source)}</>;
}
