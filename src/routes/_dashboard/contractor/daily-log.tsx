import { translateUi } from "@/i18n/ui";
import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/shared/TopBar";
import { BottomBar } from "@/components/shared/BottomBar";
import { DailyLog } from "@/features/contractor/team/components/DailyLog";

export const Route = createFileRoute("/_dashboard/contractor/daily-log")({
  head: () => ({
    meta: [
      { title: translateUi("Daily Log — HANDWERK") },
      { property: "og:title", content: "Daily Log — HANDWERK" },
      { property: "og:description", content: "Working hours and private staff receipts with offline syncing for your HANDWERK crew." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "description",
        content:
          "Site diary for your crew — log working hours, upload receipts and expenses, and capture before/after job photos.",
      },
    ],
  }),
  component: DailyLogRoute,
});

function DailyLogRoute() {
  return (
    <div className="min-h-screen bg-[#0f172a] pb-24 text-slate-50">
      <TopBar />
      <main>
        <DailyLog />
      </main>
      <BottomBar />
    </div>
  );
}
