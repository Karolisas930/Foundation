import { z } from "zod";

export const staffHoursInputSchema = z.object({
  id: z.string().uuid(),
  memberId: z.string().trim().min(1).max(140),
  memberName: z.string().trim().min(1).max(120),
  workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hours: z.number().finite().positive().max(24),
  job: z.string().trim().max(200).nullable(),
  notes: z.string().trim().max(2000).nullable(),
  createdAt: z.string().datetime(),
});

export const staffReceiptFieldsSchema = z.object({
  id: z.string().uuid(),
  memberId: z.string().trim().min(1).max(140),
  memberName: z.string().trim().min(1).max(120),
  label: z.string().trim().min(1).max(160),
  amount: z.number().finite().positive().max(1_000_000),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  vendor: z.string().trim().max(160).nullable(),
  createdAt: z.string().datetime(),
});

export type StaffHoursEntry = {
  id: string;
  memberId: string;
  memberName: string;
  workDate: string;
  hours: number;
  job: string | null;
  notes: string | null;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
};

export type StaffExpenseEntry = {
  kind: "staff_expense";
  id: string;
  memberId: string;
  memberName: string;
  label: string;
  amount: number;
  date: string;
  vendor: string | null;
  mediaKey: string | null;
  fileName: string | null;
  fileType: string | null;
  createdAt: number;
};

export function isStaffExpenseEntry(value: unknown): value is StaffExpenseEntry {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<StaffExpenseEntry>;
  return (
    item.kind === "staff_expense" &&
    typeof item.id === "string" &&
    typeof item.memberId === "string" &&
    typeof item.label === "string" &&
    typeof item.amount === "number" &&
    Number.isFinite(item.amount) &&
    typeof item.date === "string"
  );
}

/** Keep staff expenses in their own ledger instead of rendering them as customer invoices. */
export function isCustomerInvoiceData(value: unknown): boolean {
  return !!value && typeof value === "object" && !("kind" in value && value.kind === "staff_expense");
}
