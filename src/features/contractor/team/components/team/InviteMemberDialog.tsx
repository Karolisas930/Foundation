import { UiText, translateUi, useUiLanguage } from "@/i18n/ui";
import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { sendStaffInvite } from "@/lib/staff-invite.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EXTENDED_ROLES,
  PERMISSION_LEVELS,
  PERMISSION_PRESETS,
  type ExtendedRole,
  type PermissionLevel,
} from "@/features/contractor/team/team-store";

export function InviteMemberDialog({
  open,
  onOpenChange,
  onInvited,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onInvited: () => Promise<void>;
}) {
  useUiLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [title, setTitle] = useState<ExtendedRole>("Journeyman");
  const [level, setLevel] = useState<PermissionLevel>("limited");
  const [sending, setSending] = useState(false);
  const sendInvite = useServerFn(sendStaffInvite);

  useEffect(() => {
    if (title === "Owner") setLevel("full");
    else if (title === "Office") setLevel("financial");
    else if (title === "Subcontractor") setLevel("view");
    else if (title === "Other") setLevel("limited");
    else setLevel("limited");
  }, [title]);

  function reset() {
    setName("");
    setEmail("");
    setPhone("");
    setTitle("Journeyman");
    setLevel("limited");
  }

  async function send() {
    if (!email.trim() || !email.includes("@")) {
      toast.error("Enter a valid email.");
      return;
    }
    setSending(true);
    try {
      const res = await sendInvite({
        data: {
          email: email.trim(),
          name: name.trim(),
          phone: phone.trim(),
          extendedRole: title === "Owner" ? "Other" : title,
          permissions: PERMISSION_PRESETS[level],
          origin: window.location.origin,
        },
      });
      await onInvited();
      if (res.sent) {
        toast.success("Invite sent", { description: `${email} will receive a sign-in email.` });
        reset();
        onOpenChange(false);
      } else {
        toast.error("Member saved, but the email could not be sent.", { description: res.error });
      }
    } catch (err) {
      console.warn("[team] sendStaffInvite failed:", err);
      toast.error(err instanceof Error ? err.message : "The invitation could not be sent.");
    } finally {
      setSending(false);
    }
  }

  const roleInfo = EXTENDED_ROLES.find((r) => r.value === title);
  const levelInfo = PERMISSION_LEVELS.find((l) => l.value === level)!;

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-slate-900 text-white sm:max-w-lg">
        <DialogHeader className="space-y-1.5">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <UserPlus className="h-5 w-5 text-orange-300" /> <UiText source={"Invite a team member"} /></DialogTitle>
          <DialogDescription className="text-sm text-white/60">
            <UiText source={"Send an email invite, pick their professional role and choose what they can see and do."} /></DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-2">
          <section className="space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
              <UiText source={"Contact details"} /></h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="inv-name"><UiText source={"Name"} /></Label>
                <Input
                  id="inv-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={translateUi("Alex Smith")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-phone"><UiText source={"Phone (optional)"} /></Label>
                <Input
                  id="inv-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 …"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-email"><UiText source={"Email"} /></Label>
              <Input
                id="inv-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="colleague@example.com"
              />
            </div>
          </section>

          <section className="space-y-3">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                <UiText source={"Role"} /></h3>
              <p className="mt-1 text-xs text-white/50">
                <UiText source={"Their professional qualification or job title on the crew."} /></p>
            </div>
            <Select value={title} onValueChange={(v) => setTitle(v as ExtendedRole)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EXTENDED_ROLES.filter((r) => r.value !== "Owner").map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {roleInfo && (
              <p className="flex items-start gap-1.5 text-xs text-white/60">
                <Info className="mt-0.5 h-3 w-3 shrink-0" />
                {roleInfo.hint}
              </p>
            )}
          </section>

          <section className="space-y-3">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                <UiText source={"Access level"} /></h3>
              <p className="mt-1 text-xs text-white/50">
                <UiText source={"Controls what this person can see and do inside the app. Independent of their role."} /></p>
            </div>

            <div className="grid gap-2">
              {PERMISSION_LEVELS.map((opt) => {
                const active = level === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setLevel(opt.value)}
                    className={
                      "rounded-xl border px-3.5 py-3 text-left transition " +
                      (active
                        ? "border-orange-400/60 bg-orange-500/10"
                        : "border-white/10 bg-white/[0.02] hover:bg-white/[0.05]")
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">{opt.label}</span>
                      {active && (
                        <CheckCircle2 className="h-4 w-4 text-orange-300" strokeWidth={2} />
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-white/60">{opt.description}</p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                {levelInfo.label} <UiText source={"— what they can do"} /></p>
              <ul className="mt-2 space-y-1 text-xs text-emerald-200/90">
                {levelInfo.can.map((c) => (
                  <li key={c} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0" /> {c}
                  </li>
                ))}
              </ul>
              {levelInfo.cannot.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-amber-200/90">
                  {levelInfo.cannot.map((c) => (
                    <li key={c} className="flex items-start gap-1.5">
                      <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> {c}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <p className="flex items-start gap-1.5 text-xs text-white/50">
              <Info className="mt-0.5 h-3 w-3 shrink-0" />
              <UiText source={"You can change access permissions later in the team member's profile."} /></p>
          </section>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            <UiText source={"Cancel"} /></Button>
          <Button
            onClick={() => void send()}
            disabled={sending}
            className="bg-orange-500 hover:bg-orange-600"
          >
            {sending ? translateUi("Sending…") : translateUi("Send Invite")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
