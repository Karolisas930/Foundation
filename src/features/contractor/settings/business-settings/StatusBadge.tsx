import { UiText, useUiLanguage } from "@/i18n/ui";
import { CheckCircle2, Clock } from "lucide-react";

export function StatusBadge({ status }: { status: "pending" | "verified" | "missing" | "rejected" }) {
  useUiLanguage();
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
        <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
        <UiText source={"Verified"} /></span>
    );
  }
  if (status === "pending") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
        <Clock className="h-3 w-3" strokeWidth={2} />
        <UiText source={"Pending"} /></span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/55">
      <UiText source={"Missing"} /></span>
  );
}
