// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { clear } from "idb-keyval";
import { beforeEach, describe, expect, it } from "vitest";
import {
  dataUrlToFile,
  dequeueStaffOperation,
  enqueueStaffOperation,
  loadStaffOutbox,
  type PendingStaffOperation,
} from "./staff-activity-outbox";

const userId = "5f3257a4-f28d-4c1b-a5c1-2f32ea231a67";
const entryId = "6b170c1c-ef2f-4a35-9792-c65f258f3175";

const hoursOperation: PendingStaffOperation = {
  kind: "hours",
  userId,
  entry: {
    id: entryId,
    memberId: "owner",
    memberName: "Site Owner",
    date: "2026-12-12",
    hours: 7.5,
    jobRef: "Job #42",
    createdAt: "2026-12-12T08:00:00.000Z",
    syncStatus: "pending",
  },
};

describe("staff activity offline outbox", () => {
  beforeEach(async () => { localStorage.clear(); await clear(); });

  it("keeps a pending hours entry on the device for the signed-in account", async () => {
    await enqueueStaffOperation(userId, hoursOperation);
    expect(await loadStaffOutbox(userId)).toHaveLength(1);
    expect((await loadStaffOutbox(userId))[0]?.entry.id).toBe(entryId);
    expect(await loadStaffOutbox("another-user")).toEqual([]);
  });

  it("replaces the same entry on retry instead of queueing a duplicate", async () => {
    await enqueueStaffOperation(userId, hoursOperation);
    await enqueueStaffOperation(userId, hoursOperation);
    expect(await loadStaffOutbox(userId)).toHaveLength(1);
    await dequeueStaffOperation(userId, entryId);
    expect(await loadStaffOutbox(userId)).toEqual([]);
  });

  it("restores a queued receipt image as a file for upload", async () => {
    const file = dataUrlToFile("data:image/png;base64,aGVsbG8=", "receipt.png", "image/jpeg");
    expect(file.name).toBe("receipt.png");
    expect(file.type).toBe("image/png");
    expect(file.size).toBe(5);

  });
});
