/** Browser helper: upload attachments to R2 via /api/public/media. */
import { supabase } from "@/integrations/supabase/client";

export type MediaScope = "job" | "avatar" | "banner";

export async function uploadMedia(files: (File | Blob)[], scope: MediaScope = "job"): Promise<string[]> {
  const headers: Record<string, string> = {};
  if (scope !== "job") {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error("please sign in again");
    headers["Authorization"] = `Bearer ${token}`;
  }
  const keys: string[] = [];
  for (const f of files) {
    const fd = new FormData();
    const name = f instanceof File ? f.name : `voice-${Date.now()}.webm`;
    fd.append("file", f, name);
    fd.append("scope", scope);
    const res = await fetch("/api/public/media", { method: "POST", body: fd, headers });
    const json = (await res.json().catch(() => ({}))) as { key?: string; error?: string };
    if (!res.ok || !json.key) throw new Error(json.error ?? `upload failed (${res.status})`);
    keys.push(json.key);
  }
  return keys;
}

export const mediaUrl = (key: string) => `/api/public/media?key=${encodeURIComponent(key)}`;
