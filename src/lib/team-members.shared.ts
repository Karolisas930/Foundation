import { z } from "zod";

export const staffPermissionsSchema = z.object({
  canSeeInvoices: z.boolean(),
  canSeeBankDetails: z.boolean(),
  canSeeFinancials: z.boolean(),
  canLogTime: z.boolean(),
  canUploadReceipts: z.boolean(),
  canUploadPhotos: z.boolean(),
});

export const extendedRoleSchema = z.enum([
  "Master Craftsman",
  "Journeyman",
  "Apprentice",
  "Office",
  "Subcontractor",
  "Other",
]);

export type TeamPermissions = z.infer<typeof staffPermissionsSchema>;
export type TeamMemberStatus = "active" | "pending" | "inactive";

export type TeamMemberRecord = {
  id: string;
  ownerId: string;
  memberUserId: string | null;
  name: string;
  email: string;
  phone: string | null;
  extendedRole: z.infer<typeof extendedRoleSchema> | null;
  status: TeamMemberStatus;
  invitedAt: string;
  joinedAt: string | null;
  permissions: TeamPermissions;
};

export type TeamMemberRow = {
  id: string;
  owner_id: string;
  member_user_id: string | null;
  email: string;
  name: string | null;
  phone: string | null;
  team_role: string;
  extended_role: string | null;
  status: string;
  invited_at: string;
  joined_at: string | null;
  can_see_invoices: boolean;
  can_see_bank_details: boolean;
  can_see_financials: boolean;
  can_log_time: boolean;
  can_upload_receipts: boolean;
  can_upload_photos: boolean;
};

export function normalizeTeamStatus(status: string): TeamMemberStatus {
  if (status === "active") return "active";
  if (status === "inactive" || status === "revoked") return "inactive";
  return "pending";
}

export function teamMemberRecordFromRow(row: TeamMemberRow): TeamMemberRecord {
  const parsedRole = extendedRoleSchema.safeParse(row.extended_role);
  return {
    id: row.id,
    ownerId: row.owner_id,
    memberUserId: row.member_user_id,
    name: row.name?.trim() || row.email.split("@")[0] || row.email,
    email: row.email,
    phone: row.phone,
    extendedRole: parsedRole.success ? parsedRole.data : null,
    status: normalizeTeamStatus(row.status),
    invitedAt: row.invited_at,
    joinedAt: row.joined_at,
    permissions: {
      canSeeInvoices: row.can_see_invoices,
      canSeeBankDetails: row.can_see_bank_details,
      canSeeFinancials: row.can_see_financials,
      canLogTime: row.can_log_time,
      canUploadReceipts: row.can_upload_receipts,
      canUploadPhotos: row.can_upload_photos,
    },
  };
}

/** Only the invited email owner can claim a pending row for that company. */
export function canAcceptStaffInvitation(
  row: Pick<TeamMemberRow, "owner_id" | "member_user_id" | "email" | "status">,
  user: { id: string; email: string },
  ownerId?: string,
): boolean {
  if (ownerId && row.owner_id !== ownerId) return false;
  if (row.email.trim().toLowerCase() !== user.email.trim().toLowerCase()) return false;
  if (row.member_user_id && row.member_user_id !== user.id) return false;
  return normalizeTeamStatus(row.status) === "pending";
}
