import { translateUi } from "@/i18n/ui";
import type { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Calendar as CalendarIcon,
  Clock,
  CreditCard,
  FileText,
  FolderOpen,
  Gauge,
  Handshake,
  HelpCircle,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  MapPin,
  Mic,
  PieChart,
  Radar,
  Receipt,
  Scale,
  Settings,
  Shield,
  UsersRound,
  Wrench,
} from "lucide-react";
import {
  StatusBadge,
  type BusinessSettingsModal,
} from "@/features/contractor/settings/components/BusinessSettingsModals";
import { TRADE_SPECIALTIES, TRADE_SPECIALTY_IDS } from "@/api/db/schema";
import type { Section } from "./menu-types";
import type { SectionHandlers } from "./useMenuSections";
import { isUkCountry, taxExportLabel } from "@/lib/regional-tax";

type NavigateFn = ReturnType<typeof useNavigate>;

type BsStatus = {
  payout: unknown;
  handwerkskarte: { status: "verified" | "pending" | "rejected" | "missing" } | null;
};

/**
 * Contractor-side menu sections: Dashboard, Jobs, Trade Tools, Finance,
 * Business, Insights, Settings, Help.
 */
export function getContractorSections(
  navigate: NavigateFn,
  soon: (label: string) => void,
  bsStatus: BsStatus,
  handlers: SectionHandlers,
  country?: string | null,
): Section[] {
  const {
    setOpen,
    setJobRadarOpen,
    setKmOpen,
    setInvoicesOpen,
    setReceiptsOpen,
    setTaxToolsOpen,
    setVoiceOpen,
    setSiteDiaryOpen,
    setHelpRequestOpen,
    setBsModal,
  } = handlers;

  return [
    {
      heading: translateUi("Dashboard"),
      collapsible: true,
      defaultOpen: false,
      items: [
        { key: "overview", label: translateUi("Overview"), icon: LayoutDashboard, route: "home" },
        {
          key: "radar",
          label: translateUi("Job Radar"),
          icon: Radar,
          action: () => {
            setOpen(false);
            setJobRadarOpen(true);
          },
        },
        { key: "calendar", label: translateUi("Calendar"), icon: CalendarIcon, route: "calendar" },
        {
          key: "notifications",
          label: translateUi("Notifications"),
          icon: Bell,
          route: "notifications",
        },
      ],
    },
    {
      heading: translateUi("Jobs"),
      collapsible: true,
      defaultOpen: false,
      items: [
        {
          key: "post-help",
          label: translateUi("Post Help Request"),
          icon: Handshake,
          action: () => {
            setOpen(false);
            setHelpRequestOpen(true);
          },
          hint: translateUi("Ask nearby trades"),
        },
        {
          key: "active-jobs",
          label: translateUi("Active Jobs"),
          icon: Briefcase,
          action: () => {
            setOpen(false);
            void navigate({ to: "/contractor/jobs/active" });
          },
        },
        {
          key: "quotes",
          label: translateUi("Quotes"),
          icon: FileText,
          action: () => {
            setOpen(false);
            void navigate({ to: "/contractor/jobs/quotes" });
          },
        },
        {
          key: "voice",
          label: translateUi("Voice to Invoice"),
          icon: Mic,
          action: () => {
            setOpen(false);
            setVoiceOpen(true);
          },
        },
        {
          key: "site-diary",
          label: translateUi("Site Diary"),
          icon: BookOpen,
          action: () => {
            setOpen(false);
            setSiteDiaryOpen(true);
          },
          hint: translateUi("Photos · Voice · Receipts"),
        },
        {
          key: "subs",
          label: translateUi("Subcontractor Matcher"),
          icon: Handshake,
          action: () => soon("Subcontractor & Helper Matcher"),
          hint: translateUi("Coming soon"),
        },
      ],
    },
    {
      heading: translateUi("Trade Tools"),
      collapsible: true,
      defaultOpen: false,
      items: TRADE_SPECIALTY_IDS.map((id) => {
        const def = TRADE_SPECIALTIES[id];
        return {
          key: `trade-${def.slug}`,
          label: def.label,
          icon: Wrench,
          action: () => {
            setOpen(false);
            void navigate({
              to: "/contractor/profile",
              search: { specialty: def.slug },
            });
          },
        };
      }),
    },
    {
      heading: translateUi("Finance"),
      collapsible: true,
      defaultOpen: false,
      items: [
        {
          key: "km",
          label: isUkCountry(country) ? "Miles Tracker" : translateUi("KM Tracker"),
          icon: Gauge,
          action: () => {
            setOpen(false);
            setKmOpen(true);
          },
        },
        {
          key: "invoices",
          label: translateUi("Invoices"),
          icon: FileText,
          action: () => {
            setOpen(false);
            setInvoicesOpen(true);
          },
        },
        {
          key: "receipts",
          label: translateUi("Receipts"),
          icon: Receipt,
          action: () => {
            setOpen(false);
            setReceiptsOpen(true);
          },
        },
        {
          key: "tax-tools",
          label: translateUi(taxExportLabel(country)),
          icon: Scale,
          action: () => {
            setOpen(false);
            setTaxToolsOpen(true);
          },
          hint: "CSV & PDF",
        },
        {
          key: "bank-details",
          label: translateUi("Bank Details"),
          icon: Landmark,
          action: () => {
            setOpen(false);
            setBsModal("payout");
          },
          badge: bsStatus.payout ? <StatusBadge status="verified" /> : undefined,
        },
      ],
    },
    {
      heading: translateUi("Business"),
      collapsible: true,
      defaultOpen: false,
      items: [
        { key: "team-staff", label: translateUi("Team & Staff"), icon: UsersRound, route: "team" },
        {
          key: "staff-hours",
          label: translateUi("Staff Hours"),
          icon: Clock,
          route: "staff-hours",
        },
        {
          key: "staff-locations",
          label: translateUi("Staff Locations"),
          icon: MapPin,
          route: "team-locations",
          hint: translateUi("Consent-based"),
        },
        {
          key: "customers",
          label: translateUi("Customers (CRM)"),
          icon: UsersRound,
          action: () => soon("Customers (CRM)"),
          hint: translateUi("Coming soon"),
        },
        {
          key: "documents",
          label: translateUi("Documents"),
          icon: FolderOpen,
          action: () => soon("Documents"),
          hint: translateUi("Coming soon"),
        },
        {
          key: "equipment",
          label: translateUi("Equipment Register"),
          icon: Wrench,
          action: () => soon("Equipment Register"),
          hint: translateUi("Coming soon"),
        },
        {
          key: "business-legal",
          label: translateUi("Business & Legal"),
          icon: Building2,
          action: () => {
            setOpen(false);
            setBsModal("handwerkskarte");
          },
          badge: (
            <StatusBadge
              status={bsStatus.handwerkskarte ? bsStatus.handwerkskarte.status : "missing"}
            />
          ),
        },
      ],
    },
    {
      heading: translateUi("Insights"),
      collapsible: true,
      defaultOpen: false,
      items: [
        {
          key: "performance",
          label: translateUi("Performance"),
          icon: BarChart3,
          route: "performance",
        },
        {
          key: "reports",
          label: translateUi("Downloads & Reports"),
          icon: PieChart,
          route: "reports",
        },
      ],
    },
    {
      heading: translateUi("Settings"),
      collapsible: true,
      defaultOpen: false,
      items: [
        { key: "security", label: translateUi("Security"), icon: Shield, route: "security" },
        {
          key: "subscription-billing",
          label: translateUi("Subscription"),
          icon: CreditCard,
          action: () => soon("Subscription & Billing"),
        },
        {
          key: "preferences",
          label: translateUi("Preferences"),
          icon: Settings,
          route: "settings",
        },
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
          key: "community-guides",
          label: translateUi("Community"),
          icon: BookOpen,
          action: () => soon("Community & Guides"),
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
