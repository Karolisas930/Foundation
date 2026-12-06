import { describe, it, expect } from "vitest";
import { isOwnPath } from "./private-files.server";

const me = "11111111-1111-1111-1111-111111111111";
const other = "22222222-2222-2222-2222-222222222222";

describe("private file ownership", () => {
  it("allows files in the user's own folder", () => {
    expect(isOwnPath(`${me}/insurance/123_policy.pdf`, me)).toBe(true);
  });
  it("blocks another user's files", () => {
    expect(isOwnPath(`${other}/receipt.jpg`, me)).toBe(false);
  });
  it("blocks folder escapes", () => {
    expect(isOwnPath(`${me}/../${other}/x.pdf`, me)).toBe(false);
  });
});

import { r2Key } from "./private-files.server";
import { clockInKey, datevKey, isPublicKey } from "./storage-tree";

describe("storage folder tree", () => {
  it("files receipts under the company's receipts folder by month", () => {
    expect(r2Key("receipts", `${me}/2026-12/1-a.pdf`)).toBe(`private/companies/${me}/receipts/2026-12/1-a.pdf`);
  });
  it("files a § 48b certificate under tax-exemptions", () => {
    expect(r2Key("verifications", `${me}/freistellung/x.pdf`)).toBe(
      `private/companies/${me}/tax-exemptions/freistellungsbescheinigung/x.pdf`,
    );
  });
  it("files staff documents under the worker inside the company", () => {
    expect(r2Key("staff-documents", `${me}/${other}/doc.pdf`)).toBe(
      `private/companies/${me}/team/${other}/certificates/doc.pdf`,
    );
  });
  it("tags clock-in snaps with worker, date and time", () => {
    expect(clockInKey(me, other, new Date("2026-12-05T07:30:15Z"))).toBe(
      `private/companies/${me}/team/${other}/clock-in/2026-12-05/07-30-15_location-snap.jpg`,
    );
  });
  it("groups DATEV exports by month", () => {
    expect(datevKey(me, "2026-11", "datev-buchungsstapel.csv")).toBe(
      `private/companies/${me}/datev/2026-11/datev-buchungsstapel.csv`,
    );
  });
  it("never serves private files publicly", () => {
    expect(isPublicKey(`private/companies/${me}/receipts/2026-12/a.pdf`)).toBe(false);
    expect(isPublicKey(`public/contractors/${me}/avatars/1_a.jpg`)).toBe(true);
  });
});
