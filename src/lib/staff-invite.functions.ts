/** Sends a real sign-in invitation email to a newly invited staff member. */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const sendStaffInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ email: z.string().email().max(255), name: z.string().max(120), origin: z.string().url() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const redirectTo = `${data.origin}/auth/callback?type=staff_invite`;
    const { error } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
      redirectTo,
      data: { full_name: data.name, invited_by: context.userId, account_type: "staff" },
    });
    if (!error) return { sent: true as const, existing: false };
    if (/already|registered|exists/i.test(error.message)) {
      // Existing account: send a sign-in link instead.
      const { error: otpErr } = await supabaseAdmin.auth.signInWithOtp({
        email: data.email,
        options: { emailRedirectTo: redirectTo, shouldCreateUser: false },
      });
      if (!otpErr) return { sent: true as const, existing: true };
      console.error("[staff-invite] otp failed", otpErr.message);
    } else console.error("[staff-invite] invite failed", error.message);
    return { sent: false as const, existing: false, error: "The invitation email could not be sent." };
  });
