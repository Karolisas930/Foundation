import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Database, Json } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  isStaffExpenseEntry,
  staffHoursInputSchema,
  staffReceiptFieldsSchema,
  type StaffExpenseEntry,
  type StaffHoursEntry,
} from "./staff-activity.shared";

const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
const RECEIPT_TYPES = /^(image\/[a-z0-9.+-]+|application\/pdf)$/;

export const saveStaffHoursEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => staffHoursInputSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { resolveStaffActor } = await import("./staff-activity.server");
    const actor = await resolveStaffActor(
      context.supabase,
      context.userId,
      data.memberId,
      data.memberName,
      "hours",
    );
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { assertActivityId } = await import("./staff-activity.server");
    await assertActivityId(supabaseAdmin, "staff_hours", data.id, actor);
    const { error } = await supabaseAdmin.from("staff_hours").upsert(
      {
        id: data.id,
        owner_id: actor.ownerId,
        member_id: actor.memberId === "owner" ? actor.ownerId : actor.memberId,
        member_name: actor.memberName,
        work_date: data.workDate,
        hours: Math.round(data.hours * 100) / 100,
        job: data.job,
        notes: data.notes,
        status: "pending",
        created_at: data.createdAt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (error) {
      console.error("Staff hours sync failed:", error);
      throw new Error("Could not sync these hours. They remain on this device for another try.");
    }
    await assertActivityId(supabaseAdmin, "staff_hours", data.id, actor);
    return { id: data.id, memberId: actor.memberId, memberName: actor.memberName };
  });

export const saveStaffReceiptEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => {
    if (!(raw instanceof FormData)) throw new Error("Expected receipt form data.");
    const parsed = staffReceiptFieldsSchema.parse({
      id: raw.get("id"),
      memberId: raw.get("memberId"),
      memberName: raw.get("memberName"),
      label: raw.get("label"),
      amount: Number(raw.get("amount")),
      date: raw.get("date"),
      vendor: raw.get("vendor") || null,
      createdAt: raw.get("createdAt"),
    });
    const file = raw.get("file");
    if (file !== null && !(file instanceof File)) throw new Error("Invalid receipt file.");
    return { ...parsed, file: file as File | null, fileName: String(raw.get("fileName") || "") };
  })
  .handler(async ({ data, context }) => {
    const { resolveStaffActor } = await import("./staff-activity.server");
    const actor = await resolveStaffActor(
      context.supabase,
      context.userId,
      data.memberId,
      data.memberName,
      "receipts",
    );

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { assertActivityId } = await import("./staff-activity.server");
    await assertActivityId(supabaseAdmin, "contractor_invoices", data.id, actor);
    let mediaKey: string | null = null;
    let fileType: string | null = null;
    if (data.file) {
      const type = data.file.type.split(";")[0] || "application/octet-stream";
      if (!RECEIPT_TYPES.test(type)) throw new Error("Only receipt images or PDF files are allowed.");
      if (data.file.size > MAX_RECEIPT_BYTES) throw new Error("Receipt files must be under 5 MB.");
      const { staffReceiptKey } = await import("./storage-tree");
      const { getR2 } = await import("./r2.server");
      mediaKey = staffReceiptKey(
        actor.ownerId,
        actor.memberId,
        data.id,
        data.date,
        data.fileName || data.file.name,
      );
      fileType = type;
      try {
        await getR2().put(mediaKey, await data.file.arrayBuffer(), type);
      } catch (error) {
        console.error("Staff receipt R2 upload failed:", error);
        throw new Error("Could not upload the receipt. It remains on this device for another try.");
      }
    }

    const entry: StaffExpenseEntry = {
      kind: "staff_expense",
      id: data.id,
      memberId: actor.memberId,
      memberName: actor.memberName,
      label: data.label,
      amount: Math.round(data.amount * 100) / 100,
      date: data.date,
      vendor: data.vendor,
      mediaKey,
      fileName: data.file ? data.fileName || data.file.name : null,
      fileType,
      createdAt: new Date(data.createdAt).getTime(),
    };
    const { error } = await supabaseAdmin.from("contractor_invoices").upsert(
      {
        id: entry.id,
        owner_id: actor.ownerId,
        data: entry as unknown as Json,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (error) {
      console.error("Staff expense sync failed:", error);
      throw new Error("Could not save this expense. It remains on this device for another try.");
    }
    await assertActivityId(supabaseAdmin, "contractor_invoices", data.id, actor);
    return { id: entry.id, memberId: entry.memberId, memberName: entry.memberName, mediaKey };
  });

export const listStaffActivityEntries = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ hours: StaffHoursEntry[]; receipts: StaffExpenseEntry[] }> => {
    const { resolveStaffActor } = await import("./staff-activity.server");
    const actor = await resolveStaffActor(context.supabase, context.userId, null, null);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let hoursQuery = supabaseAdmin
      .from("staff_hours")
      .select("id,member_id,member_name,work_date,hours,job,notes,status,created_at")
      .eq("owner_id", actor.ownerId)
      .order("work_date", { ascending: false })
      .limit(1000);
    if (!actor.isOwner) hoursQuery = hoursQuery.eq("member_id", actor.memberId);
    const { data: hourRows, error: hoursError } = await hoursQuery;
    if (hoursError) throw new Error("Could not load synced staff hours.");

    let receiptQuery = supabaseAdmin
      .from("contractor_invoices")
      .select("id,data")
      .eq("owner_id", actor.ownerId)
      .eq("data->>kind", "staff_expense")
      .order("updated_at", { ascending: false })
      .limit(1000);
    if (!actor.isOwner) receiptQuery = receiptQuery.eq("data->>memberId", actor.memberId);
    const { data: receiptRows, error: receiptsError } = await receiptQuery;
    if (receiptsError) throw new Error("Could not load synced staff receipts.");

    const hours: StaffHoursEntry[] = ((hourRows ?? []) as Database["public"]["Tables"]["staff_hours"]["Row"][]).map((row) => ({
      id: row.id,
      memberId: !row.member_id || row.member_id === actor.ownerId ? "owner" : row.member_id,
      memberName: row.member_name ?? "Team member",
      workDate: row.work_date,
      hours: Number(row.hours),
      job: row.job,
      notes: row.notes,
      status: (row.status === "approved" || row.status === "rejected" ? row.status : "pending"),
      createdAt: row.created_at,
    }));
    const receipts = ((receiptRows ?? []) as { data: unknown }[])
      .map((row) => row.data)
      .filter(isStaffExpenseEntry)
      .filter((entry) => actor.isOwner || entry.memberId === actor.memberId);
    return { hours, receipts };
  });

export const getStaffReceiptDownload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { resolveStaffActor } = await import("./staff-activity.server");
    const actor = await resolveStaffActor(context.supabase, context.userId, null, null);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("contractor_invoices")
      .select("data")
      .eq("id", data.id)
      .eq("owner_id", actor.ownerId)
      .eq("data->>kind", "staff_expense")
      .maybeSingle();
    if (error || !isStaffExpenseEntry(row?.data)) throw new Error("Receipt not found.");
    if (!actor.isOwner && row.data.memberId !== actor.memberId) throw new Error("Receipt not found.");
    if (!row.data.mediaKey) throw new Error("This expense has no receipt file.");
    const { getR2 } = await import("./r2.server");
    return { url: await getR2().signedUrl(row.data.mediaKey, 300) };
  });

export const deleteStaffHoursEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { resolveStaffActor } = await import("./staff-activity.server");
    const actor = await resolveStaffActor(context.supabase, context.userId, null, null, "hours");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let query = supabaseAdmin.from("staff_hours").delete().eq("id", data.id).eq("owner_id", actor.ownerId);
    if (!actor.isOwner) query = query.eq("member_id", actor.memberId);
    const { error } = await query;
    if (error) throw new Error("Could not delete this entry. Please try again.");
    return { ok: true };
  });

export const deleteStaffReceiptEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { resolveStaffActor } = await import("./staff-activity.server");
    const actor = await resolveStaffActor(context.supabase, context.userId, null, null, "receipts");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error: readError } = await supabaseAdmin
      .from("contractor_invoices")
      .select("data")
      .eq("id", data.id)
      .eq("owner_id", actor.ownerId)
      .eq("data->>kind", "staff_expense")
      .maybeSingle();
    if (readError) throw new Error("Could not delete this receipt. Please try again.");
    if (row && isStaffExpenseEntry(row.data)) {
      if (!actor.isOwner && row.data.memberId !== actor.memberId) throw new Error("Receipt not found.");
      const { error } = await supabaseAdmin
        .from("contractor_invoices")
        .delete()
        .eq("id", data.id)
        .eq("owner_id", actor.ownerId);
      if (error) throw new Error("Could not delete this receipt. Please try again.");
      if (row.data.mediaKey) {
        const { getR2 } = await import("./r2.server");
        await getR2().remove(row.data.mediaKey);
      }
    }
    return { ok: true };
  });
