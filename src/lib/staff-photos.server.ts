import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { StaffActor } from "./staff-activity.server";
import { isStaffPhotoEntry, type StaffPhotoEntry } from "./staff-activity.shared";
import { staffPhotoKey } from "./storage-tree";

/** Never sign or remove a key supplied through unrelated diary metadata. */
export function assertStaffPhotoMedia(entry: StaffPhotoEntry, ownerId: string) {
  const expected = staffPhotoKey(ownerId, entry.memberId, entry.id, entry.createdAt.slice(0, 10), entry.fileName);
  if (entry.mediaKey !== expected) throw new Error("Photo not found.");
}

/** Every id lookup verifies company and staff before touching private media. */
export async function readStaffPhoto(client: SupabaseClient<Database>, id: string, actor: StaffActor) {
  const { data: row, error } = await client.from("site_diary_entries").select("owner_id,data").eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load this photo.");
  if (!row) return null;
  if (row.owner_id !== actor.ownerId || !isStaffPhotoEntry(row.data) ||
    (!actor.isOwner && row.data.memberId !== actor.memberId)) throw new Error("Photo not found.");
  if (row.data.id !== id) throw new Error("Photo not found.");
  assertStaffPhotoMedia(row.data, actor.ownerId);
  return row.data;
}
