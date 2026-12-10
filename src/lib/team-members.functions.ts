import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  canAcceptStaffInvitation,
  extendedRoleSchema,
  staffPermissionsSchema,
  teamMemberRecordFromRow,
  type TeamMemberRecord,
  type TeamMemberRow,
} from "@/lib/team-members.shared";

const TEAM_MEMBER_COLUMNS =
  "id,owner_id,member_user_id,email,name,phone,team_role,extended_role,status,invited_at,joined_at,can_see_invoices,can_see_bank_details,can_see_financials,can_log_time,can_upload_receipts,can_upload_photos";

function asRows(data: unknown): TeamMemberRow[] {
  return (data ?? []) as TeamMemberRow[];
}

/** Owners can read only their own company's permanent roster. */
export const listTeamMembers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ members: TeamMemberRecord[] }> => {
    const { data, error } = await context.supabase
      .from("team_members")
      .select(TEAM_MEMBER_COLUMNS)
      .eq("owner_id", context.userId)
      .neq("team_role", "owner")
      .order("invited_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { members: asRows(data).map(teamMemberRecordFromRow) };
  });

/** Returns the signed-in employee's own membership, never another company's row. */
export const getMyTeamMembership = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ member: TeamMemberRecord | null }> => {
    const { data, error } = await context.supabase
      .from("team_members")
      .select(TEAM_MEMBER_COLUMNS)
      .eq("member_user_id", context.userId)
      .neq("team_role", "owner")
      .order("invited_at", { ascending: false })
      .limit(1);
    if (error) throw new Error(error.message);
    const row = asRows(data)[0];
    return { member: row ? teamMemberRecordFromRow(row) : null };
  });

const updateMemberInput = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().max(60),
  extendedRole: extendedRoleSchema,
  permissions: staffPermissionsSchema,
});

/** Only the company owner can edit staff details or permissions. */
export const updateTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => updateMemberInput.parse(data))
  .handler(async ({ context, data }): Promise<{ member: TeamMemberRecord }> => {
    const { data: updated, error } = await context.supabase
      .from("team_members")
      .update({
        name: data.name,
        phone: data.phone || null,
        extended_role: data.extendedRole,
        team_role: "staff",
        can_see_invoices: data.permissions.canSeeInvoices,
        can_see_bank_details: data.permissions.canSeeBankDetails,
        can_see_financials: data.permissions.canSeeFinancials,
        can_log_time: data.permissions.canLogTime,
        can_upload_receipts: data.permissions.canUploadReceipts,
        can_upload_photos: data.permissions.canUploadPhotos,
      })
      .eq("id", data.id)
      .eq("owner_id", context.userId)
      .neq("team_role", "owner")
      .select(TEAM_MEMBER_COLUMNS)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!updated) throw new Error("Staff member not found or you do not have permission to edit them.");
    return { member: teamMemberRecordFromRow(updated as TeamMemberRow) };
  });

export const setTeamMemberStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ id: z.string().uuid(), status: z.enum(["active", "inactive"]) }).parse(data),
  )
  .handler(async ({ context, data }): Promise<{ ok: true }> => {
    const { data: existing, error: readError } = await context.supabase
      .from("team_members")
      .select("id,member_user_id,team_role")
      .eq("id", data.id)
      .eq("owner_id", context.userId)
      .maybeSingle();
    if (readError) throw new Error(readError.message);
    if (!existing || existing.team_role === "owner") {
      throw new Error("Staff member not found or you do not have permission to change them.");
    }
    if (data.status === "active" && !existing.member_user_id) {
      throw new Error("This person must accept their invitation before they can be reactivated.");
    }
    const { error } = await context.supabase
      .from("team_members")
      .update({ status: data.status })
      .eq("id", data.id)
      .eq("owner_id", context.userId)
      .neq("team_role", "owner");
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }): Promise<{ ok: true }> => {
    const { error } = await context.supabase
      .from("team_members")
      .delete()
      .eq("id", data.id)
      .eq("owner_id", context.userId)
      .neq("team_role", "owner");
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/**
 * Link the authenticated employee to the invitation addressed to their own
 * verified account email. The privileged update happens only after those
 * ownership checks; employees cannot link themselves to another company.
 */
export const acceptStaffInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ ownerId: z.string().uuid().optional() }).parse(data),
  )
  .handler(async ({ context, data }): Promise<{ linked: true; count: number }> => {
    const { data: authData, error: authError } = await context.supabase.auth.getUser();
    const email = authData.user?.email?.trim().toLowerCase();
    if (authError || !authData.user || !email) {
      throw new Error("Your account email could not be verified. Please open the invitation again.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let query = supabaseAdmin
      .from("team_members")
      .select(TEAM_MEMBER_COLUMNS)
      .ilike("email", email)
      .in("status", ["pending", "invited"]);
    if (data.ownerId) query = query.eq("owner_id", data.ownerId);
    const { data: candidates, error: readError } = await query;
    if (readError) throw new Error(readError.message);

    const claimable = asRows(candidates).filter((row) =>
      canAcceptStaffInvitation(row, { id: context.userId, email }, data.ownerId),
    );
    if (claimable.length === 0) {
      let activeQuery = supabaseAdmin
        .from("team_members")
        .select("id")
        .eq("member_user_id", context.userId)
        .eq("status", "active")
        .ilike("email", email);
      if (data.ownerId) activeQuery = activeQuery.eq("owner_id", data.ownerId);
      const { data: active } = await activeQuery.limit(1);
      if (active && active.length > 0) return { linked: true, count: 0 };
      throw new Error("No pending staff invitation matches this account and company.");
    }

    const ids = claimable.map((row) => row.id);
    const { data: updated, error: updateError } = await supabaseAdmin
      .from("team_members")
      .update({
        member_user_id: context.userId,
        status: "active",
        joined_at: new Date().toISOString(),
      })
      .in("id", ids)
      .is("member_user_id", null)
      .select("id");
    if (updateError) throw new Error(updateError.message);
    if (!updated || updated.length === 0) {
      throw new Error("This invitation was already accepted. Please sign in again.");
    }
    return { linked: true, count: updated.length };
  });
