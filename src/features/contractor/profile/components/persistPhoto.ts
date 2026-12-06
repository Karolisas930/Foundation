import { supabase } from "@/integrations/supabase/client";
import { mediaUrl, uploadMedia } from "@/lib/media-upload";

/**
 * Upload a profile photo or banner to storage and save its address on the
 * signed-in user's profile row (avatar) and account details (both), so it
 * survives reloads and shows on every device. Returns the stored address.
 */
export async function persistPhoto(kind: "avatar" | "cover", file: File): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const uid = data?.session?.user?.id;
  if (!uid) throw new Error("please sign in again");
  const [key] = await uploadMedia([file], kind === "avatar" ? "avatar" : "banner");
  if (!key) throw new Error("upload failed");
  const url = mediaUrl(key);
  if (kind === "avatar") {
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: uid, avatar_url: url } as never, { onConflict: "id" });
    if (error) throw new Error(error.message);
  }
  const { error: metaError } = await supabase.auth.updateUser({
    data: kind === "avatar" ? { avatar_url: url } : { cover_url: url },
  });
  if (metaError && kind === "cover") throw new Error(metaError.message);
  return url;
}
