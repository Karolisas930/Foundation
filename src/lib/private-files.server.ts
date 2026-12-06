/** Private user files (receipts, verifications, staff documents) in Cloudflare R2. */
import { companyKey, staffKey, verificationFolder } from "./storage-tree";

export const PRIVATE_BUCKETS = ["receipts", "verifications", "staff-documents"] as const;
export type PrivateBucket = (typeof PRIVATE_BUCKETS)[number];

const PATH_RE = /^[0-9a-f-]{36}(\/[A-Za-z0-9._-]{1,140}){1,3}$/;

/** A path belongs to a user when its first folder is their id. */
export function isOwnPath(path: string, userId: string) {
  return PATH_RE.test(path) && !path.includes("..") && path.split("/")[0] === userId;
}

/**
 * Map a stored path (always "<companyId>/...") into the company folder tree:
 * receipts        <id>/<rest>            → private/companies/<id>/receipts/<rest>
 * verifications   <id>/<kind>/<rest>     → private/companies/<id>/<verification|insurance|tax-exemptions>/...
 * staff-documents <id>/<staffId>/<rest>  → private/companies/<id>/team/<staffId>/certificates/<rest>
 */
export function r2Key(bucket: PrivateBucket, path: string) {
  const [companyId = "", ...rest] = path.split("/");
  if (bucket === "receipts") return companyKey(companyId, "receipts", rest);
  if (bucket === "verifications") {
    const [kind = "other", ...tail] = rest;
    const { folder, sub } = verificationFolder(kind);
    return companyKey(companyId, folder, [...sub, ...tail]);
  }
  const [staffId = "unknown", ...tail] = rest;
  return staffKey(companyId, staffId, "certificates", tail);
}
