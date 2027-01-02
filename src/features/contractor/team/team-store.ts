/**
 * Team & Staff store.
 *
 * The team roster now persists to the Supabase `team_members` table
 * (owner-scoped by RLS) via `inviteMemberRemote` / `seedRestrictedStaff`.
 * Staff hours and receipts are cached on-device for offline use and sync
 * through staff-activity.functions.ts. Before/after photos remain local
 * until their dedicated sync step.
 */

import type { TeamMemberRecord } from "@/lib/team-members.shared";

export type TeamRole = "Owner" | "Staff";

/** Extended job title / craft role used for display and filtering. */
export type ExtendedRole =
  | "Owner"
  | "Master Craftsman"
  | "Journeyman"
  | "Apprentice"
  | "Office"
  | "Subcontractor"
  | "Other";

export const EXTENDED_ROLES: { value: ExtendedRole; label: string; hint: string }[] = [
  { value: "Owner", label: "Owner", hint: "Business owner — full access to everything." },
  {
    value: "Master Craftsman",
    label: "Master Tradesperson",
    hint: "Experienced lead tradesperson who oversees jobs and signs off work.",
  },
  {
    value: "Journeyman",
    label: "Skilled Tradesperson (Journeyman)",
    hint: "Qualified crew member working independently on site.",
  },
  {
    value: "Apprentice",
    label: "Apprentice",
    hint: "Trainee learning the trade — logs hours and assists on site.",
  },
  {
    value: "Office",
    label: "Office Staff",
    hint: "Handles admin, scheduling, quotes and paperwork.",
  },
  {
    value: "Subcontractor",
    label: "Subcontractor",
    hint: "External contractor with access scoped to assigned jobs.",
  },
  { value: "Other", label: "Other", hint: "Any role that doesn't fit the categories above." },
];

export type PermissionLevel = "full" | "financial" | "limited" | "view";

export const PERMISSION_LEVELS: {
  value: PermissionLevel;
  label: string;
  description: string;
  can: string[];
  cannot: string[];
}[] = [
  {
    value: "full",
    label: "Full Access",
    description:
      "Complete access to the entire app. Recommended for trusted team members and managers.",
    can: [
      "View and manage all areas of the app",
      "Manage staff, jobs, finances and documents",
      "Log hours, upload receipts and job photos",
    ],
    cannot: [],
  },
  {
    value: "financial",
    label: "Financial Access",
    description:
      "Can manage invoices, receipts, bank details, and KM tracker. Cannot manage staff or jobs.",
    can: [
      "Manage invoices and receipts",
      "View bank details and use the KM tracker",
      "Log hours, upload receipts and job photos",
    ],
    cannot: ["Manage staff or jobs"],
  },
  {
    value: "limited",
    label: "Limited Access",
    description:
      "Can log working hours and upload photos/receipts on site. Cannot see financial data.",
    can: ["Log working hours", "Upload job site photos", "Upload receipts and expenses"],
    cannot: ["View financial data, invoices or bank details"],
  },
  {
    value: "view",
    label: "View Only",
    description: "Read-only access. Cannot make any changes.",
    can: ["View the team roster and job list"],
    cannot: ["Make any changes", "View invoices, bank details or financial data"],
  },
];

export type StaffPermissions = {
  canSeeInvoices: boolean;
  canSeeBankDetails: boolean;
  canSeeFinancials: boolean;
  canLogTime: boolean;
  canUploadReceipts: boolean;
  canUploadPhotos: boolean;
};

export const OWNER_PERMISSIONS: StaffPermissions = {
  canSeeInvoices: true,
  canSeeBankDetails: true,
  canSeeFinancials: true,
  canLogTime: true,
  canUploadReceipts: true,
  canUploadPhotos: true,
};

export const STAFF_DEFAULT_PERMISSIONS: StaffPermissions = {
  canSeeInvoices: false,
  canSeeBankDetails: false,
  canSeeFinancials: false,
  canLogTime: true,
  canUploadReceipts: true,
  canUploadPhotos: true,
};

export const PERMISSION_PRESETS: Record<PermissionLevel, StaffPermissions> = {
  full: OWNER_PERMISSIONS,
  financial: {
    canSeeInvoices: true,
    canSeeBankDetails: true,
    canSeeFinancials: true,
    canLogTime: true,
    canUploadReceipts: true,
    canUploadPhotos: true,
  },
  limited: STAFF_DEFAULT_PERMISSIONS,
  view: {
    canSeeInvoices: false,
    canSeeBankDetails: false,
    canSeeFinancials: false,
    canLogTime: false,
    canUploadReceipts: false,
    canUploadPhotos: false,
  },
};

export function detectPermissionLevel(p: StaffPermissions): PermissionLevel | "custom" {
  for (const key of Object.keys(PERMISSION_PRESETS) as PermissionLevel[]) {
    const preset = PERMISSION_PRESETS[key];
    const same = (Object.keys(preset) as (keyof StaffPermissions)[]).every(
      (k) => preset[k] === p[k],
    );
    if (same) return key;
  }
  return "custom";
}

export type SyncStatus = "pending" | "synced";

export type TimeLog = {
  id: string;
  date: string; // yyyy-mm-dd
  hours: number;
  jobRef?: string;
  note?: string;
  createdAt: string;
  syncStatus?: SyncStatus;
};

export type ReceiptEntry = {
  id: string;
  label: string;
  amount: number;
  date: string;
  vendor?: string;
  dataUrl?: string;
  mediaKey?: string;
  fileName?: string;
  fileType?: string;
  createdAt: string;
  syncStatus?: SyncStatus;
};

export type JobPhoto = {
  id: string;
  jobId?: string;
  jobRef?: string;
  kind: "before" | "after";
  mediaKey?: string;
  fileName?: string;
  fileType?: string;
  syncStatus?: SyncStatus;
  dataUrl: string;
  note?: string;
  createdAt: string;
};

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  title?: ExtendedRole;
  permissionLevel?: PermissionLevel;
  phone?: string;
  joinedAt?: string;
  status: "active" | "pending" | "inactive";
  invitedAt: string;
  permissions: StaffPermissions;
  timeLogs: TimeLog[];
  receipts: ReceiptEntry[];
  photos: JobPhoto[];
};

/**
 * Roster cache is scoped per signed-in account so team members added under
 * one login never show up under another on the same device.
 */
let scope: { id: string; name: string; email: string } = {
  id: "anon",
  name: "You (Owner)",
  email: "",
};
const keyFor = () => `hw:team:v2:${scope.id}`;

export function setTeamScope(next: { id: string; name?: string; email?: string } | null) {
  if (typeof window !== "undefined") localStorage.removeItem("hw:team:v1");
  const id = next?.id ?? "anon";
  const changed = id !== scope.id;
  scope = { id, name: next?.name?.trim() || "You (Owner)", email: next?.email ?? "" };
  if (changed && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("hw:team:update"));
  }
}

function uid() {
  return globalThis.crypto?.randomUUID?.() ??
    Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function seed(): TeamMember[] {
  return [
    {
      id: "owner",
      name: scope.name,
      email: scope.email,
      role: "Owner",
      title: "Owner",
      permissionLevel: "full",
      status: "active",
      joinedAt: new Date().toISOString(),
      invitedAt: new Date().toISOString(),
      permissions: OWNER_PERMISSIONS,
      timeLogs: [],
      receipts: [],
      photos: [],
    },
  ];
}

export function loadTeam(): TeamMember[] {
  if (typeof window === "undefined") return seed();
  try {
    const raw = localStorage.getItem(keyFor());
    if (!raw) {
      const s = seed();
      localStorage.setItem(keyFor(), JSON.stringify(s));
      return s;
    }
    const parsed = JSON.parse(raw) as TeamMember[];
    if (!Array.isArray(parsed) || parsed.length === 0) return seed();
    return parsed;
  } catch {
    return seed();
  }
}

export function saveTeam(list: TeamMember[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(keyFor(), JSON.stringify(list));
    window.dispatchEvent(new CustomEvent("hw:team:update"));
  } catch {
    /* ignore */
  }
}

/** Permanent roster fields come from Supabase; only activity is merged from the scoped device cache. */
export function teamMemberFromRecord(record: TeamMemberRecord): TeamMember {
  const cached = loadTeam().find(
    (member) =>
      member.id === record.id || member.email.toLowerCase() === record.email.toLowerCase(),
  );
  const level = detectPermissionLevel(record.permissions);
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    role: "Staff",
    ...(record.extendedRole ? { title: record.extendedRole } : {}),
    ...(level === "custom" ? {} : { permissionLevel: level }),
    ...(record.phone ? { phone: record.phone } : {}),
    ...(record.joinedAt ? { joinedAt: record.joinedAt } : {}),
    status: record.status,
    invitedAt: record.invitedAt,
    permissions: record.permissions,
    timeLogs: cached?.timeLogs ?? [],
    receipts: cached?.receipts ?? [],
    photos: cached?.photos ?? [],
  };
}

export function ownerTeamMember(name: string, email: string): TeamMember {
  const cached = loadTeam().find((member) => member.id === "owner");
  return {
    id: "owner",
    name: name.trim() || "You (Owner)",
    email,
    role: "Owner",
    title: "Owner",
    permissionLevel: "full",
    status: "active",
    joinedAt: cached?.joinedAt ?? new Date().toISOString(),
    invitedAt: cached?.invitedAt ?? new Date().toISOString(),
    permissions: OWNER_PERMISSIONS,
    timeLogs: cached?.timeLogs ?? [],
    receipts: cached?.receipts ?? [],
    photos: cached?.photos ?? [],
  };
}

export function subscribeTeam(cb: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const handler = () => cb();
  window.addEventListener("hw:team:update", handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener("hw:team:update", handler);
    window.removeEventListener("storage", handler);
  };
}

export function inviteMember(input: {
  name: string;
  email: string;
  role: TeamRole;
  title?: ExtendedRole;
  permissionLevel?: PermissionLevel;
  phone?: string;
  permissions?: StaffPermissions;
}): TeamMember {
  const list = loadTeam();
  const now = new Date().toISOString();
  const member: TeamMember = {
    id: uid(),
    name: input.name.trim() || input.email.split("@")[0],
    email: input.email.trim(),
    role: input.role,
    title: input.title,
    permissionLevel: input.permissionLevel,
    phone: input.phone?.trim() || undefined,
    status: "pending",
    invitedAt: now,
    joinedAt: now,
    permissions:
      input.permissions ??
      (input.permissionLevel
        ? PERMISSION_PRESETS[input.permissionLevel]
        : STAFF_DEFAULT_PERMISSIONS),
    timeLogs: [],
    receipts: [],
    photos: [],
  };
  saveTeam([...list, member]);
  return member;
}

export function updateMember(id: string, patch: Partial<TeamMember>) {
  const list = loadTeam().map((m) => (m.id === id ? { ...m, ...patch } : m));
  saveTeam(list);
}

export function removeMember(id: string) {
  if (id === "owner") return;
  saveTeam(loadTeam().filter((m) => m.id !== id));
}

export function getMember(id: string): TeamMember | undefined {
  return loadTeam().find((m) => m.id === id);
}

/** Activity-only placeholders never grant access or define the live roster. */
function activityTeam(memberId: string): TeamMember[] {
  const list = loadTeam();
  if (list.some((member) => member.id === memberId)) return list;
  const owner = seed()[0];
  if (!owner) return list;
  return [...list, {
    ...owner,
    id: memberId,
    name: "Team member",
    role: "Staff",
    permissions: PERMISSION_PRESETS.view,
    timeLogs: [], receipts: [], photos: [],
  }];
}

export function addTimeLog(id: string, log: Omit<TimeLog, "id" | "createdAt">): TimeLog {
  const entry: TimeLog = {
    ...log,
    id: uid(),
    createdAt: new Date().toISOString(),
    syncStatus: log.syncStatus ?? "pending",
  };
  const list = activityTeam(id).map((m) =>
    m.id === id ? { ...m, timeLogs: [...m.timeLogs, entry] } : m,
  );
  saveTeam(list);
  return entry;
}

export function markTimeLogSynced(memberId: string, entryId: string) {
  saveTeam(
    loadTeam().map((member) =>
      member.id === memberId
        ? {
            ...member,
            timeLogs: member.timeLogs.map((entry) =>
              entry.id === entryId ? { ...entry, syncStatus: entry.syncStatus ?? "synced" as const } : entry,
            ),
          }
        : member,
    ),
  );
}

export function upsertSyncedTimeLog(memberId: string, entry: TimeLog) {
  const list = activityTeam(memberId);
  saveTeam(
    list.map((member) => {
      if (member.id !== memberId) return member;
      const exists = member.timeLogs.some((item) => item.id === entry.id);
      return {
        ...member,
        timeLogs: exists
          ? member.timeLogs.map((item) =>
              item.id === entry.id ? { ...entry, syncStatus: entry.syncStatus ?? "synced" as const } : item,
            )
          : [...member.timeLogs, { ...entry, syncStatus: entry.syncStatus ?? "synced" as const }],
      };
    }),
  );
}

export function removeTimeLog(memberId: string, logId: string) {
  const list = loadTeam().map((m) =>
    m.id === memberId ? { ...m, timeLogs: m.timeLogs.filter((l) => l.id !== logId) } : m,
  );
  saveTeam(list);
}

export function addReceipt(id: string, r: Omit<ReceiptEntry, "id" | "createdAt">): ReceiptEntry {
  const entry: ReceiptEntry = {
    ...r,
    id: uid(),
    createdAt: new Date().toISOString(),
    syncStatus: r.syncStatus ?? "pending",
  };
  const list = activityTeam(id).map((m) =>
    m.id === id ? { ...m, receipts: [...m.receipts, entry] } : m,
  );
  saveTeam(list);
  return entry;
}

export function markReceiptSynced(memberId: string, entryId: string, mediaKey: string | null) {
  saveTeam(
    loadTeam().map((member) =>
      member.id === memberId
        ? {
            ...member,
            receipts: member.receipts.map((entry) =>
              entry.id === entryId
                ? {
                    ...entry,
                    syncStatus: "synced" as const,
                    ...(mediaKey ? { mediaKey } : {}),
                  }
                : entry,
            ),
          }
        : member,
    ),
  );
}

export function upsertSyncedReceipt(memberId: string, entry: ReceiptEntry) {
  const list = activityTeam(memberId);
  saveTeam(
    list.map((member) => {
      if (member.id !== memberId) return member;
      const exists = member.receipts.some((item) => item.id === entry.id);
      return {
        ...member,
        receipts: exists
          ? member.receipts.map((item) =>
              item.id === entry.id
                ? {
                    ...entry,
                    dataUrl: item.dataUrl,
                    syncStatus: entry.syncStatus ?? "synced" as const,
                  }
                : item,
            )
          : [...member.receipts, { ...entry, syncStatus: entry.syncStatus ?? "synced" as const }],
      };
    }),
  );
}

export function removeReceipt(memberId: string, rid: string) {
  const list = loadTeam().map((m) =>
    m.id === memberId ? { ...m, receipts: m.receipts.filter((r) => r.id !== rid) } : m,
  );
  saveTeam(list);
}

export function addPhoto(id: string, p: Omit<JobPhoto, "id" | "createdAt">): JobPhoto {
  const entry = { ...p, id: uid(), createdAt: new Date().toISOString(), syncStatus: p.syncStatus ?? "pending" as const };
  upsertSyncedPhoto(id, entry);
  return entry;
}

export function upsertSyncedPhoto(memberId: string, entry: JobPhoto) {
  saveTeam(activityTeam(memberId).map((member) => member.id === memberId
    ? { ...member, photos: [...member.photos.filter((photo) => photo.id !== entry.id), entry] }
    : member));
}

export function removePhoto(memberId: string, pid: string) {
  const list = loadTeam().map((m) =>
    m.id === memberId ? { ...m, photos: m.photos.filter((p) => p.id !== pid) } : m,
  );
  saveTeam(list);
}

export function readFileAsDataUrl(file: File, maxBytes = 5 * 1024 * 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > maxBytes) {
      reject(new Error("File too large — keep under 5 MB."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  });
}

/** Sum of hours logged in the current calendar month. */
export function hoursThisMonth(m: TeamMember): number {
  const now = new Date();
  const y = now.getFullYear();
  const mo = now.getMonth();
  return m.timeLogs.reduce((s, l) => {
    const d = new Date(l.date);
    return d.getFullYear() === y && d.getMonth() === mo ? s + (Number(l.hours) || 0) : s;
  }, 0);
}

export function setMemberStatus(id: string, status: TeamMember["status"]) {
  if (id === "owner") return;
  const list = loadTeam().map((m) => (m.id === id ? { ...m, status } : m));
  saveTeam(list);
}
