import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { type StaffPhotoEntry, isStaffPhotoEntry, staffPhotoFieldsSchema, validateStaffPhotoFile } from "./staff-activity.shared";

export const saveStaffPhotoEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => {
    if (!(raw instanceof FormData)) throw new Error("Expected photo form data.");
    const fields = staffPhotoFieldsSchema.parse(Object.fromEntries(raw.entries()));
    const file = raw.get("file");
    if (!(file instanceof File)) throw new Error("Choose a photo.");
    validateStaffPhotoFile(file);
    return { ...fields, file };
  })
  .handler(async ({ data, context }) => {
    const { resolveStaffActor } = await import("./staff-activity.server");
    const actor = await resolveStaffActor(context.supabase, context.userId, data.memberId, data.memberName, "photos");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { readStaffPhoto } = await import("./staff-photos.server");
    const existing = await readStaffPhoto(supabaseAdmin, data.id, actor);
    if (existing) {
      if (existing.memberId !== actor.memberId) throw new Error("This photo belongs to another staff member.");
      return existing;
    }
    const { staffPhotoKey } = await import("./storage-tree");
    const { getR2 } = await import("./r2.server");
    // Filename is derived from the id/type, not user input, so a retry cannot overwrite another photo.
    const extension = data.file.type.split("/")[1] ?? "jpg";
    const fileName = `${data.id}.${extension}`;
    const mediaKey = staffPhotoKey(actor.ownerId, actor.memberId, data.id, data.createdAt.slice(0, 10), fileName);
    await getR2().put(mediaKey, await data.file.arrayBuffer(), data.file.type, true);
    const entry = {
      activityKind: "staff_photo" as const, id: data.id, memberId: actor.memberId, memberName: actor.memberName,
      kind: data.kind, jobRef: data.jobRef, ...(data.jobId ? { jobId: data.jobId } : {}), note: data.note, createdAt: data.createdAt,
      mediaKey, fileName, fileType: data.file.type,
    };
    const { error } = await supabaseAdmin.from("site_diary_entries").upsert({
      id: entry.id, owner_id: actor.ownerId, job_id: entry.jobId ?? entry.jobRef, media_key: mediaKey,
      data: entry as unknown as Json, created_at: entry.createdAt,
    }, { onConflict: "id", ignoreDuplicates: true });
    if (error) throw new Error("Could not save the photo. It remains on this device for another try.");
    const saved = await readStaffPhoto(supabaseAdmin, data.id, actor);
    if (!saved || saved.memberId !== actor.memberId) throw new Error("Could not verify the saved photo.");
    return saved;
  });

export const listStaffPhotos = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { resolveStaffActor } = await import("./staff-activity.server");
    const actor = await resolveStaffActor(context.supabase, context.userId, null, null);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let query = supabaseAdmin.from("site_diary_entries").select("data")
      .eq("owner_id", actor.ownerId).eq("data->>activityKind", "staff_photo")
      .order("created_at", { ascending: false }).limit(200);
    if (!actor.isOwner) query = query.eq("data->>memberId", actor.memberId);
    const { data, error } = await query;
    if (error) throw new Error("Could not load synced photos.");
    const { getR2 } = await import("./r2.server");
    const { assertStaffPhotoMedia } = await import("./staff-photos.server");
    const entries = (data as { data: unknown }[] | null ?? []).map((row) => row.data).filter(isStaffPhotoEntry);
    for (const entry of entries) assertStaffPhotoMedia(entry, actor.ownerId);
    return Promise.all(entries.map(async (entry: StaffPhotoEntry) => ({ ...entry, dataUrl: await getR2().signedUrl(entry.mediaKey, 3600) })));
  });

export const deleteStaffPhotoEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { resolveStaffActor } = await import("./staff-activity.server");
    const actor = await resolveStaffActor(context.supabase, context.userId, null, null, "photos");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { readStaffPhoto } = await import("./staff-photos.server");
    const entry = await readStaffPhoto(supabaseAdmin, data.id, actor);
    if (!entry) return { ok: true };
    const { getR2 } = await import("./r2.server");
    // Retain the row on file removal failure so deletion can be retried safely.
    await getR2().remove(entry.mediaKey);
    const { error } = await supabaseAdmin.from("site_diary_entries").delete().eq("id", data.id).eq("owner_id", actor.ownerId);
    if (error) throw new Error("Could not delete the photo. Please try again.");
    return { ok: true };
  });
