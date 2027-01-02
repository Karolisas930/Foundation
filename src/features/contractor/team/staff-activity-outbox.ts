import { get, update } from "idb-keyval";
import type { JobPhoto, ReceiptEntry, TimeLog } from "./team-store";

export type PendingHoursOperation = {
  kind: "hours";
  userId: string;
  entry: TimeLog & { memberId: string; memberName: string };
};

export type PendingReceiptOperation = {
  kind: "receipt";
  userId: string;
  entry: ReceiptEntry & { memberId: string; memberName: string; fileName?: string; fileType?: string };
};

export type PendingPhotoOperation = {
  kind: "photo";
  userId: string;
  entry: JobPhoto & { memberId: string; memberName: string };
};
export type PendingStaffOperation = PendingHoursOperation | PendingReceiptOperation | PendingPhotoOperation;

const keyFor = (userId: string) => `hw:staff-activity-outbox:v1:${userId}`;

function validOperations(parsed: unknown, userId: string): PendingStaffOperation[] {
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is PendingStaffOperation => {
    if (!item || typeof item !== "object") return false;
    const candidate = item as Partial<PendingStaffOperation>;
    return (candidate.kind === "hours" || candidate.kind === "receipt" || candidate.kind === "photo") &&
      candidate.userId === userId && typeof candidate.entry?.id === "string" &&
      typeof candidate.entry.memberId === "string";
  });
}

export async function loadStaffOutbox(userId: string): Promise<PendingStaffOperation[]> {
  if (typeof window === "undefined" || !userId) return [];
  return validOperations(await get(keyFor(userId)), userId);
}

/** Atomic IndexedDB writes keep receipt images outside the small localStorage quota. */
export async function enqueueStaffOperation(
  userId: string,
  operation: PendingStaffOperation,
): Promise<PendingStaffOperation[]> {
  if (operation.userId !== userId) throw new Error("The queued entry belongs to another account.");
  try {
    await update(keyFor(userId), (value: unknown) => [
      ...validOperations(value, userId).filter((item) => item.entry.id !== operation.entry.id),
      operation,
    ]);
  } catch {
    throw new Error("Could not save offline. Free device storage and try again before leaving this page.");
  }
  return loadStaffOutbox(userId);
}

export async function dequeueStaffOperation(userId: string, entryId: string): Promise<PendingStaffOperation[]> {
  await update(keyFor(userId), (value: unknown) =>
    validOperations(value, userId).filter((item) => item.entry.id !== entryId),
  );
  return loadStaffOutbox(userId);
}

export function dataUrlToFile(dataUrl: string, fileName: string, fallbackType: string): File {
  const [head = "", encoded = ""] = dataUrl.split(",");
  const type = /data:([^;]+)/.exec(head)?.[1] ?? fallbackType;
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new File([bytes], fileName, { type });
}
