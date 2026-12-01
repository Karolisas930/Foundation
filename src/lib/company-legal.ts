/**
 * Company legal details captured at registration. Stored on
 * profiles.legal_info and read by the Impressum card and invoice templates,
 * so a company only types its details once.
 */
export type LegalInfo = {
  company?: string;
  director?: string;
  register?: string;
  vat?: string;
  taxNumber?: string;
  responsible?: string;
  address?: string;
  postalCode?: string;
  city?: string;
  email?: string;
  phone?: string;
};

/** "de 123 456.789" → "DE123456789". */
export function normalizeVatId(v: string | null | undefined): string {
  return (v ?? "").replace(/[\s.\-]/g, "").toUpperCase();
}

export function buildLegalInfo(input: {
  companyName?: string;
  directorName?: string;
  vatId?: string;
  register?: string;
  taxNumber?: string;
  address?: string;
  postalCode?: string;
  city?: string;
  email?: string;
  phone?: string;
}): LegalInfo {
  const t = (s?: string) => (s ?? "").trim() || undefined;
  const director = t(input.directorName);
  const out: LegalInfo = {
    company: t(input.companyName),
    director,
    responsible: director,
    vat: normalizeVatId(input.vatId) || undefined,
    register: t(input.register),
    taxNumber: t(input.taxNumber),
    address: t(input.address),
    postalCode: t(input.postalCode),
    city: t(input.city),
    email: t(input.email)?.toLowerCase(),
    phone: t(input.phone),
  };
  (Object.keys(out) as (keyof LegalInfo)[]).forEach((k) => out[k] === undefined && delete out[k]);
  return out;
}

/** New non-empty values win; existing values the form left blank are kept. */
export function mergeLegalInfo(existing: unknown, next: LegalInfo): LegalInfo {
  const base = existing && typeof existing === "object" ? (existing as LegalInfo) : {};
  return { ...base, ...next };
}
