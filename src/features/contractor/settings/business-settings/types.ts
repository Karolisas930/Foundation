/**
 * Shared types, storage keys and status hook for the Business Settings modals.
 */
import { useEffect, useMemo, useState } from "react";

export type BusinessSettingsModal =
  | "email"
  | "payout"
  | "meister"
  | "insurance"
  | "handwerkskarte"
  | "freistellung"
  | null;

export type EmailState = { provider: "gmail" | "outlook"; address: string } | null;
export type PayoutState = {
  holder: string;
  iban: string;
  bic?: string;
  bank?: string;
} | null;
export type UploadState = {
  name: string;
  size: number;
  uploadedAt: string;
  status: "pending" | "verified";
} | null;

export const KEYS = {
  email: "hw:bs:email",
  payout: "hw:bs:payout",
  meister: "hw:bs:meister",
  insurance: "hw:bs:insurance",
  handwerkskarte: "hw:bs:handwerkskarte",
  freistellung: "hw:bs:freistellung",
} as const;

export function readJSON<T>(key: string): T | null {
  try {
    const v = typeof window === "undefined" ? null : localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}

export function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new StorageEvent("storage", { key }));
  } catch {
    /* ignore */
  }
}

export const DOC_KIND: Record<string, string> = {
  [KEYS.meister]: "meister",
  [KEYS.insurance]: "insurance",
  [KEYS.handwerkskarte]: "handwerkskarte",
  [KEYS.freistellung]: "freistellung",
};

/** Notify status listeners that business settings changed in the database. */
export function notifyBusinessSettingsChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("hw:bs:changed"));
}

type DocRow = { kind: string; file_name: string; size: number; created_at: string; status: string };

export async function loadLatestDoc(kind: string): Promise<(UploadState & { id: string; path: string }) | null> {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const { data } = await supabase
    .from("verification_documents")
    .select("id, file_name, size, created_at, status, media_key")
    .eq("owner_id", u.user.id)
    .eq("kind", kind)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    path: data.media_key,
    name: data.file_name,
    size: data.size,
    uploadedAt: data.created_at,
    status: data.status === "approved" ? "verified" : "pending",
  };
}

export function useBusinessSettingsStatus() {
  const [state, setState] = useState<{
    email: EmailState;
    payout: PayoutState;
    meister: UploadState;
    insurance: UploadState;
    handwerkskarte: UploadState;
    freistellung: UploadState;
  }>({ email: null, payout: null, meister: null, insurance: null, handwerkskarte: null, freistellung: null });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { supabase } = await import("@/integrations/supabase/client");
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id;
      if (!uid) return;
      const [p, f, d] = await Promise.all([
        supabase.from("profiles").select("bank_account_holder, bank_iban, bank_bic, bank_name").eq("id", uid).maybeSingle(),
        supabase.from("finanz_settings").select("connected_email, connected_email_provider").eq("user_id", uid).maybeSingle(),
        supabase.from("verification_documents").select("kind, file_name, size, created_at, status").eq("owner_id", uid).order("created_at", { ascending: false }),
      ]);
      if (cancelled) return;
      const docs = (d.data ?? []) as DocRow[];
      const doc = (kind: string): UploadState => {
        const r = docs.find((x) => x.kind === kind);
        return r ? { name: r.file_name, size: r.size, uploadedAt: r.created_at, status: r.status === "approved" ? "verified" : "pending" } : null;
      };
      setState({
        email: f.data?.connected_email
          ? { provider: f.data.connected_email_provider === "outlook" ? "outlook" : "gmail", address: f.data.connected_email }
          : null,
        payout: p.data?.bank_iban
          ? { holder: p.data.bank_account_holder ?? "", iban: p.data.bank_iban, bic: p.data.bank_bic ?? undefined, bank: p.data.bank_name ?? undefined }
          : null,
        meister: doc("meister") ?? doc("meisterbrief"),
        insurance: doc("insurance"),
        handwerkskarte: doc("handwerkskarte"),
        freistellung: doc("freistellung"),
      });
    }
    void load();
    const on = () => void load();
    window.addEventListener("hw:bs:changed", on);
    return () => { cancelled = true; window.removeEventListener("hw:bs:changed", on); };
  }, []);
  return useMemo(() => state, [state]);
}
