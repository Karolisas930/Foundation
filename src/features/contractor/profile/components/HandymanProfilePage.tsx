import { UiText, useUiLanguage } from "@/i18n/ui";
/**
 * HandymanProfilePage — Complete professional upgrade
 * Practical tools for tradespeople + strong public profile for winning jobs.
 */
import { useMemo, useState, useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Lock } from "lucide-react";

import { ProfileHeader } from "@/features/shared/profile/components/ProfileHeader";
import { OverviewPanel } from "@/features/shared/profile/components/OverviewPanel";
import { LegalImprintCard } from "@/features/contractor/profile/components/LegalImprintCard";
import { EditProfilePanel } from "@/features/contractor/profile/components/EditProfilePanel";
import { ShowcasePortfolio } from "@/features/contractor/onboarding/components/ShowcasePortfolio";

import { PerformancePanel } from "@/features/contractor/profile/components/PerformancePanel";
import FinanzMatrix from "@/features/contractor/profile/components/FinanzMatrix";
import { SettingsPanel } from "@/features/shared/profile/components/SettingsPanel";
import { AlertsPanel } from "@/features/contractor/profile/components/AlertsPanel";

import {
  getActiveHandymanProfile,
  updateActiveHandymanProfile,
} from "@/features/contractor/profile/profile-gate";
import type { HandymanProfile } from "@/features/contractor/profile/profile-gate";
import { clearDemoUser } from "@/lib/demo-auth";
import { persistPhoto } from "./persistPhoto";
import { supabase } from "@/integrations/supabase/client";
import { syncContractorMetadataToProfile } from "@/lib/account-type";
import { getTradeSpecialtyBySlug, type TradeSpecialtyDef } from "@/api/db/schema";

import {
  AVAILABLE_LANGUAGES,
  readFile,
  type ShowcaseFolder,
} from "@/features/contractor/onboarding/components/profile-types";

type ProfileState = {
  firstName: string;
  lastName: string;
  businessName: string;
  trade: string;
  trades: string[];
  radiusKm: number;
  minProjectSize: number;
  bio: string;
  city: string;
  phone: string;
  website: string;
  instagram: string;
  email: string;
  street: string;
  postalCode: string;
  country: string;
  publicListing: boolean;
  avatar: string | null;
  cover: string | null;
  languages: string[];
  showcase: (string | null)[];
  joinedDate: string;
  rating: number;
  jobsCompleted: number;
};

function buildProfileState(p: HandymanProfile | null): ProfileState {
  const source = (p ?? {}) as HandymanProfile & Record<string, unknown>;
  const trades = (source.trades as string[] | undefined) ?? [];
  const createdAt = (source as { createdAt?: string }).createdAt;
  const joined = createdAt ? createdAt.slice(0, 7) : "";
  const cityLine = [source.city, (source as { state?: string }).state].filter(Boolean).join(", ");
  return {
    firstName: (source.firstName as string) ?? "",
    lastName: (source.lastName as string) ?? "",
    businessName: (source as { businessName?: string }).businessName ?? "",
    trade: trades[0] ?? "",
    trades,
    radiusKm: (source.radiusKm as number) ?? 25,
    minProjectSize: Number((source as { minProjectSize?: number }).minProjectSize ?? 500),
    bio: (source as { bio?: string }).bio ?? "",
    city: cityLine,
    phone: (source as { mobilePhone?: string }).mobilePhone ?? "",
    website: "",
    instagram: "",
    email: (source as { businessEmail?: string }).businessEmail ?? "",
    street: (source as { streetAddress?: string }).streetAddress ?? "",
    postalCode: (source as { postalCode?: string }).postalCode ?? "",
    country: "",
    publicListing: true,
    avatar: ((source as { avatarDataUrl?: string }).avatarDataUrl as string | null) ?? null,
    cover: null,
    languages: (source.languages as string[] | undefined) ?? [],
    showcase: [null, null, null, null],
    joinedDate: joined,
    rating: 0,
    jobsCompleted: 0,
  };
}

function pickLocalOnly(prev: ProfileState): Partial<ProfileState> {
  // Preserve values the ledger doesn't track (cover image, showcase edits in-page).
  return { cover: prev.cover, showcase: prev.showcase };
}

export type FullPageTab =
  | "overview"
  | "edit"
  | "portfolio"
  | "performance"
  | "finanz"
  | "settings"
  | "messages"
  | "notifications";

export function HandymanProfilePage({
  initialPage = "overview",
  initialSpecialtySlug,
}: { initialPage?: FullPageTab; initialSpecialtySlug?: string } = {}) {
  useUiLanguage();
  const activeSpecialty: TradeSpecialtyDef | undefined = initialSpecialtySlug
    ? getTradeSpecialtyBySlug(initialSpecialtySlug)
    : undefined;
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [profile, setProfile] = useState(() => buildProfileState(getActiveHandymanProfile()));

  // Refresh when the ledger updates (e.g. after onboarding submit in another tab/hook).
  useEffect(() => {
    const sync = () =>
      setProfile((prev) => ({
        ...buildProfileState(getActiveHandymanProfile()),
        ...pickLocalOnly(prev),
      }));
    window.addEventListener("chameleon_ledger_update", sync);
    return () => window.removeEventListener("chameleon_ledger_update", sync);
  }, []);

  // Hydrate the whole profile from the signed-in account: the `profiles` row
  // first, then the sign-up details stored on the account as a fallback.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const user = sessionData?.session?.user;
        if (!user) return;
        await syncContractorMetadataToProfile();
        const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
        if (cancelled) return;
        const r = (data ?? {}) as Record<string, unknown>;
        const m = (user.user_metadata ?? {}) as Record<string, unknown>;
        const str = (...v: unknown[]) => (v.find((x) => typeof x === "string" && x.trim()) as string) ?? "";
        const arr = (...v: unknown[]) =>
          (v.find((x) => Array.isArray(x) && x.length > 0) as string[] | undefined) ?? [];
        const fullName = str(r.full_name, m.full_name);
        const [fn, ...rest] = fullName.split(" ");
        setProfile((prev) => {
          const trades = arr(r.trades, m.trades, prev.trades);
          return {
            ...prev,
            firstName: str(r.full_name ? fn : "", m.first_name, prev.firstName),
            lastName: r.full_name ? rest.join(" ") : str(m.last_name, prev.lastName),
            businessName: str(r.company_name, m.business_name, prev.businessName),
            trades,
            trade: trades[0] ?? prev.trade,
            city: str(r.city, m.city, prev.city),
            phone: str(r.phone, m.phone, prev.phone),
            website: str(r.website_url, prev.website),
            instagram: str(r.instagram_handle, prev.instagram),
            email: str(m.business_email, user.email, prev.email),
            street: str(r.address_line1, m.street_address, prev.street),
            postalCode: str(r.postal_code, m.postal_code, prev.postalCode),
            country: str(r.country, m.country, prev.country),
            bio: str(r.bio, m.bio, prev.bio),
            avatar: str(r.avatar_url, m.avatar_url, prev.avatar) || null,
            cover: str(m.cover_url, prev.cover) || null,
            radiusKm: Number(r.service_radius_km ?? m.service_radius_km) || prev.radiusKm,
            minProjectSize: Number(r.min_project_size ?? m.min_project_size) || prev.minProjectSize,
            languages: arr(r.languages, m.languages, prev.languages),
            joinedDate: prev.joinedDate || (user.created_at ?? "").slice(0, 7),
          };
        });
        // Sign-up photo is kept on the device until the account is confirmed;
        // upload it once so it follows the user to every device.
        const local = (getActiveHandymanProfile() as { avatarDataUrl?: unknown } | null)?.avatarDataUrl;
        if (!r.avatar_url && !m.avatar_url && typeof local === "string" && local.startsWith("data:")) {
          const blob = await (await fetch(local)).blob();
          await persistPhoto("avatar", new File([blob], "avatar.jpg", { type: blob.type || "image/jpeg" }));
        }
      } catch {
        /* non-fatal — local values remain in place */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const [editDirty, setEditDirty] = useState(false);

  // Upload a profile/banner photo to storage and save its address right away.
  const pickPhoto = async (kind: "avatar" | "cover", file: File) => {
    const preview = await readFile(file);
    setProfile((prev) => ({ ...prev, [kind]: preview }));
    try {
      const url = await persistPhoto(kind, file);
      setProfile((prev) => ({ ...prev, [kind]: url }));
      toast.success(kind === "avatar" ? "Profile photo saved" : "Banner saved");
    } catch (e) {
      toast.error(`Couldn't save the photo: ${e instanceof Error ? e.message : "upload failed"}`);
    }
  };
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<FullPageTab>(initialPage);

  const fullName = useMemo(
    () => [profile.firstName, profile.lastName].filter(Boolean).join(" "),
    [profile.firstName, profile.lastName],
  );

  const updateProfile = useCallback((updates: Partial<typeof profile>) => {
    setProfile((prev) => ({ ...prev, ...updates }));
    setEditDirty(true);
  }, []);

  const saveProfile = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData?.session?.user?.id;
      if (!uid) {
        toast.error("Please sign in again to save your profile.");
        return;
      }
      const trades = profile.trade
        ? [profile.trade, ...(profile.trades ?? []).filter((t) => t !== profile.trade)]
        : profile.trades ?? [];
      const { error } = await supabase.from("profiles").upsert(
        {
          id: uid,
          service_radius_km: profile.radiusKm,
          min_project_size: profile.minProjectSize,
          trades,
          languages: profile.languages ?? [],
          full_name: fullName || null,
          display_name: profile.businessName || fullName || null,
          company_name: profile.businessName || null,
          bio: profile.bio || null,
          phone: profile.phone || null,
          city: profile.city || null,
          address_line1: profile.street || null,
          postal_code: profile.postalCode || null,
          country: profile.country || null,
        } as never,
        { onConflict: "id" },
      );
      if (error) {
        toast.error(`Couldn't save your profile: ${error.message}`);
        return;
      }
      // Keep sign-up details in step so they never resurface over edits.
      await supabase.auth
        .updateUser({
          data: {
            full_name: fullName,
            first_name: profile.firstName,
            last_name: profile.lastName,
            business_name: profile.businessName,
            bio: profile.bio,
            city: profile.city,
            languages: profile.languages,
            trades,
          },
        })
        .catch(() => undefined);
      updateActiveHandymanProfile(profile);
      setProfile((prev) => ({ ...prev, trades }));
      toast.success("Profile saved — visible to homeowners");
      setEditDirty(false);
      setTab("overview");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      toast.error(`Couldn't save your profile: ${err instanceof Error ? err.message : "network error"}`);
    } finally {
      setSaving(false);
    }
  }, [profile, fullName, saving]);

  const specialties = useMemo(
    () =>
(profile.trades ?? []).slice(0, 8),
    [profile.trades],
  );

  const isPublicView = tab === "overview";

  return (
    <main className="min-h-screen bg-[#0f172a] intake-grid text-slate-50 pb-40 sm:pb-44">
      <div className="mx-auto w-full max-w-3xl">
        {tab !== "finanz" && tab !== "performance" && (
          <ProfileHeader
            fullName={fullName}
            businessName={profile.businessName}
            trade={profile.trade}
            trades={profile.trades}
            city={profile.city}
            radiusKm={profile.radiusKm}
            verified={true}
            avatar={profile.avatar}
            cover={profile.cover}
            activeLangs={AVAILABLE_LANGUAGES.filter((l) => profile.languages.includes(l.code))}
            readOnly={isPublicView}
            dirty={editDirty}
            onPickAvatar={async (file) => {
              if (file) await pickPhoto("avatar", file);
            }}
            onPickCover={async (file) => {
              if (file) await pickPhoto("cover", file);
            }}
            onRemoveLanguage={
              tab === "edit"
                ? (code) =>
                    updateProfile({
                      languages: profile.languages.filter((c) => c !== code),
                    })
                : undefined
            }
            onSave={saveProfile}
          />
        )}

        {/* SPECIALTY TAGS — sub-category chips beneath the trade title */}
        {isPublicView && specialties.length > 0 && (
          <div className="px-4 pt-4 sm:px-6">
            <div className="flex flex-wrap gap-2">
              {specialties.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center rounded-full border border-orange-400/30 bg-orange-400/10 px-3 py-1 text-xs font-semibold text-orange-200 backdrop-blur-sm"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {(tab === "overview" || tab === "edit") && (
          <div className="flex justify-end px-4 pt-4 sm:px-6">
            <button
              type="button"
              onClick={() => setTab(tab === "edit" ? "overview" : "edit")}
              className="rounded-full border border-orange-400/40 bg-orange-500/15 px-4 py-1.5 text-xs font-semibold text-orange-100 hover:bg-orange-500/25"
            >
              {tab === "edit" ? t("profile.viewPublic", "View public profile") : t("profile.editProfile", "Edit profile")}
            </button>
          </div>
        )}

        <div className="px-4 pt-6 sm:px-6">
          {activeSpecialty && (
            <div className="mb-6 rounded-2xl border border-orange-400/30 bg-gradient-to-br from-orange-500/15 via-slate-900/40 to-slate-900/60 p-5 backdrop-blur-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange-300/80">
                    {t("profile.activeTradeTool", "Active trade tool")}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-extrabold text-white">
                    {activeSpecialty.label}
                  </h3>
                  <p className="mt-1 text-xs text-slate-300">
                    {t("profile.requiredCerts", "Required certifications:")} {activeSpecialty.requiredCertifications.join(" · ")}
                  </p>
                </div>
                <div className="flex flex-wrap justify-end gap-1.5">
                  {activeSpecialty.features.permits && (
                    <span className="rounded-full border border-orange-400/40 bg-orange-500/15 px-2 py-0.5 text-[10px] font-semibold text-orange-100">
                      {t("profile.permits", "Permits")}
                    </span>
                  )}
                  {activeSpecialty.features.inspection && (
                    <span className="rounded-full border border-orange-400/40 bg-orange-500/15 px-2 py-0.5 text-[10px] font-semibold text-orange-100">
                      {t("profile.inspection", "Inspection")}
                    </span>
                  )}
                  {activeSpecialty.features.subsidyPrograms && (
                    <span className="rounded-full border border-orange-400/40 bg-orange-500/15 px-2 py-0.5 text-[10px] font-semibold text-orange-100">
                      {t("profile.subsidies", "Subsidies")}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
          {tab === "overview" && (
            <OverviewPanel
              {...profile}
              onSaveContact={async (c) => {
                const { data: s } = await supabase.auth.getSession();
                const uid = s?.session?.user?.id;
                if (!uid) {
                  toast.error("Please sign in to edit your contact details.");
                  return;
                }
                const { error } = await supabase
                  .from("profiles")
                  .update({
                    phone: c.phone || null,
                    website_url: c.website || null,
                    instagram_handle: c.instagram.replace(/^@/, "") || null,
                  } as never)
                  .eq("id", uid);
                if (error) {
                  toast.error(`Couldn't save: ${error.message}`);
                  throw error;
                }
                setProfile((prev) => ({ ...prev, ...c }));
                toast.success("Contact details saved");
              }}
            />
          )}
          {tab === "edit" && (
            <EditProfilePanel
              firstName={profile.firstName}
              lastName={profile.lastName}
              businessName={profile.businessName}
              trade={profile.trade}
              radiusKm={profile.radiusKm}
              minProjectSize={profile.minProjectSize}
              bio={profile.bio}
              languages={profile.languages}
              avatar={profile.avatar}
              cover={profile.cover}
              onPickAvatar={async (file) => {
                if (file) await pickPhoto("avatar", file);
              }}
              onPickCover={async (file) => {
                if (file) await pickPhoto("cover", file);
              }}
              dirty={editDirty && !saving}
              setFirstName={(v) => updateProfile({ firstName: v })}
              setLastName={(v) => updateProfile({ lastName: v })}
              setBusinessName={(v) => updateProfile({ businessName: v })}
              setTrade={(v) => updateProfile({ trade: v })}
              setRadiusKm={(v) => updateProfile({ radiusKm: v })}
              setMinProjectSize={(v) => updateProfile({ minProjectSize: v })}
              setBio={(v) => updateProfile({ bio: v })}
              toggleLanguage={(code) =>
                updateProfile({
                  languages: profile.languages.includes(code)
                    ? profile.languages.filter((c) => c !== code)
                    : [...profile.languages, code],
                })
              }
              phone={profile.phone}
              email={profile.email}
              city={profile.city}
              street={profile.street}
              postalCode={profile.postalCode}
              country={profile.country}
              setPhone={(v) => updateProfile({ phone: v })}
              setEmail={(v) => updateProfile({ email: v })}
              setCity={(v) => updateProfile({ city: v })}
              setStreet={(v) => updateProfile({ street: v })}
              setPostalCode={(v) => updateProfile({ postalCode: v })}
              setCountry={(v) => updateProfile({ country: v })}
              onSave={saveProfile}
            />
          )}
          {tab === "portfolio" && (
            <ShowcasePortfolio
              folders={[]}
              onPickFolderImage={() => {}}
              onClearFolderImage={() => {}}
              onAddFolder={() => {}}
              onRemoveFolder={() => {}}
              onRenameFolder={() => {}}
            />
          )}

          {tab === "performance" && <PerformancePanel />}
          {tab === "finanz" && <FinanzMatrix />}
          {tab === "settings" && <SettingsPanel />}
          {tab === "notifications" && <AlertsPanel />}
        </div>

        {/* CONTACT LOCK BANNER — public view only */}
        {isPublicView && (
          <div className="px-4 pt-6 sm:px-6">
            <div className="relative overflow-hidden rounded-2xl border border-orange-400/30 bg-gradient-to-br from-orange-500/15 via-slate-900/40 to-slate-900/60 p-5 backdrop-blur-sm">
              <div className="flex items-start gap-4">
                <div className="grid size-12 shrink-0 place-items-center rounded-xl border border-orange-400/40 bg-orange-500/20 text-orange-200">
                  <Lock className="size-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-extrabold text-white">
                    <UiText source={"Anonymous lead until mutual interest"} /></h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">
                    <UiText source={"Leads stay anonymous while both sides review fit. The homeowner's phone, email, and address are unlocked"} />{" "}
                    <span className="font-semibold text-white">
                      <UiText source={"only when the project is directly awarded to you"} /></span>{" "}
                    <UiText source={"— in line with GDPR purpose limitation, client data is released for executing the awarded project, not for outreach or prospecting."} /></p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* GERMAN LEGAL COMPLIANCE — Impressum footer */}
        {isPublicView && (
          <div className="px-4 pb-6 pt-6 sm:px-6">
            <LegalImprintCard defaultCompany={profile.businessName} defaultName={fullName} />
          </div>
        )}
      </div>
    </main>
  );
}
