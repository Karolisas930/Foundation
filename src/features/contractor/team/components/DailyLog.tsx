import { UiText, translateUi, useUiLanguage } from "@/i18n/ui";
/**
 * DailyLog — Site diary for owners and crew.
 *
 * Time entries, receipts & expenses, and job site photos live here,
 * scoped to the currently-viewed team member (owner by default).
 * Moved out of the staff profile to keep Team & Staff focused on
 * roster management.
 */
import { useEffect, useMemo, useState } from "react";
import {
  BookMarked,
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  CloudOff,
  ExternalLink,
  Plus,
  Receipt,
  RefreshCw,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  addReceipt,
  addTimeLog,
  loadTeam,
  readFileAsDataUrl,
  subscribeTeam,
  type TeamMember,
} from "@/features/contractor/team/team-store";
import { useTeamMembers } from "@/features/contractor/team/hooks/useTeamMembers";
import { useTeamPermissions } from "@/features/contractor/team/hooks/useTeamPermissions";
import { validateStaffPhotoFile } from "@/lib/staff-activity.shared";
import { useStaffActivitySync } from "@/features/contractor/team/hooks/useStaffActivitySync";

type StaffActivitySync = ReturnType<typeof useStaffActivitySync>;

export function DailyLog() {
  useUiLanguage();
  const { members: roster } = useTeamMembers();
  const permissions = useTeamPermissions();
  const activitySync = useStaffActivitySync();
  const [cached, setCached] = useState<TeamMember[]>(() => loadTeam());
  const [selectedId, setSelectedId] = useState<string>("owner");

  useEffect(() => subscribeTeam(() => setCached(loadTeam())), []);

  const team = useMemo(() => {
    if (permissions.isRestrictedStaff && permissions.memberId) {
      const base =
        cached.find((item) => item.id === permissions.memberId) ?? roster[0] ?? cached[0];
      if (!base) return [];
      return [
        {
          ...base,
          id: permissions.memberId,
          name: permissions.memberName ?? base.name,
          role: "Staff" as const,
          permissionLevel: "limited" as const,
        },
      ];
    }
    return roster.map((item) => {
      const local = cached.find((candidate) => candidate.id === item.id);
      return local
        ? { ...item, timeLogs: local.timeLogs, receipts: local.receipts, photos: local.photos }
        : item;
    });
  }, [cached, permissions.isRestrictedStaff, permissions.memberId, permissions.memberName, roster]);

  const activeStaff = useMemo(() => team.filter((m) => m.status !== "inactive"), [team]);

  useEffect(() => {
    if (activeStaff.length > 0 && !activeStaff.some((item) => item.id === selectedId)) {
      setSelectedId(activeStaff[0]?.id ?? "owner");
    }
  }, [activeStaff, selectedId]);

  const member = useMemo(
    () => team.find((m) => m.id === selectedId) ?? team[0],
    [team, selectedId],
  );

  if (!member) return null;

  return (
    <div className="mx-auto max-w-4xl px-4 pt-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.06] text-orange-300 ring-1 ring-inset ring-white/10">
            <BookMarked className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-white"><UiText source={"Daily Log"} /></h1>
            <p className="mt-1 text-sm text-white/60">
              <UiText source={"Site diary — log hours, capture receipts, and add before/after job photos."} /></p>
          </div>
        </div>
        <div className="relative">
          <Select value={selectedId} onValueChange={setSelectedId}>
            <SelectTrigger className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {activeStaff.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name} {m.id === "owner" ? translateUi("· You") : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-white/40" />
        </div>
      </div>

      {(activitySync.pendingCount > 0 || activitySync.lastError) && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-amber-300/25 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
          <CloudOff className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1">
            {activitySync.pendingCount > 0
              ? `${activitySync.pendingCount} ${activitySync.pendingCount === 1 ? "entry" : "entries"} saved on this device and waiting to sync.`
              : activitySync.lastError}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={activitySync.syncing}
            onClick={() => void activitySync.flush().then(activitySync.refreshRemote)}
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${activitySync.syncing ? "animate-spin" : ""}`} />
            <UiText source={"Retry now"} /></Button>
        </div>
      )}

      <Tabs defaultValue="time" className="mt-6">
        <TabsList className="w-full justify-start bg-white/[0.03]">
          <TabsTrigger value="time">
            <Clock className="mr-1.5 h-3.5 w-3.5" /> <UiText source={"Time"} /></TabsTrigger>
          <TabsTrigger value="receipts">
            <Receipt className="mr-1.5 h-3.5 w-3.5" /> <UiText source={"Receipts"} /></TabsTrigger>
          <TabsTrigger value="photos">
            <Camera className="mr-1.5 h-3.5 w-3.5" /> <UiText source={"Photos"} /></TabsTrigger>
        </TabsList>
        <TabsContent value="time" className="mt-4">
          <TimeTrackingSection member={member} activitySync={activitySync} />
        </TabsContent>
        <TabsContent value="receipts" className="mt-4">
          <ReceiptsSection member={member} activitySync={activitySync} />
        </TabsContent>
        <TabsContent value="photos" className="mt-4">
          <PhotosSection member={member} activitySync={activitySync} canUpload={!permissions.loading && permissions.permissions.canUploadPhotos} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ---------------------------- Time ---------------------------- */

function TimeTrackingSection({
  member,
  activitySync,
}: {
  member: TeamMember;
  activitySync: StaffActivitySync;
}) {
  useUiLanguage();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [hours, setHours] = useState("");
  const [jobRef, setJobRef] = useState("");
  const [note, setNote] = useState("");

  async function submit() {
    const h = parseFloat(hours);
    if (!date || !Number.isFinite(h) || h <= 0 || h > 24) {
      toast.error("Enter a valid date and hours between 0.01 and 24.");
      return;
    }
    const entry = addTimeLog(member.id, {
      date,
      hours: h,
      jobRef: jobRef || undefined,
      note: note || undefined,
    });
    let queued = false;
    try { queued = await activitySync.enqueueHours(member.id, member.name, entry); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not save offline."); return; }
    setHours("");
    setJobRef("");
    setNote("");
    if (!queued) {
      toast.info("Saved on this device. Sign in to sync it to your company.");
      return;
    }
    toast.success(
      navigator.onLine
        ? "Time logged — syncing now."
        : "Time saved offline. It will sync when you reconnect.",
    );
    if (navigator.onLine) await activitySync.flush();
  }

  async function deleteEntry(entryId: string) {
    try {
      await activitySync.removeHours(member.id, entryId);
      toast.success("Time entry deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete this entry.");
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-1">
          <Label><UiText source={"Date"} /></Label>
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1"
          />
        </div>
        <div className="sm:col-span-1">
          <Label><UiText source={"Hours"} /></Label>
          <Input
            type="number"
            min={0}
            step="0.25"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            placeholder="e.g. 4.5"
            className="mt-1"
          />
        </div>
        <div className="sm:col-span-2">
          <Label><UiText source={"Job ref (optional)"} /></Label>
          <Input
            value={jobRef}
            onChange={(e) => setJobRef(e.target.value)}
            placeholder={translateUi("Job #123 or address")}
            className="mt-1"
          />
        </div>
        <div className="sm:col-span-4">
          <Label><UiText source={"Note (optional)"} /></Label>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            className="mt-1"
          />
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <Button onClick={submit} className="bg-orange-500 hover:bg-orange-600">
          <Plus className="mr-1.5 h-4 w-4" /> <UiText source={"Add entry"} /></Button>
      </div>

      <div className="mt-4 space-y-2">
        {member.timeLogs.length === 0 && (
          <p className="text-xs text-white/50"><UiText source={"No hours logged yet."} /></p>
        )}
        {member.timeLogs
          .slice()
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((l) => (
            <div
              key={l.id}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white">
                  {l.date} · {l.hours}h{" "}
                  {l.jobRef && <span className="text-white/60">· {l.jobRef}</span>}
                </p>
                {l.note && <p className="truncate text-xs text-white/60">{l.note}</p>}
                <p
                  className={`mt-0.5 inline-flex items-center gap-1 text-[10px] ${
                    l.syncStatus === "synced" ? "text-emerald-300" : "text-amber-200"
                  }`}
                >
                  {l.syncStatus === "synced" ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <CloudOff className="h-3 w-3" />
                  )}
                  {l.syncStatus === "synced" ? translateUi("Synced") : translateUi("Waiting to sync")}
                </p>
              </div>
              <button
                onClick={() => void deleteEntry(l.id)}
                className="grid h-8 w-8 place-items-center rounded-full text-white/50 hover:bg-red-500/10 hover:text-red-400"
                aria-label={translateUi("Delete entry")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
      </div>
    </section>
  );
}

/* -------------------------- Receipts -------------------------- */

function ReceiptsSection({
  member,
  activitySync,
}: {
  member: TeamMember;
  activitySync: StaffActivitySync;
}) {
  useUiLanguage();
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [vendor, setVendor] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dataUrl, setDataUrl] = useState<string | undefined>(undefined);
  const [fileName, setFileName] = useState<string | undefined>(undefined);
  const [fileType, setFileType] = useState<string | undefined>(undefined);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const url = await readFileAsDataUrl(f);
      setDataUrl(url);
      setFileName(f.name);
      setFileType(f.type);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    }
    e.target.value = "";
  }

  async function submit() {
    const amt = parseFloat(amount);
    if (!label.trim() || !Number.isFinite(amt) || amt <= 0 || !date) {
      toast.error("Enter a label, a positive amount, and a date.");
      return;
    }
    const entry = addReceipt(member.id, {
      label: label.trim(),
      amount: amt,
      vendor: vendor || undefined,
      date,
      dataUrl,
      fileName,
      fileType,
    });
    let queued = false;
    try { queued = await activitySync.enqueueReceipt(member.id, member.name, entry); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not save offline."); return; }
    setLabel("");
    setAmount("");
    setVendor("");
    setDataUrl(undefined);
    setFileName(undefined);
    setFileType(undefined);
    if (!queued) {
      toast.info("Saved on this device. Sign in to sync it to your company.");
      return;
    }
    toast.success(
      navigator.onLine
        ? "Receipt added — syncing now."
        : "Receipt saved offline. It will sync when you reconnect.",
    );
    if (navigator.onLine) await activitySync.flush();
  }

  async function deleteEntry(entryId: string) {
    try {
      await activitySync.removeReceipt(member.id, entryId);
      toast.success("Receipt deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete this receipt.");
    }
  }

  async function openReceipt(entryId: string) {
    try {
      await activitySync.openReceipt(entryId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open this receipt.");
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <Label><UiText source={"Label"} /></Label>
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={translateUi("Materials, fuel…")}
            className="mt-1"
          />
        </div>
        <div className="sm:col-span-1">
          <Label><UiText source={"Amount (€)"} /></Label>
          <Input
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1"
          />
        </div>
        <div className="sm:col-span-1">
          <Label><UiText source={"Date"} /></Label>
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1"
          />
        </div>
        <div className="sm:col-span-2">
          <Label><UiText source={"Vendor (optional)"} /></Label>
          <Input
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
            placeholder={translateUi("OBI, Bauhaus…")}
            className="mt-1"
          />
        </div>
        <div className="sm:col-span-2">
          <Label><UiText source={"Photo (optional)"} /></Label>
          <Input type="file" accept="image/*,application/pdf" onChange={onFile} className="mt-1" />
          {dataUrl?.startsWith("data:image/") && (
            <img
              src={dataUrl}
              alt={translateUi("Receipt preview")}
              className="mt-2 h-20 w-auto rounded-lg border border-white/10 object-cover"
            />
          )}
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <Button onClick={submit} className="bg-orange-500 hover:bg-orange-600">
          <Plus className="mr-1.5 h-4 w-4" /> <UiText source={"Add receipt"} /></Button>
      </div>

      <div className="mt-4 space-y-2">
        {member.receipts.length === 0 && <p className="text-xs text-white/50"><UiText source={"No receipts yet."} /></p>}
        {member.receipts
          .slice()
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((r) => (
            <div
              key={r.id}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
            >
              {r.dataUrl?.startsWith("data:image/") ? (
                <img src={r.dataUrl} alt="" className="h-10 w-10 rounded-lg object-cover" />
              ) : (
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-white/10">
                  <Receipt className="h-4 w-4 text-white/70" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {r.label} — €{r.amount.toFixed(2)}
                </p>
                <p className="truncate text-xs text-white/60">
                  {r.date} {r.vendor ? `· ${r.vendor}` : ""}
                </p>
                <p
                  className={`mt-0.5 inline-flex items-center gap-1 text-[10px] ${
                    r.syncStatus === "synced" ? "text-emerald-300" : "text-amber-200"
                  }`}
                >
                  {r.syncStatus === "synced" ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <CloudOff className="h-3 w-3" />
                  )}
                  {r.syncStatus === "synced" ? translateUi("Synced") : translateUi("Waiting to sync")}
                </p>
              </div>
              {r.mediaKey && (
                <button
                  type="button"
                  onClick={() => void openReceipt(r.id)}
                  className="grid h-8 w-8 place-items-center rounded-full text-white/50 hover:bg-white/10 hover:text-white"
                  aria-label={translateUi("Open receipt")}
                >
                  <ExternalLink className="h-4 w-4" />
                </button>
              )}
              <button
                onClick={() => void deleteEntry(r.id)}
                className="grid h-8 w-8 place-items-center rounded-full text-white/50 hover:bg-red-500/10 hover:text-red-400"
                aria-label={translateUi("Delete receipt")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
      </div>
    </section>
  );
}

/* --------------------------- Photos --------------------------- */

function PhotosSection({ member, activitySync, canUpload }: { member: TeamMember; activitySync: StaffActivitySync; canUpload: boolean }) {
  useUiLanguage();
  const [saving, setSaving] = useState(false);
  const photos = activitySync.photos.filter((photo) => photo.memberId === member.id);
  const [kind, setKind] = useState<"before" | "after">("before");
  const [jobRef, setJobRef] = useState("");
  const [note, setNote] = useState("");

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setSaving(true);
    try {
      if (!canUpload) throw new Error("Your company has not allowed you to upload photos.");
      if (!jobRef.trim()) throw new Error("Enter a job reference before adding a photo.");
      validateStaffPhotoFile(f);
      const dataUrl = await readFileAsDataUrl(f);
      await activitySync.enqueuePhoto(member.id, member.name, {
        id: crypto.randomUUID(), kind, jobRef: jobRef.trim(), note: note.trim(), dataUrl,
        fileName: f.name, fileType: f.type, createdAt: new Date().toISOString(), syncStatus: "pending",
      });
      toast.success("Photo saved on this device · will sync when connected");
      void activitySync.flush();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    }
    setSaving(false);
    e.target.value = "";
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-1">
          <Label><UiText source="Type" /></Label>
          <Select value={kind} onValueChange={(v) => setKind(v as "before" | "after")}>
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="before"><UiText source="Before" /></SelectItem>
              <SelectItem value="after"><UiText source="After" /></SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-3">
          <Label htmlFor="photo-job"><UiText source="Job reference" /></Label>
          <Input id="photo-job" value={jobRef} onChange={(e) => setJobRef(e.target.value)} className="mt-1" />
        </div>
        <div className="sm:col-span-4">
          <Label>Note (optional)</Label>
          <Input value={note} onChange={(e) => setNote(e.target.value)} className="mt-1" />
        </div>
        <div className="sm:col-span-4">
          <Label htmlFor="job-photo"><UiText source="Upload photo · maximum 5 MB" /></Label>
          <Input
            type="file"
            id="job-photo"
            disabled={saving || !canUpload}
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            capture="environment"
            onChange={onFile}
            className="mt-1"
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {photos.length === 0 && (
          <p className="col-span-full text-xs text-white/50"><UiText source="No photos yet." /></p>
        )}
        {photos
          .slice()
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map((p) => (
            <div
              key={p.id}
              className="group relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]"
            >
              <img src={p.dataUrl} alt={`${p.kind} · ${p.jobRef ?? "Job photo"}`} width={320} height={320} loading="lazy" className="aspect-square w-full object-cover" />
              <span className="absolute right-2 bottom-2 z-10 rounded bg-black/70 px-2 py-1 text-xs text-white">{p.syncStatus === "synced" ? translateUi("Synced") : translateUi("Waiting to sync")}</span>
              <span
                className={
                  "absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider " +
                  (p.kind === "before"
                    ? "bg-sky-500/80 text-white"
                    : "bg-emerald-500/80 text-white")
                }
              >
                {p.kind}
              </span>
              <button
                onClick={() => void activitySync.removePhoto(member.id, p.id).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not delete photo"))}
                className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/60 text-white/80 transition hover:bg-red-500/80 hover:text-white"
                aria-label={translateUi("Delete photo")}
              >
                <X className="h-3.5 w-3.5" />
              </button>
              {(p.jobRef || p.note) && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2 text-[11px] text-white">
                  {p.jobRef && <p className="font-semibold">{p.jobRef}</p>}
                  {p.note && <p className="truncate text-white/80">{p.note}</p>}
                </div>
              )}
            </div>
          ))}
      </div>
    </section>
  );
}
