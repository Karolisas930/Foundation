/** Save a permanent staff record, then send its real sign-in invitation email. */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  extendedRoleSchema,
  staffPermissionsSchema,
  teamMemberRecordFromRow,
  type TeamMemberRecord,
  type TeamMemberRow,
} from "@/lib/team-members.shared";

const TEAM_MEMBER_COLUMNS =
  "id,owner_id,member_user_id,email,name,phone,team_role,extended_role,status,invited_at,joined_at,can_see_invoices,can_see_bank_details,can_see_financials,can_log_time,can_upload_receipts,can_upload_photos";

function safeOrigin(value: string): string {
  const url = new URL(value);
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new Error("Invitation links require a secure site URL.");
  }
  return url.origin;
}

export const sendStaffInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        email: z.string().email().max(255),
        name: z.string().trim().max(120),
        phone: z.string().trim().max(60),
        extendedRole: extendedRoleSchema,
        permissions: staffPermissionsSchema,
        origin: z.string().url(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<{
    sent: boolean;
    existing: boolean;
    member: TeamMemberRecord;
    error?: string;
  }> => {
    const email = data.email.trim().toLowerCase();
    const name = data.name.trim() || email.split("@")[0] || email;
    const permissionColumns = {
      can_see_invoices: data.permissions.canSeeInvoices,
      can_see_bank_details: data.permissions.canSeeBankDetails,
      can_see_financials: data.permissions.canSeeFinancials,
      can_log_time: data.permissions.canLogTime,
      can_upload_receipts: data.permissions.canUploadReceipts,
      can_upload_photos: data.permissions.canUploadPhotos,
    };

    // RLS requires owner_id = auth.uid(). Never trust an owner id sent by the browser.
    const { data: existingRow, error: readError } = await context.supabase
      .from("team_members")
      .select("id")
      .eq("owner_id", context.userId)
      .eq("email", email)
      .maybeSingle();
    if (readError) throw new Error(readError.message);

    const values = {
      name,
      phone: data.phone || null,
      team_role: "staff",
      extended_role: data.extendedRole,
      invited_at: new Date().toISOString(),
      ...permissionColumns,
    };
    const saveQuery = existingRow
      ? context.supabase
          .from("team_members")
          .update(values)
          .eq("id", existingRow.id)
          .eq("owner_id", context.userId)
      : context.supabase.from("team_members").insert({
          ...values,
          owner_id: context.userId,
          email,
          status: "pending",
        });
    const { data: saved, error: saveError } = await saveQuery
      .select(TEAM_MEMBER_COLUMNS)
      .single();
    if (saveError || !saved) throw new Error(saveError?.message || "Could not save the staff invitation.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const redirectTo = `${safeOrigin(data.origin)}/auth/callback?type=staff_invite&owner=${encodeURIComponent(context.userId)}`;
    const { error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
      redirectTo,
      data: { full_name: name, invited_by: context.userId, account_type: "staff" },
    });
    const member = teamMemberRecordFromRow(saved as TeamMemberRow);
    if (!error) return { sent: true, existing: false, member };

    if (/already|registered|exists/i.test(error.message)) {
      // Existing account: send a sign-in link instead of creating another user.
      const { error: otpError } = await supabaseAdmin.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: redirectTo, shouldCreateUser: false },
      });
      if (!otpError) return { sent: true, existing: true, member };
      console.error("[staff-invite] existing-account email failed", otpError.message);
    } else {
      console.error("[staff-invite] invite failed", error.message);
    }
    return {
      sent: false,
      existing: false,
      member,
      error: "The staff record was saved, but the invitation email could not be sent.",
    };
  });
