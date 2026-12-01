import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Registration guard: tells the sign-up form whether a VAT ID or commercial
 * register number already belongs to another account. Returns only a yes/no,
 * never whose account it is.
 */
export const checkCompanyTaken = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        vatId: z.string().max(20).optional(),
        register: z.string().max(80).optional(),
        excludeUserId: z.string().uuid().nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { normalizeVatId } = await import("./company-legal");
    const vat = normalizeVatId(data.vatId);
    const register = (data.register ?? "").trim();
    const checks: Array<["vat" | "register", string]> = [];
    if (vat.length >= 8) checks.push(["vat", vat]);
    if (register.length >= 4) checks.push(["register", register]);
    for (const [field, value] of checks) {
      let q = supabaseAdmin
        .from("profiles")
        .select("id")
        .ilike(`legal_info->>${field}`, value)
        .limit(1);
      if (data.excludeUserId) q = q.neq("id", data.excludeUserId);
      const { data: rows, error } = await q;
      if (error) {
        console.error("[company duplicate check]", error.message);
        return { taken: false as const, field: null };
      }
      if (rows && rows.length > 0) return { taken: true as const, field };
    }
    return { taken: false as const, field: null };
  });
