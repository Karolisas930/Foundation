import { describe, expect, it } from "vitest";
import { photoDiaryEntries, photoDiaryJobs } from "./staff-photo-diary";

const photo = {
  id: "photo-1", memberId: "worker-1", memberName: "Alex", kind: "before" as const,
  jobRef: "Roof repairs", jobId: "job-1", note: "Arrival", dataUrl: "private-signed-link",
  createdAt: "2027-01-01T08:00:00.000Z", syncStatus: "synced" as const,
};

describe("staff photos in the site diary", () => {
  it("shows before/after photos only in their selected job with sync state", () => {
    expect(photoDiaryEntries([photo], "other-job")).toEqual([]);
    expect(photoDiaryEntries([photo], "job-1")[0]).toMatchObject({
      kind: "photo-before", staffMemberId: "worker-1", syncStatus: "synced", dataUrl: "private-signed-link",
    });
  });
  it("makes a Daily Log job reference selectable without duplicating an existing job", () => {
    expect(photoDiaryJobs([], [photo, photo])).toEqual([{ id: "job-1", title: "Roof repairs" }]);
    expect(photoDiaryJobs([{ id: "job-1", title: "Original" }], [photo])).toHaveLength(1);
  });
});