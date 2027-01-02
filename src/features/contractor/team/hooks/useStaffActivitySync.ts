import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { deleteStaffPhotoEntry, listStaffPhotos, saveStaffPhotoEntry } from "@/lib/staff-photos.functions";
import {
  deleteStaffHoursEntry,
  deleteStaffReceiptEntry,
  getStaffReceiptDownload,
  listStaffActivityEntries,
  saveStaffHoursEntry,
  saveStaffReceiptEntry,
} from "@/lib/staff-activity.functions";
import {
  dataUrlToFile,
  dequeueStaffOperation,
  enqueueStaffOperation,
  loadStaffOutbox,
} from "../staff-activity-outbox";
import {
  markReceiptSynced,
  markTimeLogSynced,
  removeReceipt,
  removeTimeLog,
  upsertSyncedReceipt,
  upsertSyncedTimeLog,
  removePhoto,
  type JobPhoto,
  type ReceiptEntry,
  type TimeLog,
} from "../team-store";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function sessionUserId(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    const id = data.session?.user.id;
    return id && !id.startsWith("demo:") ? id : null;
  } catch {
    return null;
  }
}

/** Device-first staff activity with automatic retries when connectivity returns. */
export function useStaffActivitySync() {
  const savePhoto = useServerFn(saveStaffPhotoEntry);
  const fetchPhotos = useServerFn(listStaffPhotos);
  const deletePhotoRemote = useServerFn(deleteStaffPhotoEntry);
  const [photos, setPhotos] = useState<(JobPhoto & { memberId: string; memberName: string })[]>([]);
  const saveHours = useServerFn(saveStaffHoursEntry);
  const saveReceipt = useServerFn(saveStaffReceiptEntry);
  const fetchActivity = useServerFn(listStaffActivityEntries);
  const fetchReceiptDownload = useServerFn(getStaffReceiptDownload);
  const deleteHoursRemote = useServerFn(deleteStaffHoursEntry);
  const deleteReceiptRemote = useServerFn(deleteStaffReceiptEntry);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const flushing = useRef(false);

  const refreshPending = useCallback(async () => {
    const userId = await sessionUserId();
    const operations = userId ? await loadStaffOutbox(userId) : [];
    if (!userId) setPhotos([]);
    setPendingCount(operations.length);
    const pendingPhotos = operations.filter((operation) => operation.kind === "photo").map((operation) => operation.entry);
    setPhotos((current) => [...current.filter((entry) => !pendingPhotos.some((photo) => photo.id === entry.id)), ...pendingPhotos]);
    for (const operation of operations) {
      if (operation.kind === "hours") upsertSyncedTimeLog(operation.entry.memberId, operation.entry);
      else if (operation.kind === "receipt") upsertSyncedReceipt(operation.entry.memberId, operation.entry);
    }
  }, []);

  const refreshRemote = useCallback(async () => {
    const userId = await sessionUserId();
    if (!userId) return;
    try {
      const remote = await fetchActivity();
      if (await sessionUserId() !== userId) return;
      for (const entry of remote.hours) {
        upsertSyncedTimeLog(entry.memberId, {
          id: entry.id,
          date: entry.workDate,
          hours: entry.hours,
          ...(entry.job ? { jobRef: entry.job } : {}),
          ...(entry.notes ? { note: entry.notes } : {}),
          createdAt: entry.createdAt,
          syncStatus: "synced",
        });
      }
      for (const entry of remote.receipts) {
        upsertSyncedReceipt(entry.memberId, {
          id: entry.id,
          label: entry.label,
          amount: entry.amount,
          date: entry.date,
          ...(entry.vendor ? { vendor: entry.vendor } : {}),
          ...(entry.mediaKey ? { mediaKey: entry.mediaKey } : {}),
          ...(entry.fileName ? { fileName: entry.fileName } : {}),
          ...(entry.fileType ? { fileType: entry.fileType } : {}),
          createdAt: new Date(entry.createdAt).toISOString(),
          syncStatus: "synced",
        });
      }
    } catch (error) {
      console.warn("Staff activity refresh failed:", error);
    }
  }, [fetchActivity]);

  const refreshPhotos = useCallback(async () => {
    const userId = await sessionUserId();
    if (!userId) { setPhotos([]); return; }
    try {
      const entries = await fetchPhotos();
      if (await sessionUserId() !== userId) return;
      const remote = entries.map((entry) => ({ ...entry, syncStatus: "synced" as const }));
      setPhotos(remote);
      await refreshPending();
    } catch (error) { console.warn("Photo refresh failed:", error); }
  }, [fetchPhotos, refreshPending]);

  const flush = useCallback(async () => {
    if (flushing.current || !navigator.onLine) return;
    flushing.current = true;
    const userId = await sessionUserId();
    if (!userId) {
      flushing.current = false;
      setPendingCount(0);
      return;
    }
    setSyncing(true);
    setLastError(null);
    try {
      const operations = await loadStaffOutbox(userId);
      setPendingCount(operations.length);
      for (const operation of operations) {
        if (await sessionUserId() !== userId) break;
        try {
          if (operation.kind === "hours") {
            const entry = operation.entry;
            await saveHours({
              data: {
                id: entry.id,
                memberId: entry.memberId,
                memberName: entry.memberName,
                workDate: entry.date,
                hours: entry.hours,
                job: entry.jobRef?.trim() || null,
                notes: entry.note?.trim() || null,
                createdAt: entry.createdAt,
              },
            });
            markTimeLogSynced(entry.memberId, entry.id);
          } else if (operation.kind === "receipt") {
            const entry = operation.entry;
            const form = new FormData();
            form.set("id", entry.id);
            form.set("memberId", entry.memberId);
            form.set("memberName", entry.memberName);
            form.set("label", entry.label);
            form.set("amount", String(entry.amount));
            form.set("date", entry.date);
            form.set("vendor", entry.vendor ?? "");
            form.set("createdAt", entry.createdAt);
            if (entry.dataUrl) {
              const fileName = entry.fileName ?? `receipt-${entry.id}.jpg`;
              form.set("fileName", fileName);
              form.set(
                "file",
                dataUrlToFile(entry.dataUrl, fileName, entry.fileType ?? "image/jpeg"),
              );
            }
            const result = await saveReceipt({ data: form });
            markReceiptSynced(entry.memberId, entry.id, result.mediaKey);
          }
          if (operation.kind === "photo") {
            const entry = operation.entry;
            const form = new FormData();
            form.set("id", entry.id); form.set("memberId", entry.memberId); form.set("memberName", entry.memberName);
            form.set("kind", entry.kind); form.set("jobRef", entry.jobRef ?? ""); form.set("note", entry.note ?? "");
            if (entry.jobId) form.set("jobId", entry.jobId);
            form.set("createdAt", entry.createdAt);
            form.set("file", dataUrlToFile(entry.dataUrl, entry.fileName ?? `${entry.id}.jpg`, entry.fileType ?? "image/jpeg"));
            const saved = await savePhoto({ data: form });
            if (await sessionUserId() === userId) {
              setPhotos((current) => current.map((photo) => photo.id === entry.id
                ? { ...photo, mediaKey: saved.mediaKey, syncStatus: "synced" as const } : photo));
            }
          }
          if (await sessionUserId() !== userId) break;
          window.dispatchEvent(new Event("hw:staff-sync"));
          const remaining = await dequeueStaffOperation(userId, operation.entry.id);
          setPendingCount(remaining.length);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Sync failed. Please try again.";
          setLastError(message);
          if (!navigator.onLine) break;
        }
      }
    } finally {
      flushing.current = false;
      setSyncing(false);
      await refreshPhotos();
      await refreshPending();
    }
  }, [refreshPending, refreshPhotos, saveHours, saveReceipt, savePhoto]);

  useEffect(() => {
    void refreshPending();
    void refreshRemote();
    void refreshPhotos();
    void flush();
    let unsubscribe: (() => void) | undefined;
    try {
      const { data: authListener } = supabase.auth.onAuthStateChange(() => {
        setPhotos([]);
        setPendingCount(0);
        setLastError(null);
        queueMicrotask(() => { void refreshPending(); void refreshPhotos(); });
      });
      unsubscribe = () => authListener.subscription.unsubscribe();
    } catch {
      // A workspace without the live connection can still show the signed-out page.
    }
    const online = () => void flush().then(refreshRemote);
    const focus = () => void flush().then(refreshPhotos);
    window.addEventListener("online", online);
    window.addEventListener("focus", focus);
    return () => { unsubscribe?.(); window.removeEventListener("online", online); window.removeEventListener("focus", focus); };
  }, [flush, refreshRemote, refreshPending, refreshPhotos]);

  const enqueuePhoto = useCallback(async (memberId: string, memberName: string, entry: JobPhoto) => {
    const userId = await sessionUserId();
    if (!userId) throw new Error("Sign in before saving job photos.");
    const queue = await enqueueStaffOperation(userId, { kind: "photo", userId, entry: { ...entry, memberId, memberName } });
    setPendingCount(queue.length);
    await refreshPending();
  }, [refreshPending]);

  const removePhotoEntry = useCallback(async (memberId: string, id: string) => {
    if (flushing.current) throw new Error("Wait for syncing to finish before deleting a photo.");
    const userId = await sessionUserId();
    if (!userId) throw new Error("Sign in before deleting photos.");
    const pending = (await loadStaffOutbox(userId)).some((operation) => operation.kind === "photo" && operation.entry.id === id);
    // A failed response may still have saved the row, so online deletion always verifies the server too.
    if (navigator.onLine) await deletePhotoRemote({ data: { id } });
    else throw new Error("Reconnect before deleting photos so their cloud copy is removed too.");
    if (pending) await dequeueStaffOperation(userId, id);
    removePhoto(memberId, id);
    setPhotos((current) => current.filter((entry) => entry.id !== id));
    await refreshPending();
  }, [deletePhotoRemote, refreshPending]);

  const enqueueHours = useCallback(
    async (memberId: string, memberName: string, entry: TimeLog) => {
      const userId = await sessionUserId();
      if (!userId) return false;
      const queue = await enqueueStaffOperation(userId, {
        kind: "hours",
        userId,
        entry: { ...entry, memberId, memberName },
      });
      setPendingCount(queue.length);
      return true;
    },
    [],
  );

  const enqueueReceipt = useCallback(
    async (memberId: string, memberName: string, entry: ReceiptEntry) => {
      const userId = await sessionUserId();
      if (!userId) return false;
      const queue = await enqueueStaffOperation(userId, {
        kind: "receipt",
        userId,
        entry: { ...entry, memberId, memberName },
      });
      setPendingCount(queue.length);
      return true;
    },
    [],
  );

  const removeHours = useCallback(
    async (memberId: string, entryId: string) => {
      const userId = await sessionUserId();
      if (userId && (await loadStaffOutbox(userId)).some((item) => item.entry.id === entryId)) {
        await dequeueStaffOperation(userId, entryId);
        removeTimeLog(memberId, entryId);
        await refreshPending();
        return;
      }
      if (UUID.test(entryId)) await deleteHoursRemote({ data: { id: entryId } });
      removeTimeLog(memberId, entryId);
    },
    [deleteHoursRemote, refreshPending],
  );

  const removeReceiptEntry = useCallback(
    async (memberId: string, entryId: string) => {
      const userId = await sessionUserId();
      if (userId && (await loadStaffOutbox(userId)).some((item) => item.entry.id === entryId)) {
        await dequeueStaffOperation(userId, entryId);
        removeReceipt(memberId, entryId);
        await refreshPending();
        return;
      }
      if (UUID.test(entryId)) await deleteReceiptRemote({ data: { id: entryId } });
      removeReceipt(memberId, entryId);
    },
    [deleteReceiptRemote, refreshPending],
  );

  const openReceipt = useCallback(
    async (entryId: string) => {
      const { url } = await fetchReceiptDownload({ data: { id: entryId } });
      window.open(url, "_blank", "noopener,noreferrer");
    },
    [fetchReceiptDownload],
  );

  return {
    photos,
    enqueuePhoto,
    removePhoto: removePhotoEntry,
    refreshPhotos,
    pendingCount,
    syncing,
    lastError,
    flush,
    refreshRemote,
    enqueueHours,
    enqueueReceipt,
    removeHours,
    removeReceipt: removeReceiptEntry,
    openReceipt,
  };
}
