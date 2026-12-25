import { UiText, translateUi, useUiLanguage } from "@/i18n/ui";
/**
 * MemberDetail — Staff profile with tabbed sections.
 *
 * Tabs: Overview, Documents & Compliance, Hours & Activity, Permissions.
 * Time entry, receipt upload, and job photo capture live in Daily Log.
 */
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Mail,
  Phone,
  Calendar,
  Clock,
  Receipt,
  Camera,
  Pencil,
  Shield,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { updateTeamMember } from "@/lib/team-members.functions";
import {
  PERMISSION_LEVELS,
  PERMISSION_PRESETS,
  hoursThisMonth,
  type PermissionLevel,
  type StaffPermissions,
  type TeamMember,
} from "@/features/contractor/team/team-store";
import {
  initials,
  RolePill,
  StatusPill,
  roleLabel,
} from "@/features/contractor/team/components/TeamPage";
import { TradeComplianceChecklist } from "@/features/contractor/team/components/TradeComplianceChecklist";

function formatDate(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

export function MemberDetail({
  member,
  onBack,
  onEdit,
  onChanged,
}: {
  member: TeamMember;
  onBack: () => void;
  onEdit: () => void;
  onChanged: () => Promise<void>;
}) {
  useUiLanguage();
  const totalHours = member.timeLogs.reduce((s, l) => s + (Number(l.hours) || 0), 0);
  const monthHours = hoursThisMonth(member);
  const totalExpenses = member.receipts.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const isStaff = member.role !== "Owner";

  return (
    <div className="mx-auto max-w-4xl px-4 pt-6">
      <button
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> <UiText source={"Back to team"} /></button>

      {/* Profile header */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex flex-wrap items-start gap-4">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-white/10 text-xl font-bold text-white">
            {initials(member.name)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold text-white">{member.name}</h1>
              <RolePill member={member} />
              <StatusPill status={member.status} />
            </div>
            <p className="mt-1 text-sm text-white/60">{roleLabel(member)}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/60">
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" /> {member.email}
              </span>
              {member.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" /> {member.phone}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />  <UiText source={"Joined"} />{" "}
                {formatDate(member.joinedAt ?? member.invitedAt)}
              </span>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil className="mr-1.5 h-3.5 w-3.5" /> <UiText source={"Edit"} /></Button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-4 sm:grid-cols-4">
          <MiniStat icon={Clock} label={translateUi("Hours this month")} value={monthHours.toFixed(1)} />
          <MiniStat icon={Clock} label={translateUi("Total hours")} value={totalHours.toFixed(1)} />
          <MiniStat icon={Receipt} label={translateUi("Expenses")} value={`€${totalExpenses.toFixed(2)}`} />
          <MiniStat icon={Camera} label={translateUi("Photos")} value={String(member.photos.length)} />
        </div>
      </section>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="mt-5">
        <TabsList className="w-full justify-start overflow-x-auto bg-white/[0.03]">
          <TabsTrigger value="overview"><UiText source={"Overview"} /></TabsTrigger>
          <TabsTrigger value="documents"><UiText source={"Documents & Compliance"} /></TabsTrigger>
          <TabsTrigger value="activity"><UiText source={"Hours & Activity"} /></TabsTrigger>
          <TabsTrigger value="permissions"><UiText source={"Permissions"} /></TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <OverviewTab member={member} />
        </TabsContent>
        <TabsContent value="documents" className="mt-4">
          {isStaff ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm text-white/70">
              <div className="flex items-start gap-2">
                <FileText className="mt-0.5 h-4 w-4 text-orange-300" />
                <div>
                  <p className="font-semibold text-white"><UiText source={"Staff document log"} /></p>
                  <p className="mt-1 text-white/60">
                    <UiText source={"Upload master certificates, insurance proofs, or certifications for this staff member from the compliance checklist. Verification status appears here once documents are logged."} /></p>
                </div>
              </div>
              <div className="mt-4">
                <TradeComplianceChecklist />
              </div>
            </div>
          ) : (
            <TradeComplianceChecklist />
          )}
        </TabsContent>
        <TabsContent value="activity" className="mt-4">
          <ActivityTab member={member} />
        </TabsContent>
        <TabsContent value="permissions" className="mt-4">
          <PermissionsTab member={member} onChanged={onChanged} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ------------------------------ Tabs ---------------------------------- */

function MiniStat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-white/[0.03] p-3 ring-1 ring-inset ring-white/10">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-white/50">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <p className="mt-1 text-lg font-bold text-white">{value}</p>
    </div>
  );
}

function OverviewTab({ member }: { member: TeamMember }) {
  useUiLanguage();
  const level = member.permissionLevel ?? (member.role === "Owner" ? "full" : "limited");
  const levelInfo = PERMISSION_LEVELS.find((l) => l.value === level);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <InfoCard title={translateUi("Contact")}>
        <Row label={translateUi("Email")} value={member.email} />
        <Row label={translateUi("Phone")} value={member.phone ?? "—"} />
      </InfoCard>
      <InfoCard title={translateUi("Employment")}>
        <Row label={translateUi("Role")} value={roleLabel(member)} />
        <Row label={translateUi("Joined")} value={formatDate(member.joinedAt ?? member.invitedAt)} />
        <Row label={translateUi("Status")} value={member.status[0].toUpperCase() + member.status.slice(1)} />
      </InfoCard>
      <InfoCard title={translateUi("Access level")} className="md:col-span-2">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-orange-300" />
          <span className="text-sm font-semibold text-white">{levelInfo?.label ?? "Custom"}</span>
        </div>
        <p className="mt-1 text-xs text-white/60">{levelInfo?.description}</p>
      </InfoCard>
    </div>
  );
}

function InfoCard({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={"rounded-2xl border border-white/10 bg-white/[0.03] p-4 " + (className ?? "")}>
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-white/50">
        {title}
      </p>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-white/60">{label}</span>
      <span className="truncate font-medium text-white">{value}</span>
    </div>
  );
}

function ActivityTab({ member }: { member: TeamMember }) {
  useUiLanguage();
  const recent = useMemo(
    () =>
      member.timeLogs
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 15),
    [member.timeLogs],
  );

  const monthHours = hoursThisMonth(member);
  const total = member.timeLogs.reduce((s, l) => s + (Number(l.hours) || 0), 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <MiniStat icon={Clock} label={translateUi("This month")} value={`${monthHours.toFixed(1)}h`} />
        <MiniStat icon={Clock} label={translateUi("All time")} value={`${total.toFixed(1)}h`} />
        <MiniStat icon={FileText} label={translateUi("Entries")} value={String(member.timeLogs.length)} />
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold text-white"><UiText source={"Recent time entries"} /></p>
          <p className="text-xs text-white/50"><UiText source={"Log new entries in Daily Log"} /></p>
        </div>
        {recent.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-3 py-6 text-center text-xs text-white/50">
            <UiText source={"No hours logged yet."} /></p>
        ) : (
          <div className="space-y-1.5">
            {recent.map((l) => (
              <div
                key={l.id}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-sm"
              >
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/5">
                  <Clock className="h-3.5 w-3.5 text-white/70" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-white">
                    {l.date} · {l.hours}h{" "}
                    {l.jobRef && <span className="text-white/60">· {l.jobRef}</span>}
                  </p>
                  {l.note && <p className="truncate text-xs text-white/60">{l.note}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PermissionsTab({ member, onChanged }: { member: TeamMember; onChanged: () => Promise<void> }) {
  useUiLanguage();
  const saveMember = useServerFn(updateTeamMember);
  const [saving, setSaving] = useState(false);
  const [level, setLevel] = useState<PermissionLevel>(
    member.permissionLevel ?? (member.role === "Owner" ? "full" : "limited"),
  );
  const isOwnerRow = member.id === "owner";

  async function apply(next: PermissionLevel) {
    if (isOwnerRow || saving) return;
    setSaving(true);
    const permissions: StaffPermissions = PERMISSION_PRESETS[next];
    try {
      await saveMember({
        data: {
          id: member.id,
          name: member.name,
          phone: member.phone ?? "",
          extendedRole: member.title && member.title !== "Owner" ? member.title : "Other",
          permissions,
        },
      });
      await onChanged();
      setLevel(next);
      toast.success(`Access updated to ${PERMISSION_LEVELS.find((l) => l.value === next)?.label}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update permissions.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      {isOwnerRow && (
        <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-xs text-white/70">
          <Info className="mt-0.5 h-3.5 w-3.5" /> <UiText source={"The workspace owner keeps full access. Assign owner rights to another member from that member's profile."} /></div>
      )}
      {PERMISSION_LEVELS.map((opt) => {
        const active = level === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            disabled={isOwnerRow || saving}
            onClick={() => void apply(opt.value)}
            className={
              "block w-full rounded-2xl border p-4 text-left transition " +
              (active
                ? "border-orange-400/60 bg-orange-500/10"
                : "border-white/10 bg-white/[0.03] hover:bg-white/[0.05]") +
              (isOwnerRow ? " cursor-not-allowed opacity-70" : "")
            }
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-white">{opt.label}</p>
                <p className="mt-0.5 text-xs text-white/60">{opt.description}</p>
              </div>
              {active && <CheckCircle2 className="h-5 w-5 text-orange-300" />}
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300/80">
                  <UiText source={"Can"} /></p>
                <ul className="mt-1 space-y-0.5 text-xs text-white/70">
                  {opt.can.map((c) => (
                    <li key={c} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-300/80" /> {c}
                    </li>
                  ))}
                </ul>
              </div>
              {opt.cannot.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300/80">
                    <UiText source={"Cannot"} /></p>
                  <ul className="mt-1 space-y-0.5 text-xs text-white/70">
                    {opt.cannot.map((c) => (
                      <li key={c} className="flex items-start gap-1.5">
                        <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-300/80" /> {c}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
