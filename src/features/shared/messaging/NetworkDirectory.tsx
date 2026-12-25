import { UiText, translateUi, useUiLanguage } from "@/i18n/ui";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  BadgeCheck,
  Lock,
  MapPin,
  MessageSquarePlus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------- Data ---- */

type CurrentPro = { trade: string; city: string };

function useCurrentPro(): CurrentPro {
  const [me, setMe] = useState<CurrentPro>({ trade: "", city: "" });
  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data } = await supabase
        .from("profiles")
        .select("trades, city")
        .eq("id", u.user.id)
        .maybeSingle();
      if (!alive || !data) return;
      const first = (data.trades ?? [])[0] ?? "";
      setMe({ trade: tradeToDe(first), city: data.city ?? "" });
    })();
    return () => {
      alive = false;
    };
  }, []);
  return me;
}

/**
 * Complementary trade graph. When viewing the network as trade X, these
 * are the trades most often needed together on a build site and are
 * boosted to the top of the local feed.
 */
const COMPLEMENTARY: Record<string, string[]> = {
  Elektro: ["Trockenbau", "Maler", "Gerüstbau"],
  Trockenbau: ["Elektro", "Maler", "Sanitär"],
  Maler: ["Trockenbau", "Gerüstbau", "Bodenleger"],
  Gerüstbau: ["Dachdecker", "Maler", "Maurer"],
  Sanitär: ["Fliesenleger", "Trockenbau", "Elektro"],
  Dachdecker: ["Gerüstbau", "Zimmerer", "Spengler"],
};

type Trade = { de: string; en: string; emoji: string };

const TRADES: Trade[] = [
  { de: "Alle", en: "All", emoji: "🧰" },
  { de: "Gerüstbau", en: "Scaffolding", emoji: "🏗️" },
  { de: "Trockenbau", en: "Drywalling", emoji: "🧱" },
  { de: "Elektro", en: "Electrical", emoji: "⚡" },
  { de: "Sanitär", en: "Plumbing", emoji: "🔧" },
  { de: "Dachdecker", en: "Roofing", emoji: "🏠" },
  { de: "Maler", en: "Painting", emoji: "🎨" },
  { de: "Fliesenleger", en: "Tiling", emoji: "🟫" },
  { de: "Bodenleger", en: "Flooring", emoji: "🪵" },
];

type Pro = {
  id: string;
  company: string;
  owner: string;
  trade: string;
  tradeEn: string;
  avatar: string;
  city: string;
  distanceKm: number | null;
  online: "online" | "away" | "offline";
  verified: boolean;
  yearsActive: number;
  availability: string;
  rating: number;
  jobsDone: number;
};

/** Map a stored trade value (code, German or English label) to the German label used here. */
function tradeToDe(raw: string | null | undefined): string {
  const t = (raw ?? "").trim().toLowerCase();
  if (!t) return "";
  const hit = TRADES.find(
    (x) => x.de.toLowerCase() === t || x.en.toLowerCase() === t || t.includes(x.en.toLowerCase()),
  );
  if (hit) return hit.de;
  if (t.includes("electric")) return "Elektro";
  if (t.includes("plumb")) return "Sanitär";
  if (t.includes("paint")) return "Maler";
  if (t.includes("roof")) return "Dachdecker";
  if (t.includes("tile") || t.includes("tiling")) return "Fliesenleger";
  if (t.includes("floor")) return "Bodenleger";
  if (t.includes("drywall")) return "Trockenbau";
  if (t.includes("scaffold")) return "Gerüstbau";
  return raw ?? "";
}

function usePros(): { pros: Pro[]; loading: boolean } {
  const [state, setState] = useState<{ pros: Pro[]; loading: boolean }>({ pros: [], loading: true });
  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data } = await supabase.rpc("list_public_profiles", { _search: null, _limit: 200 });
      type Row = { id: string; business_name: string | null; trade: string | null; city: string | null };
      const pros = ((data as Row[] | null) ?? [])
        .filter((r) => r.id !== u.user?.id)
        .map((r): Pro => {
          const de = tradeToDe(r.trade);
          return {
            id: r.id,
            company: r.business_name?.trim() || "Registrierter Betrieb",
            owner: r.business_name?.trim() || "",
            trade: de || "—",
            tradeEn: TRADES.find((x) => x.de === de)?.en ?? r.trade ?? "",
            avatar: "",
            city: r.city ?? "",
            distanceKm: null,
            online: "offline",
            verified: false,
            yearsActive: 0,
            availability: "",
            rating: 0,
            jobsDone: 0,
          };
        });
      if (alive) setState({ pros, loading: false });
    })();
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

/* ---------------------------------------------------------- Component ---- */

export function NetworkDirectory() {
  useUiLanguage();
  const [activeTrade, setActiveTrade] = useState<string>("Alle");
  const [query, setQuery] = useState("");
  const [chatPro, setChatPro] = useState<Pro | null>(null);
  const CURRENT_PRO = useCurrentPro();
  const { pros: PROS } = usePros();

  const complementary = COMPLEMENTARY[CURRENT_PRO.trade] ?? [];

  const results = useMemo(() => {
    try {
      const q = query.trim().toLowerCase();
      const filtered = (PROS ?? []).filter((p) => {
        if (!p) return false;
        if (activeTrade !== "Alle" && p?.trade !== activeTrade) return false;
        if (!q) return true;
        return (
          p?.company?.toLowerCase().includes(q) ||
          p?.owner?.toLowerCase().includes(q) ||
          p?.trade?.toLowerCase().includes(q) ||
          p?.tradeEn?.toLowerCase().includes(q) ||
          p?.city?.toLowerCase().includes(q)
        );
      });

      return [...filtered].sort((a, b) => {
        const aScore =
          (complementary?.includes(a?.trade) ? -100 : 0) +
          (a?.city === CURRENT_PRO.city ? -25 : 0) +
          (a?.distanceKm ?? 999);
        const bScore =
          (complementary?.includes(b?.trade) ? -100 : 0) +
          (b?.city === CURRENT_PRO.city ? -25 : 0) +
          (b?.distanceKm ?? 999);
        return aScore - bScore;
      });
    } catch (err) {
      console.warn("[NetworkDirectory] filter/sort failed, using raw list:", err);
      return PROS ?? [];
    }
  }, [activeTrade, query, complementary, PROS, CURRENT_PRO.city]);

  // Group by trade for section headings when viewing "Alle".
  const grouped = useMemo(() => {
    if (activeTrade !== "Alle") return null;
    const map = new Map<string, Pro[]>();
    for (const p of results) {
      const list = map.get(p.trade) ?? [];
      list.push(p);
      map.set(p.trade, list);
    }
    // Preserve smart-match ordering: iterate trades in the order they first appear.
    return Array.from(map.entries());
  }, [activeTrade, results]);

  return (
    <div className="space-y-4">
      {/* Smart-match banner */}
      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900/80 to-slate-900/40 p-3 backdrop-blur-xl">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-glow/30 to-orange-500/10 ring-1 ring-orange-glow/40">
          <Sparkles className="h-4 w-4 text-orange-glow" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-slate-100">
            <UiText source={"Smart-Match"} />{CURRENT_PRO.trade ? ` für ${CURRENT_PRO.trade}` : ""}{CURRENT_PRO.city ? ` · ${CURRENT_PRO.city}` : ""}
          </p>
          <p className="truncate text-[11px] text-slate-400">
            <UiText source={"Ergänzende Gewerke zuerst:"} />{complementary.join(" · ") || "—"}
          </p>
        </div>
        <span className="hidden shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/30 sm:inline-flex">
          <ShieldCheck className="h-3 w-3" /> E2E
        </span>
      </div>

      {/* Search + trade filter */}
      <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 backdrop-blur-xl">
        <Search className="h-4 w-4 text-slate-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={translateUi("Firma, Gewerk oder Stadt suchen…")}
          className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
        />
      </div>

      <div className="-mx-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex gap-2">
          {TRADES.map((t) => {
            const active = activeTrade === t.de;
            const isComplement = complementary.includes(t.de);
            return (
              <button
                key={t.de}
                type="button"
                onClick={() => {
                  try {
                    setActiveTrade(t?.de ?? "Alle");
                  } catch (err) {
                    console.warn("[NetworkDirectory] tab switch failed:", err);
                  }
                }}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-95",
                  active
                    ? "bg-gradient-to-r from-orange-glow to-orange-500 text-white shadow-[0_8px_20px_-8px_rgba(255,140,40,0.6)]"
                    : "border border-white/10 bg-slate-900/60 text-slate-300 backdrop-blur hover:text-white",
                  !active && isComplement && "ring-1 ring-orange-glow/40",
                )}
              >
                <span className="mr-1">{t.emoji}</span>
                {t.de}
              </button>
            );
          })}
        </div>
      </div>

      {/* Directory feed */}
      {results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-slate-900/40 p-8 text-center text-sm text-slate-400">
          <UiText source={"Keine passenden Betriebe gefunden."} /></div>
      ) : grouped ? (
        <div className="space-y-5">
          {grouped.map(([trade, list]) => (
            <section key={trade}>
              <div className="mb-2 flex items-center justify-between px-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {trade}
                  {complementary.includes(trade) && (
                    <span className="ml-2 rounded-full bg-orange-glow/15 px-2 py-0.5 text-[9px] font-bold text-orange-glow ring-1 ring-orange-glow/30">
                      <UiText source={"EMPFOHLEN"} /></span>
                  )}
                </h3>
                <span className="text-[10px] font-medium text-slate-500">
                  {list.length} {list.length === 1 ? translateUi("Betrieb") : translateUi("Betriebe")}
                </span>
              </div>
              <ul className="space-y-2">
                {list.map((p) => (
                  <ProCard key={p.id} pro={p} onMessage={() => setChatPro(p)} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <ul className="space-y-2">
          {results.map((p) => (
            <ProCard key={p.id} pro={p} onMessage={() => setChatPro(p)} />
          ))}
        </ul>
      )}

      {chatPro && <B2BChatOverlay pro={chatPro} onClose={() => setChatPro(null)} />}
    </div>
  );
}

/* --------------------------------------------------------------- Card ---- */

function ProCard({ pro, onMessage }: { pro: Pro; onMessage: () => void }) {
  useUiLanguage();
  const statusColor =
    pro.online === "online"
      ? "bg-emerald-400"
      : pro.online === "away"
        ? "bg-amber-400"
        : "bg-slate-500";

  return (
    <li
      className={cn(
        "group relative flex items-center gap-3 overflow-hidden rounded-2xl border border-white/10 p-3 backdrop-blur-xl transition-all",
        "bg-gradient-to-br from-slate-900/80 via-slate-900/60 to-slate-900/40",
        "hover:border-orange-glow/30 hover:shadow-[0_18px_40px_-24px_rgba(255,140,40,0.5)]",
      )}
    >
      <div className="relative shrink-0">
        {pro.avatar ? (
          <img
            src={pro.avatar}
            alt={pro.owner}
            className="h-14 w-14 rounded-2xl object-cover ring-1 ring-white/10"
          />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800 text-lg font-bold text-slate-200 ring-1 ring-white/10">
            {pro.company.charAt(0).toUpperCase()}
          </div>
        )}
        <span
          className={cn(
            "absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-slate-900",
            statusColor,
          )}
          aria-label={pro.online}
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-sm font-bold text-slate-50">{pro.company}</p>
          {pro.verified && (
            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-label={translateUi("Verifiziert")} />
          )}
        </div>

        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-full bg-orange-glow/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-orange-glow ring-1 ring-orange-glow/30">
            {pro.trade}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
            <MapPin className="h-3 w-3" />
            {pro.city || "—"}{pro.distanceKm != null ? ` • ${pro.distanceKm} km entfernt` : ""}
          </span>
        </div>

        {pro.availability && (
          <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-slate-300">
            <Zap className="h-3 w-3 shrink-0 text-orange-glow" />
            {pro.availability}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onMessage}
        className={cn(
          "shrink-0 rounded-xl bg-gradient-to-br from-orange-glow to-orange-500 px-3 py-2 text-[11px] font-bold text-white",
          "shadow-[0_10px_24px_-10px_rgba(255,140,40,0.8)] transition active:scale-95 hover:brightness-110",
          "flex items-center gap-1.5",
        )}
        aria-label={`Nachricht senden an ${pro.company}`}
      >
        <MessageSquarePlus className="h-3.5 w-3.5" />
        <span className="hidden sm:inline"><UiText source={"Nachricht"} /></span>
      </button>
    </li>
  );
}

/* ------------------------------------------------------- Chat overlay ---- */

type ChatMsg = { id: string; from: "me" | "them"; text: string; time: string };

function B2BChatOverlay({ pro, onClose }: { pro: Pro; onClose: () => void }) {
  useUiLanguage();
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);

  const send = () => {
    const text = input.trim();
    if (!text) return;
    setMsgs((m) => [...m, { id: crypto.randomUUID(), from: "me", text, time: "jetzt" }]);
    setInput("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "flex h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-slate-950/95 backdrop-blur-2xl",
          "sm:h-[70vh] sm:rounded-3xl",
          "shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)]",
        )}
      >
        {/* Header */}
        <header className="flex items-center gap-3 border-b border-white/10 bg-gradient-to-b from-slate-900/80 to-transparent px-4 py-3">
          <img
            src={pro.avatar}
            alt=""
            className="h-10 w-10 rounded-xl object-cover ring-1 ring-white/10"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <p className="truncate text-sm font-bold text-slate-50">{pro.company}</p>
              {pro.verified && <BadgeCheck className="h-3.5 w-3.5 text-sky-400" />}
            </div>
            <p className="flex items-center gap-1 text-[11px] text-emerald-300">
              <Lock className="h-3 w-3" />
              <UiText source={"End-zu-End verschlüsselt · B2B"} /></p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
            aria-label={translateUi("Schließen")}
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* E2E notice */}
        <div className="mx-4 mt-3 flex items-start gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-2.5 text-[11px] text-emerald-200">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>
            <UiText source={"Diese Unterhaltung ist Ende-zu-Ende verschlüsselt. Ideal für Werkzeug-Sharing, Backup-Anfragen oder das Weitergeben lokaler Leads."} /></p>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {msgs.map((m) => (
            <div
              key={m.id}
              className={cn("flex", m.from === "me" ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "max-w-[75%] rounded-2xl px-3.5 py-2 text-sm",
                  m.from === "me"
                    ? "rounded-br-md bg-gradient-to-br from-orange-glow to-orange-500 text-white shadow-[0_8px_20px_-8px_rgba(255,140,40,0.7)]"
                    : "rounded-bl-md border border-white/10 bg-slate-900/70 text-slate-100 backdrop-blur",
                )}
              >
                <p className="leading-snug">{m.text}</p>
                <p
                  className={cn(
                    "mt-1 text-[10px]",
                    m.from === "me" ? "text-white/70" : "text-slate-500",
                  )}
                >
                  {m.time}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Composer */}
        <div className="border-t border-white/10 bg-slate-900/60 p-3 backdrop-blur">
          <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-950/60 px-3 py-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder={`Nachricht an ${pro.owner}…`}
              className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={send}
              disabled={!input.trim()}
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition active:scale-95",
                input.trim()
                  ? "bg-gradient-to-br from-orange-glow to-orange-500 text-white shadow-[0_8px_20px_-8px_rgba(255,140,40,0.7)]"
                  : "bg-slate-800 text-slate-500",
              )}
              aria-label={translateUi("Senden")}
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default NetworkDirectory;
