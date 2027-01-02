/**
 * The one place that decides where every file lives in Cloudflare R2.
 *
 * public/contractors/<companyId>/{avatars,banners}/...
 * public/jobs/<jobId>/attachments/...
 * private/companies/<companyId>/<company folder>/...
 * private/companies/<companyId>/team/<staffId>/<staff folder>/<YYYY-MM-DD>/...
 */
export const COMPANY_FOLDERS = [
  "verification",
  "tax-exemptions",
  "insurance",
  "quotes",
  "abnahme",
  "invoices",
  "receipts",
  "fahrtenbuch",
  "datev",
] as const;
export type CompanyFolder = (typeof COMPANY_FOLDERS)[number];

export const STAFF_FOLDERS = ["certificates", "diary", "receipts", "clock-in"] as const;
export type StaffFolder = (typeof STAFF_FOLDERS)[number];

const pad = (n: number) => String(n).padStart(2, "0");
export const monthOf = (d = new Date()) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
export const dayOf = (d = new Date()) => `${monthOf(d)}-${pad(d.getUTCDate())}`;
export const timeOf = (d = new Date()) => `${pad(d.getUTCHours())}-${pad(d.getUTCMinutes())}-${pad(d.getUTCSeconds())}`;

/** File names become letters, digits, dot, dash and underscore only. */
export function safeName(name: string, fallback = "file") {
  const s = name.replace(/[^A-Za-z0-9._-]/g, "_").replace(/^\.+/, "").slice(-100);
  return s || fallback;
}

const seg = (s: string) => {
  if (!/^[A-Za-z0-9._-]{1,140}$/.test(s) || s === "." || s === "..") throw new Error(`bad path segment: ${s}`);
  return s;
};

export const companyKey = (companyId: string, folder: CompanyFolder, parts: string[]) =>
  ["private", "companies", seg(companyId), folder, ...parts.map(seg)].join("/");

export const staffKey = (companyId: string, staffId: string, folder: StaffFolder, parts: string[]) =>
  ["private", "companies", seg(companyId), "team", seg(staffId), folder, ...parts.map(seg)].join("/");

export const contractorPublicKey = (companyId: string, kind: "avatars" | "banners", fileName: string) =>
  ["public", "contractors", seg(companyId), kind, `${Date.now()}_${safeName(fileName)}`].join("/");

export const jobAttachmentKey = (jobId: string, fileName: string) =>
  ["public", "jobs", seg(jobId), "attachments", `${Date.now()}_${safeName(fileName)}`].join("/");

/** Staff expense receipt: .../team/<staff>/receipts/<YYYY-MM-DD>/<entry>_<file> */
export const staffReceiptKey = (
  companyId: string,
  staffId: string,
  entryId: string,
  date: string,
  fileName: string,
) => staffKey(companyId, staffId, "receipts", [date, `${seg(entryId)}_${safeName(fileName, "receipt")}`]);

/** Staff clock-in proof: .../team/<staff>/clock-in/<YYYY-MM-DD>/<HH-MM-SS>_location-snap.<ext> */
export const clockInKey = (companyId: string, staffId: string, at: Date, ext = "jpg") =>
  staffKey(companyId, staffId, "clock-in", [dayOf(at), `${timeOf(at)}_location-snap.${safeName(ext, "jpg")}`]);

/** DATEV monthly bundle: .../datev/<YYYY-MM>/<file> */
export const datevKey = (companyId: string, month: string, fileName: string) =>
  companyKey(companyId, "datev", [month, safeName(fileName)]);

/** Which company folder a verification document kind belongs in. */
export function verificationFolder(kind: string): { folder: CompanyFolder; sub: string[] } {
  if (kind === "freistellung") return { folder: "tax-exemptions", sub: ["freistellungsbescheinigung"] };
  if (kind === "insurance") return { folder: "insurance", sub: ["betriebshaftpflicht"] };
  return { folder: "verification", sub: [safeName(kind, "other")] };
}

/** Keys the public media route may serve; nothing under private/ ever qualifies. */
export function isPublicKey(key: string) {
  if (key.includes("..")) return false;
  return (
    /^jobs\/[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,120}$/.test(key) ||
    /^public\/jobs\/[A-Za-z0-9-]{1,64}\/attachments\/[A-Za-z0-9._-]{1,140}$/.test(key) ||
    /^public\/contractors\/[A-Za-z0-9-]{1,64}\/(avatars|banners)\/[A-Za-z0-9._-]{1,140}$/.test(key)
  );
}

/** Private staff diary image, stable across retries. */
export const staffPhotoKey = (companyId: string, staffId: string, entryId: string, date: string, fileName: string) =>
  staffKey(companyId, staffId, "diary", [date, `${seg(entryId)}_${safeName(fileName, "photo")}`]);
