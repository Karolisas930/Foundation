import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { FileText, ShieldCheck, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ModalShell } from "./ModalShell";
import { StatusBadge } from "./StatusBadge";
import { DOC_KIND, loadLatestDoc, notifyBusinessSettingsChanged } from "./types";

export function UploadModal({
  open,
  onOpenChange,
  storageKey,
  title,
  subtitle,
  helper,
  accept,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  storageKey: string;
  title: string;
  subtitle: string;
  helper: string;
  accept: string;
}) {
  const kind = DOC_KIND[storageKey] ?? "other";
  const [existing, setExisting] = useState<Awaited<ReturnType<typeof loadLatestDoc>>>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setFile(null);
    void loadLatestDoc(kind).then(setExisting);
  }, [open, kind]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      if (!existing) toast.error("Select a file to upload");
      else onOpenChange(false);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File is over 10 MB");
      return;
    }
    setBusy(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Please sign in to upload documents");
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${u.user.id}/${kind}/${Date.now()}-${safe}`;
      const up = await supabase.storage.from("verifications").upload(path, file, { contentType: file.type });
      if (up.error) throw new Error(up.error.message);
      const { error } = await supabase.from("verification_documents").insert({
        owner_id: u.user.id,
        kind,
        file_name: file.name,
        mime: file.type || "application/octet-stream",
        size: file.size,
        media_key: path,
      });
      if (error) {
        await supabase.storage.from("verifications").remove([path]);
        throw new Error(error.message);
      }
      notifyBusinessSettingsChanged();
      toast.success("Document uploaded", { description: "We'll review it shortly." });
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!existing) return;
    const { error } = await supabase.from("verification_documents").delete().eq("id", existing.id);
    if (error) {
      toast.error("Could not remove document");
      return;
    }
    await supabase.storage.from("verifications").remove([existing.path]);
    setExisting(null);
    setFile(null);
    notifyBusinessSettingsChanged();
    toast.message("Document removed");
  }

  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      icon={ShieldCheck}
      title={title}
      subtitle={subtitle}
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        {existing && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.04] p-3">
            <div className="flex min-w-0 items-center gap-3">
              <FileText className="h-5 w-5 shrink-0 text-white/70" strokeWidth={1.5} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{existing.name}</p>
                <p className="text-[11px] text-white/50">
                  {(existing.size / 1024).toFixed(0)} KB · uploaded{" "}
                  {new Date(existing.uploadedAt).toLocaleDateString()}
                </p>
              </div>
            </div>
            <StatusBadge status={existing.status} />
          </div>
        )}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-white/15 bg-white/[0.02] px-4 py-8 text-center transition hover:border-orange-glow/50 hover:bg-white/[0.04]"
        >
          <UploadCloud className="h-8 w-8 text-white/60" strokeWidth={1.5} />
          <p className="text-sm font-semibold text-white">
            {file ? file.name : existing ? "Replace document" : "Tap to upload"}
          </p>
          <p className="text-[11px] text-white/50">{helper}</p>
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </button>

        <div className="flex items-center justify-between gap-2 pt-1">
          {existing ? (
            <Button
              type="button"
              variant="ghost"
              onClick={remove}
              className="text-white/60 hover:bg-white/10 hover:text-white"
            >
              Remove
            </Button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="text-white/70 hover:bg-white/10 hover:text-white"
            >
              Cancel
            </Button>
            <Button type="submit" variant="default" disabled={busy}>
              {busy ? "Uploading…" : file ? "Upload" : "Done"}
            </Button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}
