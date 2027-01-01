import type { useNavigate } from "@tanstack/react-router";
import { BookOpen, Camera, Clock, Receipt, Settings } from "lucide-react";
import type { DrawerItem, Section } from "./menu-types";

/** Simple reporting menu for invited workers: hours, receipts, photos — nothing to manage. */
export function getWorkerSections(opts: {
  navigate: ReturnType<typeof useNavigate>;
  close: () => void;
  openSiteDiary: () => void;
  canLogTime: boolean;
  canUploadReceipts: boolean;
  canUploadPhotos: boolean;
}): Section[] {
  const { navigate, close } = opts;
  const toLog = () => {
    close();
    void navigate({ to: "/contractor/daily-log" });
  };
  const items: DrawerItem[] = [];
  if (opts.canLogTime) items.push({ key: "w-hours", label: "Log my hours", icon: Clock, action: toLog, hint: "Timesheet" });
  if (opts.canUploadReceipts) items.push({ key: "w-receipts", label: "Upload receipt", icon: Receipt, action: toLog });
  if (opts.canUploadPhotos) {
    items.push({ key: "w-photos", label: "Job photos", icon: Camera, action: toLog });
    items.push({
      key: "w-diary",
      label: "Site Diary",
      icon: BookOpen,
      action: () => {
        close();
        opts.openSiteDiary();
      },
    });
  }
  const sections: Section[] = [
    { heading: "My work", items },
    { heading: "Account", items: [{ key: "preferences", label: "Settings", icon: Settings, route: "settings" }] },
  ];
  return sections.filter((s) => s.items.length > 0);
}
