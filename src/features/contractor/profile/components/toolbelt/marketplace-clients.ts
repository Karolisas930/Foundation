import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
/**
 * Marketplace clients — lightweight in-memory directory of past/known
 * marketplace clients that the Voice-to-Invoice sheet can quickly pick
 * from. Auto-fills client name + address (and inferred VAT type).
 *
 * When a real backend marketplace table exists, this can be swapped for
 * a server-fn query without changing the sheet API.
 */
export type MarketplaceClientType = "private" | "business" | "eu_business";

export type MarketplaceClient = {
  id: string;
  name: string;
  street?: string;
  postcode?: string;
  city?: string;
  type: MarketplaceClientType;
  vatId?: string;
  email?: string;
};

/** Live list of the signed-in contractor's saved clients (from the database). */
export let MARKETPLACE_CLIENTS: MarketplaceClient[] = [];
const listeners = new Set<() => void>();
let loading: Promise<void> | null = null;

const EU_VAT = /^(AT|BE|BG|CY|CZ|DK|EE|EL|ES|FI|FR|HR|HU|IE|IT|LT|LU|LV|MT|NL|PL|PT|RO|SE|SI|SK)/i;

export function refreshMarketplaceClients(): Promise<void> {
  loading = (async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) {
      MARKETPLACE_CLIENTS = [];
    } else {
      const { data } = await supabase
        .from("clients")
        .select("id, name, email, vat_id, address_line1, postal_code, city")
        .eq("owner_id", u.user.id)
        .order("name");
      MARKETPLACE_CLIENTS = (data ?? []).map((c: { id: string; name: string; email: string | null; vat_id: string | null; address_line1: string | null; postal_code: string | null; city: string | null }) => {
        const vat = c.vat_id?.trim() || undefined;
        const type: MarketplaceClientType = vat
          ? EU_VAT.test(vat)
            ? "eu_business"
            : "business"
          : "private";
        return {
          id: c.id,
          name: c.name,
          street: c.address_line1 ?? undefined,
          postcode: c.postal_code ?? undefined,
          city: c.city ?? undefined,
          type,
          vatId: vat,
          email: c.email ?? undefined,
        };
      });
    }
    listeners.forEach((l) => l());
  })();
  return loading;
}

/** React hook: returns the contractor's real clients and keeps them fresh. */
export function useMarketplaceClients(): MarketplaceClient[] {
  const [list, setList] = useState<MarketplaceClient[]>(MARKETPLACE_CLIENTS);
  useEffect(() => {
    const l = () => setList(MARKETPLACE_CLIENTS);
    listeners.add(l);
    if (!loading) void refreshMarketplaceClients();
    else void loading.then(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return list;
}

/** Auto-suggest a default VAT rate for a client type.
 *  private / business  → 19% (standard DE VAT)
 *  eu_business (valid VAT ID) → 0% Reverse Charge
 */
export function suggestVatRateForClient(c: MarketplaceClient): 0 | 7 | 19 {
  if (c.type === "eu_business" && c.vatId) return 0;
  return 19;
}
