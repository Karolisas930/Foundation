import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { readStaffPhoto } from "./staff-photos.server";
import { staffPhotoKey } from "./storage-tree";

const photo = {
  activityKind: "staff_photo", id: "6b170c1c-ef2f-4a35-9792-c65f258f3175",
  memberId: "worker-1", memberName: "Alex", kind: "after", jobRef: "Roof repairs", note: "Finished",
  createdAt: "2027-01-01T08:00:00.000Z",
  mediaKey: staffPhotoKey("company-1", "worker-1", "6b170c1c-ef2f-4a35-9792-c65f258f3175", "2027-01-01", "photo.png"),
  fileName: "photo.png", fileType: "image/png",
};
const actor = { ownerId: "company-1", memberId: "worker-1", memberName: "Alex", isOwner: false };
function client(row: unknown) {
  const chain = { select() { return this; }, eq() { return this; }, maybeSingle: async () => ({ data: row, error: null }) };
  return { from: () => chain } as unknown as SupabaseClient<Database>;
}

describe("private staff photo ownership", () => {
  it("returns the existing photo for its worker so retries reuse the saved row", async () => {
    expect(await readStaffPhoto(client({ owner_id: "company-1", data: photo }), photo.id, actor)).toEqual(photo);
    expect(await readStaffPhoto(client(null), photo.id, actor)).toBeNull();
  });
  it("rejects another company's photo even for a company owner", async () => {
    await expect(readStaffPhoto(client({ owner_id: "company-2", data: photo }), photo.id, { ...actor, isOwner: true })).rejects.toThrow("Photo not found");
  });
  it("rejects another worker's photo while allowing their company owner to read it", async () => {
    const row = { owner_id: "company-1", data: { ...photo, memberId: "worker-2",
      mediaKey: staffPhotoKey("company-1", "worker-2", photo.id, "2027-01-01", "photo.png") } };
    await expect(readStaffPhoto(client(row), photo.id, actor)).rejects.toThrow("Photo not found");
    expect(await readStaffPhoto(client(row), photo.id, { ...actor, isOwner: true })).toMatchObject({ memberId: "worker-2" });
  });
  it("rejects a colliding non-photo diary row instead of overwriting it", async () => {
    await expect(readStaffPhoto(client({ owner_id: "company-1", data: { ...photo, activityKind: "note" } }), photo.id, actor)).rejects.toThrow("Photo not found");
  });
  it("rejects metadata that points to another company's private file", async () => {
    const row = { owner_id: "company-1", data: { ...photo,
      mediaKey: staffPhotoKey("company-2", "worker-1", photo.id, "2027-01-01", "photo.png") } };
    await expect(readStaffPhoto(client(row), photo.id, actor)).rejects.toThrow("Photo not found");
  });
});