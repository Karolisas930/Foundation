import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export type StaffActor = {
  ownerId: string;
  memberId: string;
  memberName: string;
  isOwner: boolean;
};

type MembershipRow = {
  id: string;
  owner_id: string;
  name: string | null;
  email: string;
  status: string;
  can_log_time: boolean;
  can_upload_receipts: boolean;
  can_upload_photos: boolean;
};

const MEMBER_COLUMNS =
  "id,owner_id,name,email,status,can_log_time,can_upload_receipts,can_upload_photos";

/**
 * Resolve company identity on the server. A signed-in employee always writes
 * to their own active membership; an owner can write for their own roster.
 */
export async function resolveStaffActor(
  supabase: SupabaseClient<Database>,
  userId: string,
  requestedMemberId: string | null,
  requestedMemberName: string | null,
  permission: "hours" | "receipts" | "photos" | "read" = "read",
): Promise<StaffActor> {
  const { data: memberships, error: membershipError } = await supabase
    .from("team_members")
    .select(MEMBER_COLUMNS)
    .eq("member_user_id", userId)
    .neq("team_role", "owner")
    .order("invited_at", { ascending: false })
    .limit(1);
  if (membershipError) throw new Error("Could not verify your team membership.");

  const membership = (memberships?.[0] ?? null) as MembershipRow | null;
  if (membership) {
    if (membership.status !== "active") throw new Error("Your staff account is not active.");
    if (permission === "hours" && !membership.can_log_time) {
      throw new Error("Your company has not allowed you to log hours.");
    }
    if (permission === "receipts" && !membership.can_upload_receipts) {
      throw new Error("Your company has not allowed you to upload receipts.");
    }
    if (permission === "photos" && !membership.can_upload_photos) {
      throw new Error("Your company has not allowed you to upload photos.");
    }
    return {
      ownerId: membership.owner_id,
      memberId: membership.id,
      memberName: membership.name?.trim() || membership.email,
      isOwner: false,
    };
  }

  if (!requestedMemberId || requestedMemberId === "owner" || requestedMemberId === userId) {
    return {
      ownerId: userId,
      memberId: "owner",
      memberName: requestedMemberName?.trim() || "Owner",
      isOwner: true,
    };
  }

  const { data: selected, error: selectedError } = await supabase
    .from("team_members")
    .select(MEMBER_COLUMNS)
    .eq("id", requestedMemberId)
    .eq("owner_id", userId)
    .neq("team_role", "owner")
    .maybeSingle();
  if (selectedError) throw new Error("Could not verify the selected staff member.");
  const member = selected as MembershipRow | null;
  if (!member || member.status !== "active") {
    throw new Error("The selected staff member is not active in your company.");
  }
  return {
    ownerId: userId,
    memberId: member.id,
    memberName: member.name?.trim() || member.email,
    isOwner: true,
  };
}

/** Reject reuse of an existing id across companies, workers, or invoice types. */
export async function assertActivityId(
  client: SupabaseClient<Database>,
  table: "staff_hours" | "contractor_invoices",
  id: string,
  actor: StaffActor,
) {
  if (table === "staff_hours") {
    const { data, error } = await client.from("staff_hours").select("owner_id,member_id").eq("id", id).maybeSingle();
    if (error) throw new Error("Could not verify this entry.");
    const expectedMemberId = actor.memberId === "owner" ? actor.ownerId : actor.memberId;
    if (data && (data.owner_id !== actor.ownerId || data.member_id !== expectedMemberId)) {
      throw new Error("This entry belongs to another account.");
    }
  } else {
    const { data, error } = await client.from("contractor_invoices").select("owner_id,data").eq("id", id).maybeSingle();
    if (error) throw new Error("Could not verify this entry.");
    if (data) {
      const entry = data.data as { kind?: string; memberId?: string } | null;
      if (data.owner_id !== actor.ownerId || entry?.kind !== "staff_expense" || entry.memberId !== actor.memberId) {
        throw new Error("This entry belongs to another account.");
      }
    }
  }
}
