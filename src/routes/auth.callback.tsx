import { UiText, translateUi, useUiLanguage } from "@/i18n/ui";
/**
 * /auth/callback - the ONLY place email confirmation / magic links should
 * ever redirect to. Supabase needs a moment to turn the token in the URL
 * into an actual session; landing straight on a protected route (e.g.
 * /homeowner) races that process and the dashboard guard bounces the user
 * before the session exists. This page waits for the session, claims any
 * project the person posted as a guest before they had an account, then
 * routes to the right dashboard - no race, no flash-and-crash.
 *
 * Deliberately self-contained - no AuthLayout/TopBar here. TopBar renders
 * AppSideMenu the instant the user is signed in, and AppSideMenu calls
 * useDashboard(), which only works inside the /_dashboard route tree. On
 * this page the user becomes signed-in WHILE still on it (that is the
 * whole point), so using TopBar here crashes the page the moment the
 * session appears, before the redirect below even finishes.
 */
import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import {
  stampAccountTypeIfMissing,
  applyPendingProfileFieldsIfAny,
  syncContractorMetadataToProfile,
} from "@/lib/account-type";
import { claimPendingProjects } from "@/lib/pending-projects.functions";
import { acceptStaffInvite } from "@/lib/team-members.functions";
import { dashboardPathFor, readProfileRole } from "@/lib/account-role";
import { ResendConfirmationForm } from "@/features/auth/components/ResendConfirmationForm";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/auth/callback")({
  component: AuthCallbackPage,
});

const MAX_WAIT_MS = 15000;
const POLL_INTERVAL_MS = 300;

/**
 * Supabase reports a dead link by bouncing back with error details in the URL
 * hash (`#error=access_denied&error_code=otp_expired&...`) — occasionally in
 * the query string instead. Reading both means an expired link shows the
 * "request a new one" screen immediately instead of after a 15s spin.
 */
function readLinkError(): string | null {
  if (typeof window === "undefined") return null;
  const url = new URL(window.location.href);
  const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
  const code = hash.get("error_code") ?? url.searchParams.get("error_code");
  const err = hash.get("error") ?? url.searchParams.get("error");
  if (!code && !err) return null;
  const described =
    hash.get("error_description") ?? url.searchParams.get("error_description") ?? "";
  return described.replace(/\+/g, " ") || code || err;
}

function AuthCallbackPage() {
  useUiLanguage();
  const navigate = useNavigate();
  const [state, setState] = useState<"waiting" | "expired" | "password">("waiting");
  const [linkError, setLinkError] = useState<string | null>(null);
  // Where to go once the (optional) password step is done.
  const [target, setTarget] = useState("/homeowner");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const params = new URL(window.location.href).searchParams;
    const sectorParam = params.get("sector") as
      "homeowner" | "handyman" | "business" | "architect" | null;
    // `pw=1` means the person already chose a password when they signed up (or
    // came in through a social provider) — no reason to ask again.
    const alreadyHasPassword = params.get("pw") === "1";
    const isStaffInvite = params.get("type") === "staff_invite";
    const inviteOwner = params.get("owner") ?? undefined;

    async function routeToDashboard() {
      let dashboard = "/homeowner";
      try {
        const { data: userResponse } = await supabase.auth.getUser();
        const userId = userResponse.user?.id;

        if (!userId) {
          await navigate({ to: dashboard });
          return;
        }

        if (sectorParam) {
          try {
            await stampAccountTypeIfMissing(sectorParam);
          } catch {
            // non-fatal
          }
        }

        if (isStaffInvite) {
          try {
            await acceptStaffInvite({ data: { ownerId: inviteOwner } });
            dashboard = "/contractor/daily-log";
            toast.success("You've joined the team.");
          } catch (inviteErr) {
            console.error("[auth-callback] staff invite link failed", inviteErr);
            toast.error(
              inviteErr instanceof Error
                ? inviteErr.message
                : "We couldn't connect you to the team.",
            );
          }
          if (cancelled) return;
          const { data: u } = await supabase.auth.getUser();
          const meta = (u.user?.user_metadata ?? {}) as { has_password?: boolean };
          if (meta.has_password) {
            await navigate({ to: dashboard });
          } else {
            setTarget(dashboard);
            setState("password");
          }
          return;
        }

        await syncContractorMetadataToProfile();
        try {
          await applyPendingProfileFieldsIfAny();
        } catch {
          // non-fatal
        }

        try {
          // Move any project posted before sign-up into the new account.
          const claimed = await claimPendingProjects();
          console.info("[auth-callback] pending projects claimed", claimed);
        } catch (claimErr) {
          // Logged only: the dashboard retries on load and warns there if the
          // project is really missing (avoids false "Failed to fetch" toasts).
          console.error("[auth-callback] pending project claim failed", claimErr);
        }

        const { accountType } = await readProfileRole(userId);
        dashboard = dashboardPathFor(accountType);
      } catch {
        // fall through to homeowner default
      }

      if (cancelled) return;
      // Also trust the account itself: the `pw=1` flag can be lost in redirects.
      const { data: u } = await supabase.auth.getUser();
      const meta = (u.user?.user_metadata ?? {}) as { has_password?: boolean };
      if (alreadyHasPassword || meta.has_password) {
        await navigate({ to: dashboard });
        return;
      }
      // Confirmation click and "finish setting up" are the same moment: offer
      // the password here rather than on a second, separate visit.
      setTarget(dashboard);
      setState("password");
    }

    async function waitForSession() {
      const startedAt = Date.now();

      const { data: sub } = supabase.auth.onAuthStateChange(
        (_event: string, session: { user?: unknown } | null) => {
          if (cancelled) return;
          if (session?.user) {
            sub.subscription.unsubscribe();
            void routeToDashboard();
          }
        },
      );

      while (!cancelled && Date.now() - startedAt < MAX_WAIT_MS) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user) {
          sub.subscription.unsubscribe();
          await routeToDashboard();
          return;
        }
        await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
      }

      if (!cancelled) {
        sub.subscription.unsubscribe();
        setState("expired");
      }
    }

    const failure = readLinkError();
    if (failure) {
      setLinkError(failure);
      setState("expired");
      return () => {
        cancelled = true;
      };
    }

    void waitForSession();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const sectorSuffix =
    typeof window !== "undefined"
      ? (new URL(window.location.href).searchParams.get("sector") ?? "")
      : "";

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0f172a] px-4 text-slate-50">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center shadow-xl backdrop-blur-sm">
        {state === "expired" ? (
          <>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-white">
              <UiText source={"This link has expired"} />
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              {linkError
                ? translateUi(
                    "That confirmation link is no longer valid — they only last a short while.",
                  )
                : translateUi(
                    "We couldn't confirm your account with this link. It may have already been used or it timed out.",
                  )}
            </p>
            <ResendConfirmationForm
              redirectTo={
                typeof window !== "undefined"
                  ? `${window.location.origin}/auth/callback${sectorSuffix ? `?sector=${sectorSuffix}` : ""}`
                  : undefined
              }
            />
            <p className="mt-4 text-xs text-slate-400">
              <UiText source={"Already confirmed?"} />{" "}
              <Link to="/login" className="font-semibold text-orange-glow hover:underline">
                <UiText source={"Sign in instead"} />
              </Link>
            </p>
          </>
        ) : state === "password" ? (
          <form
            className="text-left"
            onSubmit={async (e) => {
              e.preventDefault();
              if (password.length < 8) {
                toast.error("Password must be at least 8 characters.");
                return;
              }
              setSaving(true);
              const { error } = await supabase.auth.updateUser({ password });
              setSaving(false);
              if (error && !/different from the old password/i.test(error.message)) {
                toast.error(error.message);
                return;
              }
              toast.success("Password saved.");
              await navigate({ to: target });
            }}
          >
            <h1 className="text-center font-display text-2xl font-extrabold tracking-tight text-white">
              <UiText source={"Welcome!"} />
            </h1>
            <p className="mt-2 text-center text-sm text-slate-300">
              <UiText
                source={
                  "Choose a password so you can sign in any time — optional, you can skip it."
                }
              />
            </p>
            <Input
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={translateUi("At least 8 characters")}
              className="mt-5 border-white/10 bg-white/5 text-white placeholder:text-slate-500"
            />
            <Button
              type="submit"
              disabled={saving || password.length < 8}
              className="mt-3 h-11 w-full rounded-xl bg-white font-bold text-slate-900 hover:bg-slate-100"
            >
              {saving ? translateUi("Saving…") : translateUi("Save password & continue")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => void navigate({ to: target })}
              className="mt-1 h-11 w-full rounded-xl font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <UiText source={"Skip for now"} />
            </Button>
          </form>
        ) : (
          <>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-white">
              <UiText source={"Confirming your account"} />
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              <UiText source={"Just a moment..."} />
            </p>
            <div className="mt-6 flex justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-orange-glow border-t-transparent" />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
