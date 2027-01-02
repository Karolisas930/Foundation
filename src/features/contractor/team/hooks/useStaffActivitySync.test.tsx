// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { clear } from "idb-keyval";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadStaffOutbox } from "../staff-activity-outbox";
import { useStaffActivitySync } from "./useStaffActivitySync";

const mocked = vi.hoisted(() => ({
  saveHours: vi.fn(), saveReceipt: vi.fn(), getSession: vi.fn(),
  savePhoto: vi.fn(), listPhotos: vi.fn(), deletePhoto: vi.fn(), upsertPhoto: vi.fn(),
  list: vi.fn(), markHours: vi.fn(), markReceipt: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getSession: mocked.getSession, onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })) } } }));
vi.mock("@/lib/staff-activity.functions", () => ({
  saveStaffHoursEntry: mocked.saveHours, saveStaffReceiptEntry: mocked.saveReceipt,
  listStaffActivityEntries: mocked.list,
  deleteStaffHoursEntry: vi.fn(), deleteStaffReceiptEntry: vi.fn(), getStaffReceiptDownload: vi.fn(),
}));
vi.mock("@/lib/staff-photos.functions", () => ({
  saveStaffPhotoEntry: mocked.savePhoto, listStaffPhotos: mocked.listPhotos, deleteStaffPhotoEntry: mocked.deletePhoto,
}));
vi.mock("../team-store", () => ({
  removePhoto: vi.fn(), upsertSyncedPhoto: mocked.upsertPhoto,
  markTimeLogSynced: mocked.markHours, markReceiptSynced: mocked.markReceipt,
  removeTimeLog: vi.fn(), removeReceipt: vi.fn(), upsertSyncedTimeLog: vi.fn(), upsertSyncedReceipt: vi.fn(),
}));
const userId = "5f3257a4-f28d-4c1b-a5c1-2f32ea231a67";
const id = "6b170c1c-ef2f-4a35-9792-c65f258f3175";
let current: ReturnType<typeof useStaffActivitySync> | null = null;
let root: Root;
function Probe() { current = useStaffActivitySync(); return null; }
async function mount() {
  const container = document.createElement("div"); document.body.append(container);
  root = createRoot(container);
  await act(async () => { root.render(<Probe />); });
  if (!current) throw new Error("Sync hook not mounted");
  return current as ReturnType<typeof useStaffActivitySync>;
}
beforeEach(async () => {
  await clear(); vi.clearAllMocks();
  Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
  mocked.getSession.mockResolvedValue({ data: { session: { user: { id: userId } } } });
  mocked.list.mockResolvedValue({ hours: [], receipts: [] });
  mocked.listPhotos.mockResolvedValue([]);
  mocked.savePhoto.mockResolvedValue({ id });
  mocked.deletePhoto.mockResolvedValue({ ok: true });
  mocked.saveHours.mockResolvedValue({ id });
  mocked.saveReceipt.mockResolvedValue({ id, mediaKey: "private/receipt.png" });
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
afterEach(async () => { await act(async () => root?.unmount()); document.body.innerHTML = ""; current = null; });

describe("staff activity reconnect flow", () => {
  it("keeps hours offline, then syncs once on the online event and clears the queue", async () => {
    const sync = await mount();
    await act(async () => { await sync.enqueueHours("owner", "Owner", { id, date: "2026-12-12", hours: 7.5, createdAt: "2026-12-12T08:00:00.000Z" }); await sync.flush(); });
    expect(mocked.saveHours).not.toHaveBeenCalled();
    expect(await loadStaffOutbox(userId)).toHaveLength(1);
    Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
    await act(async () => { window.dispatchEvent(new Event("online")); await new Promise((resolve) => setTimeout(resolve, 30)); });
    expect(mocked.saveHours).toHaveBeenCalledTimes(1);
    expect(mocked.saveHours.mock.calls[0]?.[0].data.hours).toBe(7.5);
    expect(await loadStaffOutbox(userId)).toEqual([]);
    expect(mocked.markHours).toHaveBeenCalledWith("owner", id);
  });
  it("retains receipt bytes after an upload fails, then removes them only on success", async () => {
    const sync = await mount();
    await act(async () => { await sync.enqueueReceipt("owner", "Owner", { id, label: "Fuel", amount: 42.5, date: "2026-12-12", createdAt: "2026-12-12T08:00:00.000Z", dataUrl: "data:image/png;base64,aGVsbG8=", fileName: "fuel.png" }); });
    Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
    mocked.saveReceipt.mockRejectedValueOnce(new Error("Upload unavailable"));
    await act(async () => { await sync.flush(); });
    const pending = await loadStaffOutbox(userId);
    expect(pending[0]?.entry.id).toBe(id);
    expect(pending[0]?.kind).toBe("receipt");
    expect(mocked.markReceipt).not.toHaveBeenCalled();
    await act(async () => { await sync.flush(); });
    expect(await loadStaffOutbox(userId)).toEqual([]);
    const form = mocked.saveReceipt.mock.calls[1]?.[0].data as FormData;
    expect((form.get("file") as File).size).toBe(5);
    expect(form.get("amount")).toBe("42.5");
    expect(mocked.markReceipt).toHaveBeenCalledWith("owner", id, "private/receipt.png");
  });
});


describe("staff photo offline sync", () => {
  const photo = { id, kind: "before" as const, jobRef: "Roof repairs", note: "Arrival",
    dataUrl: "data:image/png;base64,aGVsbG8=", fileName: "roof.png", fileType: "image/png",
    createdAt: "2027-01-01T08:00:00.000Z", syncStatus: "pending" as const };
  it("keeps photo bytes offline and retries with the same id after an upload failure", async () => {
    const sync = await mount();
    await act(async () => { await sync.enqueuePhoto("owner", "Owner", photo); await sync.flush(); });
    expect(mocked.savePhoto).not.toHaveBeenCalled();
    expect(await loadStaffOutbox(userId)).toHaveLength(1);
    Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
    mocked.savePhoto.mockRejectedValueOnce(new Error("R2 unavailable"));
    await act(async () => { await sync.flush(); });
    const pending = await loadStaffOutbox(userId);
    expect(pending[0]?.kind).toBe("photo");
    expect(pending[0]?.entry).toMatchObject({ id, dataUrl: photo.dataUrl });
    await act(async () => { await sync.flush(); });
    expect(await loadStaffOutbox(userId)).toEqual([]);
    expect(mocked.savePhoto).toHaveBeenCalledTimes(2);
    for (const call of mocked.savePhoto.mock.calls) {
      const form = call[0].data as FormData;
      expect(form.get("id")).toBe(id);
      expect(form.get("kind")).toBe("before");
      expect((form.get("file") as File).size).toBe(5);
    }
  });
  it("does not send one account's queued photos after switching accounts", async () => {
    const sync = await mount();
    await act(async () => { await sync.enqueuePhoto("owner", "Owner", photo); });
    mocked.getSession.mockResolvedValue({ data: { session: { user: { id: "other-account" } } } });
    Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
    await act(async () => { await sync.flush(); });
    expect(mocked.savePhoto).not.toHaveBeenCalled();
    expect(await loadStaffOutbox(userId)).toHaveLength(1);
  });
  it("requires connectivity for deletion and retains the queue when cloud deletion fails", async () => {
    const sync = await mount();
    await act(async () => { await sync.enqueuePhoto("owner", "Owner", photo); });
    await expect(sync.removePhoto("owner", id)).rejects.toThrow("Reconnect");
    expect(mocked.deletePhoto).not.toHaveBeenCalled();
    Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
    mocked.deletePhoto.mockRejectedValueOnce(new Error("Could not remove cloud file"));
    await expect(sync.removePhoto("owner", id)).rejects.toThrow("Could not remove cloud file");
    expect(await loadStaffOutbox(userId)).toHaveLength(1);
    await act(async () => { await sync.removePhoto("owner", id); });
    expect(await loadStaffOutbox(userId)).toEqual([]);
  });
});
