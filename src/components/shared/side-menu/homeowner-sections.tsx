import { translateUi } from "@/i18n/ui";
import type { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  Bell,
  Building2,
  Compass,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LifeBuoy,
  MessageCircle,
  Settings,
  Shield,
} from "lucide-react";
import type { Section } from "./menu-types";

type NavigateFn = ReturnType<typeof useNavigate>;

/**
 * Homeowner-only menu sections: Overview/Notifications, Projects
 * (find a tradesperson, quotes, messages), Settings, Help.
 */
export function getHomeownerSections(navigate: NavigateFn, soon: (label: string) => void): Section[] {
  return [
    {
      heading: translateUi("Dashboard"),
      collapsible: true,
      defaultOpen: false,
      items: [
        { key: "overview", label: translateUi("Overview"), icon: LayoutDashboard, route: "home" },
        { key: "notifications", label: translateUi("Notifications"), icon: Bell, route: "notifications" },
      ],
    },
    {
      heading: translateUi("Projects"),
      collapsible: true,
      defaultOpen: false,
      items: [
        {
          key: "find-tradesperson",
          label: translateUi("Find a Tradesperson"),
          icon: Compass,
          action: () => {
            void navigate({ to: "/homeowner/browse" });
          },
        },
        {
          key: "my-properties",
          label: translateUi("My Properties"),
          icon: Building2,
          action: () => {
            void navigate({ to: "/homeowner/properties" });
          },
        },
        {
          key: "my-quotes",
          label: translateUi("Quotes"),
          icon: FileText,
          action: () => soon("Quotes"),
          hint: translateUi("Coming soon"),
        },
        {
          key: "messages",
          label: translateUi("Messages"),
          icon: MessageCircle,
          route: "messages",
        },
      ],
    },
    {
      heading: translateUi("Settings"),
      collapsible: true,
      defaultOpen: false,
      items: [
        { key: "security", label: translateUi("Security"), icon: Shield, route: "security" },
        { key: "preferences", label: translateUi("Preferences"), icon: Settings, route: "settings" },
      ],
    },
    {
      heading: translateUi("Help"),
      collapsible: true,
      defaultOpen: false,
      items: [
        {
          key: "help-faq",
          label: translateUi("FAQ"),
          icon: HelpCircle,
          action: () => soon("Help Center / FAQ"),
          hint: translateUi("Coming soon"),
        },
        {
          key: "contact-support",
          label: translateUi("Support"),
          icon: LifeBuoy,
          action: () => soon("Contact Support"),
          hint: translateUi("Coming soon"),
        },
        {
          key: "report-problem",
          label: translateUi("Report Problem"),
          icon: AlertTriangle,
          action: () => soon("Report a Problem"),
          hint: translateUi("Coming soon"),
        },
      ],
    },
  ];
}
