import { UiText, translateUi, useUiLanguage } from "@/i18n/ui";
/** Team & Staff overview backed by permanent, owner-scoped staff records. */
import { useMemo, useState } from "react";
import { AlertCircle, Search, Shield, UserPlus, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EXTENDED_ROLES, type ExtendedRole, type TeamMember } from "@/features/contractor/team/team-store";
import { deleteTeamMember, setTeamMemberStatus } from "@/lib/team-members.functions";
import {
  setImpersonatedMember,
  useTeamPermissions,
} from "@/features/contractor/team/hooks/useTeamPermissions";
import { useTeamMembers } from "@/features/contractor/team/hooks/useTeamMembers";
import { MemberDetail } from "@/features/contractor/team/components/MemberDetail";
import { TeamStatsGrid } from "./team/TeamStats";
import { TeamMembersList } from "./team/TeamMembersList";
import { InviteMemberDialog } from "./team/InviteMemberDialog";
import { EditMemberDialog } from "./team/EditMemberDialog";
import { roleLabel } from "./team/TeamPills";

export { initials, roleLabel, RolePill, StatusPill } from "./team/TeamPills";

export function TeamPage() {
  useUiLanguage();
  const { members: team, loading, error, refresh } = useTeamMembers();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TeamMember["status"]>("all");
  const [roleFilter, setRoleFilter] = useState<"all" | ExtendedRole>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const perms = useTeamPermissions();
  const changeStatus = useServerFn(setTeamMemberStatus);
  const removeStaff = useServerFn(deleteTeamMember);

  const selected = useMemo(() => team.find((m) => m.id === selectedId) ?? null, [team, selectedId]);
  const editing = useMemo(() => team.find((m) => m.id === editingId) ?? null, [team, editingId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return team.filter((m) => {
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (roleFilter !== "all" && (m.title ?? (m.role === "Owner" ? "Owner" : "Journeyman")) !== roleFilter)
        return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        roleLabel(m).toLowerCase().includes(q)
      );
    });
  }, [team, query, statusFilter, roleFilter]);

  const stats = useMemo(() => {
    const now = new Date();
    const activeThisMonth = team.filter(
      (m) =>
        m.status === "active" &&
        m.timeLogs.some((entry) => {
          const date = new Date(entry.date);
          return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
        }),
    ).length;
    return {
      total: team.length,
      activeThisMonth,
      pending: team.filter((m) => m.status === "pending").length,
    };
  }, [team]);

  function editMember(member: TeamMember) {
    if (member.id === "owner") {
      toast.info("Edit your own contact details from your Profile page.");
      return;
    }
    setEditingId(member.id);
  }

  async function toggleMember(member: TeamMember) {
    if (member.status === "pending") {
      toast.info("This invitation is still waiting to be accepted.");
      return;
    }
    const next = member.status === "inactive" ? "active" : "inactive";
    setBusyId(member.id);
    try {
      await changeStatus({ data: { id: member.id, status: next } });
      await refresh();
      toast.success(next === "inactive" ? "Member deactivated" : "Member reactivated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update the staff member.");
    } finally {
      setBusyId(null);
    }
  }

  async function removeMember(member: TeamMember) {
    if (member.id === "owner" || busyId) return;
    if (!confirm(`Remove ${member.name}? For active staff, consider deactivating instead.`)) return;
    setBusyId(member.id);
    try {
      await removeStaff({ data: { id: member.id } });
      await refresh();
      toast.success("Member removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove the staff member.");
    } finally {
      setBusyId(null);
    }
  }

  if (selected) {
    return (
      <MemberDetail
        member={selected}
        onBack={() => setSelectedId(null)}
        onEdit={() => editMember(selected)}
        onChanged={refresh}
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pt-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.06] text-orange-300 ring-1 ring-inset ring-white/10">
            <UsersRound className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-white"><UiText source={"Team & Staff"} /></h1>
            <p className="mt-1 text-sm text-white/60">
              <UiText source={"Manage crew, roles, and permissions. Owners see everything; staff access is scoped by permission group."} /></p>
          </div>
        </div>
        <Button
          onClick={() => setInviteOpen(true)}
          className="shrink-0 rounded-full bg-orange-500 text-white hover:bg-orange-600"
        >
          <UserPlus className="mr-1.5 h-4 w-4" /> <UiText source={"Invite"} /></Button>
      </div>

      <TeamStatsGrid total={stats.total} activeThisMonth={stats.activeThisMonth} pending={stats.pending} />

      {error && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
          <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" />{error}</span>
          <Button size="sm" variant="outline" onClick={() => void refresh()}><UiText source={"Retry"} /></Button>
        </div>
      )}

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={translateUi("Search by name, email, or role…")} className="pl-9" />
        </div>
        <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as typeof roleFilter)}>
          <SelectTrigger className="sm:w-44"><SelectValue placeholder={translateUi("All roles")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all"><UiText source={"All roles"} /></SelectItem>
            {EXTENDED_ROLES.map((role) => <SelectItem key={role.value} value={role.value}>{role.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
          <SelectTrigger className="sm:w-36"><SelectValue placeholder={translateUi("Status")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all"><UiText source={"All statuses"} /></SelectItem>
            <SelectItem value="active"><UiText source={"Active"} /></SelectItem>
            <SelectItem value="pending"><UiText source={"Pending"} /></SelectItem>
            <SelectItem value="inactive"><UiText source={"Inactive"} /></SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading && <p className="mt-4 text-center text-sm text-white/50"><UiText source={"Loading your team…"} /></p>}
      <TeamMembersList
        members={filtered}
        onOpen={(member) => setSelectedId(member.id)}
        onEdit={editMember}
        onToggleActive={(member) => void toggleMember(member)}
        onRemove={(member) => void removeMember(member)}
      />

      {perms.impersonating && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/[0.06] px-4 py-3 text-sm text-amber-100">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-amber-300" />
            <span><UiText source={"Previewing workspace as"} /> {perms.memberName ?? "restricted staff"}.</span>
          </div>
          <Button size="sm" variant="outline" onClick={() => setImpersonatedMember(null)}><UiText source={"Return to owner view"} /></Button>
        </div>
      )}

      <InviteMemberDialog open={inviteOpen} onOpenChange={setInviteOpen} onInvited={refresh} />
      {editing && (
        <EditMemberDialog member={editing} open={!!editing} onOpenChange={(open) => !open && setEditingId(null)} onSaved={refresh} />
      )}
    </div>
  );
}
