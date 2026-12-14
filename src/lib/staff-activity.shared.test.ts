import { describe, expect, it } from "vitest";
import {
  isCustomerInvoiceData,
  isStaffExpenseEntry,
  staffHoursInputSchema,
  staffReceiptFieldsSchema,
} from "./staff-activity.shared";
import { staffReceiptKey } from "./storage-tree";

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
