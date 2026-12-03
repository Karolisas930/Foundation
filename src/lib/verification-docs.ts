/** Browser helpers for private verification documents (see /api/verification-docs). */
import { supabase } from "@/integrations/supabase/client";

async function authHeader(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Please sign in to upload documents.");
  return { Authorization: `Bearer ${token}` };
}

async function call<T>(input: string, init: RequestInit): Promise<T> {
  const res = await fetch(input, { ...init, headers: { ...(await authHeader()), ...(init.headers ?? {}) } });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(json.error ?? `request failed (${res.status})`);
  return json;
}

export type VerificationDocRow = {
  id: string; kind: string; file_name: string; mime: string; size: number;
  media_key: string; issuer: string | null; issued_on: string | null;
  status: "pending" | "approved" | "rejected"; created_at: string;
};

export async function uploadVerificationDoc(file: File, kind: string, extra: { issuer?: string; issuedOn?: string } = {}) {
  const fd = new FormData();
  fd.append("file", file, file.name);
  fd.append("kind", kind);
  if (extra.issuer) fd.append("issuer", extra.issuer);
  if (extra.issuedOn) fd.append("issuedOn", extra.issuedOn);
  const { doc } = await call<{ doc: VerificationDocRow }>("/api/verification-docs", { method: "POST", body: fd });
  return doc;
}

/** Short-lived (5 min) view links for the given document ids. */
export async function verificationDocLinks(ids: string[]): Promise<Record<string, string>> {
  if (!ids.length) return {};
  const { links } = await call<{ links: Record<string, string> }>(
    `/api/verification-docs?ids=${encodeURIComponent(ids.join(","))}`, { method: "GET" });
  return links;
}

export async function deleteVerificationDoc(id: string) {
  await call(`/api/verification-docs?id=${encodeURIComponent(id)}`, { method: "DELETE" });
}
