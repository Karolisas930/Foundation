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

export const staffPhotoFieldsSchema = z.object({
  id: z.string().uuid(),
  memberId: z.string().trim().min(1).max(140),
  memberName: z.string().trim().min(1).max(120),
  kind: z.enum(["before", "after"]),
  jobRef: z.string().trim().min(1).max(200),
  jobId: z.string().trim().min(1).max(200).optional(),
  note: z.string().trim().max(2000),
  createdAt: z.string().datetime(),
});
export type StaffPhotoEntry = z.infer<typeof staffPhotoFieldsSchema> & {
  activityKind: "staff_photo";
  mediaKey: string;
  fileName: string;
  fileType: string;
};
export function isStaffPhotoEntry(value: unknown): value is StaffPhotoEntry {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<StaffPhotoEntry>;
  return item.activityKind === "staff_photo" && staffPhotoFieldsSchema.safeParse(item).success &&
    typeof item.mediaKey === "string" && typeof item.fileName === "string" && typeof item.fileType === "string";
}
export function validateStaffPhotoFile(file: File) {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) throw new Error("Choose a JPEG, PNG, WebP or HEIC photo.");
  if (!file.size || file.size > 5 * 1024 * 1024) throw new Error("Photos must be non-empty and under 5 MB.");
}
