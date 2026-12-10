import { describe, expect, it } from "vitest";
import {
  canAcceptStaffInvitation,
  normalizeTeamStatus,
  teamMemberRecordFromRow,
  type TeamMemberRow,
} from "./team-members.shared";

const row: TeamMemberRow = {
  id: "6b170c1c-ef2f-4a35-9792-c65f258f3175",
  owner_id: "5f3257a4-f28d-4c1b-a5c1-2f32ea231a67",
  member_user_id: null,
  email: "worker@example.com",
  name: "Alex Smith",
  phone: "+49 151 23456789",
  team_role: "staff",
  extended_role: "Journeyman",
  status: "invited",
  invited_at: "2026-12-09T08:00:00.000Z",
  joined_at: null,
  can_see_invoices: false,
  can_see_bank_details: false,
  can_see_financials: false,
  can_log_time: true,
  can_upload_receipts: true,
  can_upload_photos: true,
};

describe("permanent staff records", () => {
  it("maps legacy invited rows to the pending UI status", () => {
    expect(normalizeTeamStatus("invited")).toBe("pending");
    expect(teamMemberRecordFromRow(row).status).toBe("pending");
  });

  it("allows the invited email to claim the specified company's pending row", () => {
    expect(
      canAcceptStaffInvitation(
        row,
        { id: "7d68ad1f-a0e8-46b2-92c1-95232f2b5c8e", email: "Worker@Example.com" },
        row.owner_id,
      ),
    ).toBe(true);
  });

  it("rejects an invitation addressed to a different email", () => {
    expect(
      canAcceptStaffInvitation(row, {
        id: "7d68ad1f-a0e8-46b2-92c1-95232f2b5c8e",
        email: "other@example.com",
      }),
    ).toBe(false);
  });

  it("rejects a pending row belonging to another company", () => {
    expect(
      canAcceptStaffInvitation(
        row,
        { id: "7d68ad1f-a0e8-46b2-92c1-95232f2b5c8e", email: row.email },
        "44d85a62-98e0-4c4f-bf8b-1187f026f128",
      ),
    ).toBe(false);
  });

  it("rejects rows already linked to somebody else or deactivated", () => {
    const user = { id: "7d68ad1f-a0e8-46b2-92c1-95232f2b5c8e", email: row.email };
    expect(canAcceptStaffInvitation({ ...row, member_user_id: "another-user" }, user)).toBe(false);
    expect(canAcceptStaffInvitation({ ...row, status: "inactive" }, user)).toBe(false);
  });
});
