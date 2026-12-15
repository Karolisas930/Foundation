/**
 * Supported service countries: the 27 EU member states plus
 * Switzerland, Norway and the United Kingdom. ISO 3166-1 alpha-2 codes are
 * what we persist (profiles.country, jobs.country).
 */
export interface ServiceCountry {
  code: string;
  name: string;
  flag: string;
}

export const DEFAULT_COUNTRY = "DE";

export const SERVICE_COUNTRIES: readonly ServiceCountry[] = [
  { code: "AT", name: "Austria", flag: "🇦🇹" },
  { code: "BE", name: "Belgium", flag: "🇧🇪" },
  { code: "BG", name: "Bulgaria", flag: "🇧🇬" },
  { code: "HR", name: "Croatia", flag: "🇭🇷" },
  { code: "CY", name: "Cyprus", flag: "🇨🇾" },
  { code: "CZ", name: "Czechia", flag: "🇨🇿" },
  { code: "DK", name: "Denmark", flag: "🇩🇰" },
  { code: "EE", name: "Estonia", flag: "🇪🇪" },
  { code: "FI", name: "Finland", flag: "🇫🇮" },
  { code: "FR", name: "France", flag: "🇫🇷" },
  { code: "DE", name: "Germany", flag: "🇩🇪" },
  { code: "GR", name: "Greece", flag: "🇬🇷" },
  { code: "HU", name: "Hungary", flag: "🇭🇺" },
  { code: "IE", name: "Ireland", flag: "🇮🇪" },
  { code: "IT", name: "Italy", flag: "🇮🇹" },
  { code: "LV", name: "Latvia", flag: "🇱🇻" },
  { code: "LT", name: "Lithuania", flag: "🇱🇹" },
  { code: "LU", name: "Luxembourg", flag: "🇱🇺" },
  { code: "MT", name: "Malta", flag: "🇲🇹" },
  { code: "NL", name: "Netherlands", flag: "🇳🇱" },
  { code: "PL", name: "Poland", flag: "🇵🇱" },
  { code: "PT", name: "Portugal", flag: "🇵🇹" },
  { code: "RO", name: "Romania", flag: "🇷🇴" },
  { code: "SK", name: "Slovakia", flag: "🇸🇰" },
  { code: "SI", name: "Slovenia", flag: "🇸🇮" },
  { code: "ES", name: "Spain", flag: "🇪🇸" },
  { code: "SE", name: "Sweden", flag: "🇸🇪" },
  { code: "CH", name: "Switzerland", flag: "🇨🇭" },
  { code: "NO", name: "Norway", flag: "🇳🇴" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
];

export function normalizeCountry(code: string | null | undefined): string {
  const c = (code ?? "").trim().toUpperCase();
  return SERVICE_COUNTRIES.some((x) => x.code === c) ? c : DEFAULT_COUNTRY;
}

/** Germany uses five digits; other supported countries allow their local letters, spaces and hyphens. */
export function isServicePostalCode(value: string, country: string): boolean {
  return country === "DE" ? /^\d{5}$/.test(value) : /^[A-Z0-9][A-Z0-9 -]{1,11}$/i.test(value.trim());
}
