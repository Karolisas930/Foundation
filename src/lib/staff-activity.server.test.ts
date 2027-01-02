import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { assertActivityId, resolveStaffActor } from "./staff-activity.server";

function clientFor(data: unknown, selected: unknown = null) {
  let reads = 0;
  const chain = {
    select() { return this; }, eq() { return this; }, neq() { return this; },
    order() { return this; },
    limit: async () => ({ data, error: null }),
    maybeSingle: async () => ({ data: selected, error: null }),
  };
  return { from: () => { reads += 1; return chain; } } as unknown as SupabaseClient<Database>;
}
const row = {
  id: "staff-1", owner_id: "company-1", name: "Alex", email: "alex@example.com",
  status: "active", can_log_time: true, can_upload_receipts: true,
};

describe("staff activity authorization", () => {
  it("derives the employee's company and identity even when another member is supplied", async () => {
    const actor = await resolveStaffActor(clientFor([row]), "employee-1", "other-member", "Fake name", "hours");
    expect(actor).toEqual({ ownerId: "company-1", memberId: "staff-1", memberName: "Alex", isOwner: false });
  });
  it("rejects inactive staff", async () => {
    await expect(resolveStaffActor(clientFor([{ ...row, status: "inactive" }]), "employee-1", null, null)).rejects.toThrow("not active");
  });
  it("rejects staff without permission to log hours", async () => {
    await expect(resolveStaffActor(clientFor([{ ...row, can_log_time: false }]), "employee-1", null, null, "hours")).rejects.toThrow("not allowed");
  });
  it("rejects staff without receipt permission", async () => {
    await expect(resolveStaffActor(clientFor([{ ...row, can_upload_receipts: false }]), "employee-1", null, null, "receipts")).rejects.toThrow("not allowed");
  });
  it("rejects staff without photo upload permission", async () => {
    await expect(resolveStaffActor(clientFor([{ ...row, can_upload_photos: false }]), "employee-1", null, null, "photos")).rejects.toThrow("not allowed");
    expect(await resolveStaffActor(clientFor([{ ...row, can_upload_photos: true }]), "employee-1", "other", "Fake", "photos"))
      .toMatchObject({ ownerId: "company-1", memberId: "staff-1", memberName: "Alex" });
  });
  it("rejects an owner's selection that is not in their company", async () => {
    await expect(resolveStaffActor(clientFor([], null), "company-1", "foreign-staff", null)).rejects.toThrow("not active in your company");
  });
  it("rejects collision with a different company's hours entry", async () => {
    await expect(assertActivityId(clientFor([], { owner_id: "company-2", member_id: "staff-2" }), "staff_hours", "entry-1", {
      ownerId: "company-1", memberId: "staff-1", memberName: "Alex", isOwner: false,
    })).rejects.toThrow("another account");
  });
});
