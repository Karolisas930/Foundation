/**
 * i18next setup. English-first with German keys ready as the secondary
 * bundle. The LanguageSelector switches between supported locales.
 *
 * Locale strings live in ./locales/*.json — add keys there, not here.
 */
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";
import de from "./locales/de.json";

export type SupportedLang = {
  code: string;
  label: string;
  flag: string;
};

// Keep pending languages visible without pretending they have translations.
export const availableLanguageCodes = ["en", "de", "lt", "fr", "bg", "hr", "cs", "da", "nl", "et", "fi"];

// 24 official EU languages + Swiss German (gsw), Russian, Ukrainian, Norwegian.
// Each language loads its own static interface dictionary on demand.
export const supportedLanguages: SupportedLang[] = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "bg", label: "Български", flag: "🇧🇬" },
  { code: "hr", label: "Hrvatski", flag: "🇭🇷" },
  { code: "cs", label: "Čeština", flag: "🇨🇿" },
  { code: "da", label: "Dansk", flag: "🇩🇰" },
  { code: "nl", label: "Nederlands", flag: "🇳🇱" },
  { code: "et", label: "Eesti", flag: "🇪🇪" },
  { code: "fi", label: "Suomi", flag: "🇫🇮" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
  { code: "el", label: "Ελληνικά", flag: "🇬🇷" },
  { code: "hu", label: "Magyar", flag: "🇭🇺" },
  { code: "ga", label: "Gaeilge", flag: "🇮🇪" },
  { code: "it", label: "Italiano", flag: "🇮🇹" },
  { code: "lv", label: "Latviešu", flag: "🇱🇻" },
  { code: "lt", label: "Lietuvių", flag: "🇱🇹" },
  { code: "mt", label: "Malti", flag: "🇲🇹" },
  { code: "pl", label: "Polski", flag: "🇵🇱" },
  { code: "pt", label: "Português", flag: "🇵🇹" },
  { code: "ro", label: "Română", flag: "🇷🇴" },
  { code: "sk", label: "Slovenčina", flag: "🇸🇰" },
  { code: "sl", label: "Slovenščina", flag: "🇸🇮" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "sv", label: "Svenska", flag: "🇸🇪" },
  { code: "gsw", label: "Schwiizertüütsch", flag: "🇨🇭" },
  { code: "nb", label: "Norsk", flag: "🇳🇴" },
  { code: "ru", label: "Русский", flag: "🇷🇺" },
  { code: "uk", label: "Українська", flag: "🇺🇦" },
];

const resources = {
  en: { translation: en },
  de: { translation: de },
};

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: "en",
    fallbackLng: "en",
    supportedLngs: supportedLanguages.map((language) => language.code),
    ns: ["translation", "ui"],
    defaultNS: "translation",
    keySeparator: false,
    interpolation: { escapeValue: false },
    partialBundledLanguages: true,
    returnNull: false,
  });
}

/** Load only the selected language, not all 28 dictionaries into server memory. */
export async function selectLanguage(code: string): Promise<void> {
  if (!supportedLanguages.some((language) => language.code === code)) return;
  if (!availableLanguageCodes.includes(code)) throw new Error("This language is awaiting translation.");
  if (code !== "en" && !i18n.hasResourceBundle(code, "ui")) {
    const response = await fetch(`/i18n/${code}.json`);
    if (!response.ok) throw new Error("Language could not be loaded. Please try again.");
    const dictionary: { ui: Record<string, string>; translation: Record<string, string> } = await response.json();
    i18n.addResourceBundle(code, "ui", dictionary.ui, true, true);
    i18n.addResourceBundle(code, "translation", dictionary.translation, true, true);
  }
  await i18n.changeLanguage(code);
  document.documentElement.lang = code;
  document.documentElement.dir = "ltr";
  document.cookie = `handwerk_language=${code}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

/** Called after hydration so the initial client and server markup agree. */
export function restoreLanguage(): void {
  const saved = document.cookie.split("; ").find((entry) => entry.startsWith("handwerk_language="))?.split("=")[1];
  if (saved) void selectLanguage(saved).catch(() => { /* Retain English if offline. */ });
}

export default i18n;
