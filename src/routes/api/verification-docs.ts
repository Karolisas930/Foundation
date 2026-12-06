import { createFileRoute } from "@tanstack/react-router";
import { getR2 } from "@/lib/r2.server";
import { asCaller } from "@/lib/supabase-caller.server";
import { companyKey, safeName, verificationFolder } from "@/lib/storage-tree";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = /^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/;
const KINDS = ["meister", "meisterbrief", "handwerksrolle", "insurance", "handwerkskarte", "freistellung", "other"];

const fail = (msg: string, status: number) => Response.json({ error: msg }, { status });

/**
 * Private contractor verification documents (Meisterbrief, insurance, § 48b ...).
 * Files live in R2 under private/companies/<uid>/<verification|insurance|tax-exemptions>/ and are never served by the
 * public media route. Every call needs the user's Supabase access token.
 * POST multipart {file, kind, issuer?, issuedOn?} → stored row
 * GET ?ids=a,b → { links: { id: shortLivedUrl } } for rows the caller may read
 * DELETE ?id= → removes the caller's row and file
 */
export const Route = createFileRoute("/api/verification-docs")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const me = await asCaller(request);
        if (!me) return fail("Please sign in again.", 401);
        let key = "";
        try {
          const form = await request.formData();
          const file = form.get("file");
          const kind = String(form.get("kind") ?? "");
          if (!(file instanceof File)) return fail("file missing", 400);
          if (!KINDS.includes(kind)) return fail("unknown document type", 400);
          const type = file.type.split(";")[0];
          if (!ALLOWED.test(type)) return fail("Only PDF or photo files are accepted.", 415);
          if (file.size > MAX_BYTES) return fail("File larger than 10 MB.", 413);
          const { folder, sub } = verificationFolder(kind);
          key = companyKey(me.uid, folder, [...sub, `${Date.now()}_${safeName(file.name)}`]);
          await getR2().put(key, await file.arrayBuffer(), type);
          const issuer = String(form.get("issuer") ?? "").trim() || null;
          const issuedOn = String(form.get("issuedOn") ?? "").trim() || null;
          const { data, error } = await me.sb
            .from("verification_documents")
            .insert({ owner_id: me.uid, kind, file_name: file.name, mime: type, size: file.size, media_key: key, issuer, issued_on: issuedOn })
            .select("*")
            .single();
          if (error) throw new Error(error.message);
          return Response.json({ doc: data });
        } catch (e) {
          if (key) await getR2().remove(key).catch(() => {});
          const msg = e instanceof Error ? e.message : "upload failed";
          const notConfigured = msg.includes("not configured");
          console.error("[verification-docs] upload failed", e);
          return fail(notConfigured ? "Document storage is not set up yet." : "Upload failed — please try again.", notConfigured ? 503 : 502);
        }
      },
      GET: async ({ request }) => {
        const me = await asCaller(request);
        if (!me) return fail("Please sign in again.", 401);
        const ids = (new URL(request.url).searchParams.get("ids") ?? "").split(",").filter(Boolean).slice(0, 50);
        if (!ids.length) return Response.json({ links: {} });
        // RLS limits this to the caller's own rows (or all rows for admins).
        const { data, error } = await me.sb.from("verification_documents").select("id, media_key").in("id", ids);
        if (error) return fail("Could not load documents.", 500);
        const r2 = getR2();
        const links: Record<string, string> = {};
        for (const row of data ?? []) links[row.id] = await r2.signedUrl(row.media_key, 300);
        return Response.json({ links }, { headers: { "Cache-Control": "no-store" } });
      },
      DELETE: async ({ request }) => {
        const me = await asCaller(request);
        if (!me) return fail("Please sign in again.", 401);
        const id = new URL(request.url).searchParams.get("id") ?? "";
        const { data } = await me.sb.from("verification_documents").select("media_key").eq("id", id).eq("owner_id", me.uid).maybeSingle();
        if (!data) return fail("not found", 404);
        const { error } = await me.sb.from("verification_documents").delete().eq("id", id).eq("owner_id", me.uid);
        if (error) return fail("Could not remove document.", 500);
        if (String(data.media_key).startsWith("private/")) await getR2().remove(data.media_key).catch(() => {});
        return Response.json({ ok: true });
      },
    },
  },
});
