import { describe, expect, it } from "vitest";
import {
  staffPhotoFieldsSchema, validateStaffPhotoFile,
  isCustomerInvoiceData,
  isStaffExpenseEntry,
  staffHoursInputSchema,
  staffReceiptFieldsSchema,
} from "./staff-activity.shared";
import { staffReceiptKey, staffPhotoKey } from "./storage-tree";

const base = {
  id: "6b170c1c-ef2f-4a35-9792-c65f258f3175",
  memberId: "owner",
  memberName: "Site Owner",
  createdAt: "2026-12-12T08:00:00.000Z",
};

describe("staff activity rules", () => {
  it("accepts fractional staff hours up to 24 and rejects a full day overrun", () => {
    expect(
      staffHoursInputSchema.parse({
        ...base,
        workDate: "2026-12-12",
        hours: 7.75,
        job: null,
        notes: null,
      }).hours,
    ).toBe(7.75);
    expect(
      staffHoursInputSchema.safeParse({
        ...base,
        workDate: "2026-12-12",
        hours: 24.01,
        job: null,
        notes: null,
      }).success,
    ).toBe(false);
  });

  it("requires a positive expense amount", () => {
    const input = { ...base, label: "Fuel", amount: 0, date: "2026-12-12", vendor: null };
    expect(staffReceiptFieldsSchema.safeParse(input).success).toBe(false);
    expect(staffReceiptFieldsSchema.parse({ ...input, amount: 42.5 }).amount).toBe(42.5);
  });

  it("keeps staff expenses out of the customer invoice ledger", () => {
    const expense = {
      kind: "staff_expense",
      id: base.id,
      memberId: "owner",
      memberName: "Site Owner",
      label: "Materials",
      amount: 42.5,
      date: "2026-12-12",
      vendor: null,
      mediaKey: null,
      fileName: null,
      fileType: null,
      createdAt: 1785560400000,
    };
    expect(isStaffExpenseEntry(expense)).toBe(true);
    expect(isCustomerInvoiceData(expense)).toBe(false);
    expect(isCustomerInvoiceData({ id: "invoice-1", client: "Customer" })).toBe(true);
  });

  it("builds receipt files under the company, staff member, type and work date", () => {
    expect(
      staffReceiptKey(
        "5f3257a4-f28d-4c1b-a5c1-2f32ea231a67",
        base.id,
        base.id,
        "2026-12-12",
        "fuel receipt.jpg",
      ),
    ).toBe(
      `private/companies/5f3257a4-f28d-4c1b-a5c1-2f32ea231a67/team/${base.id}/receipts/2026-12-12/${base.id}_fuel_receipt.jpg`,
    );
  });
});


describe("staff photo rules", () => {
  it("requires before/after tagging and a non-empty job reference", () => {
    const input = { ...base, kind: "before", jobRef: "Roof repairs", note: "Arrival" };
    expect(staffPhotoFieldsSchema.parse(input).kind).toBe("before");
    expect(staffPhotoFieldsSchema.safeParse({ ...input, kind: "other" }).success).toBe(false);
    expect(staffPhotoFieldsSchema.safeParse({ ...input, jobRef: " " }).success).toBe(false);
  });
  it("accepts only non-empty supported photo files within 5 MB", () => {
    expect(() => validateStaffPhotoFile(new File(["photo"], "roof.png", { type: "image/png" }))).not.toThrow();
    expect(() => validateStaffPhotoFile(new File(["pdf"], "roof.pdf", { type: "application/pdf" }))).toThrow("Choose a");
    expect(() => validateStaffPhotoFile(new File([], "empty.png", { type: "image/png" }))).toThrow("non-empty");
    expect(() => validateStaffPhotoFile(new File([new Uint8Array(5 * 1024 * 1024 + 1)], "big.png", { type: "image/png" }))).toThrow("under 5 MB");
  });
  it("uses a private company/staff/date diary path that is stable across retries", () => {
    const key = staffPhotoKey("company-1", "staff-1", base.id, "2027-01-01", "roof photo.png");
    expect(key).toBe(`private/companies/company-1/team/staff-1/diary/2027-01-01/${base.id}_roof_photo.png`);
    expect(staffPhotoKey("company-1", "staff-1", base.id, "2027-01-01", "roof photo.png")).toBe(key);
  });
});
