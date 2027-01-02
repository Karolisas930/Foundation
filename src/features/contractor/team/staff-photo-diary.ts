import type { JobPhoto } from "./team-store";
import type { SiteDiaryEntry, SiteDiaryJob } from "./site-diary-store";

type Photo = JobPhoto & { memberId: string; memberName: string };

/** Private photos are displayed from the account-scoped queue/server, never copied into browser storage. */
export function photoDiaryEntries(photos: Photo[], jobId?: string): SiteDiaryEntry[] {
  return photos.filter((photo) => !jobId || (photo.jobId ?? photo.jobRef) === jobId).map((photo) => ({
    id: photo.id, jobId: photo.jobId ?? photo.jobRef ?? "", jobTitle: photo.jobRef ?? "Job",
    kind: photo.kind === "before" ? "photo-before" : "photo-after",
    dataUrl: photo.dataUrl, note: photo.note ?? "", filename: photo.fileName ?? "Job photo",
    staffMemberId: photo.memberId, syncStatus: photo.syncStatus ?? "pending",
    createdAt: new Date(photo.createdAt).getTime(),
  }));
}

export function photoDiaryJobs(jobs: SiteDiaryJob[], photos: Photo[]): SiteDiaryJob[] {
  const result = [...jobs];
  const ids = new Set(result.map((job) => job.id));
  for (const photo of photos) {
    const id = photo.jobId ?? photo.jobRef;
    if (id && !ids.has(id)) {
      ids.add(id);
      result.push({ id, title: photo.jobRef ?? id });
    }
  }
  return result;
}