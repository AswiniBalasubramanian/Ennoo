import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Question, Gift, Bell, GearSix, Fire, CaretLeft, PencilSimple, MapPin, CalendarBlank, CaretRight, Stack, Clock, CalendarCheck, Trophy, Sneaker, DownloadSimple, Info, CheckCircle, Ruler, Watch, ShieldCheck, SignOut, Check } from "@phosphor-icons/react";
import { StatusBar, Wordmark, type Route } from "../components";
import { Sheet } from "../sheet";
import { byId } from "../data";
import { RECORDS } from "../browse";
import { GEAR } from "../entryData";
import { achievementCount } from "./Achievements";
import { openPro } from "./Pro";
import { useMe, initials, useAddedGear, useDeleted, useRetired } from "../me";
import { goalPhoto, type Profile as P } from "./Onboarding";
import { homeStyles, cardSkin, grainUrl, onWhitePage, type HomeStyle } from "../homeStyle";

/*
  Profile: who you are, your lifetime numbers, what you do, how steady you have been,
  then your gear, your data and inviting friends. Settings and the Home style sit behind the gear icon.
*/

const fmt = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 1 });
const SHADES = ["var(--blue)", "#4F86FF", "#8FB2FF", "#C3D6FF", "#E2E8F2"];

/* A tiny Home: the page behind, the dark goal card on it, and a few lines standing in for what follows */
function HomeThumb({ look }: { look: HomeStyle }) {
  const skin = cardSkin[look];
  const photo = goalPhoto("run");
  const page = onWhitePage(look) ? "#fff" : "linear-gradient(180deg, #0A47EC 0%, #1A5BFF 40%, #A9C6FF 72%, #fff 92%)";
  return (
    <span aria-hidden style={{ display: "block", height: 112, borderRadius: 12, background: page, padding: "14px 7px 0", overflow: "hidden", border: "1px solid var(--line)" }}>
      <span style={{ position: "relative", display: "block", height: 62, borderRadius: 8, overflow: "hidden", isolation: "isolate", background: skin.base }}>
        {skin.photo && <img src={photo.src} alt="" style={{ position: "absolute", inset: 0, zIndex: skin.photoBlend ? -1 : -2, width: "100%", height: "100%", objectFit: "cover", objectPosition: photo.pos, filter: skin.photoFilter, mixBlendMode: skin.photoBlend?.mode, opacity: skin.photoBlend?.opacity ?? 1 }} />}
        <span style={{ position: "absolute", inset: 0, zIndex: skin.photoBlend ? -2 : -1, background: skin.overlay }} />
        {skin.grain && <span style={{ position: "absolute", inset: 0, zIndex: -1, backgroundImage: grainUrl, opacity: 0.05, mixBlendMode: "overlay" }} />}
        {skin.blobs?.map((b, i) => <span key={i} style={{ position: "absolute", zIndex: -1, width: b.w / 3.5, height: b.h / 3.5, left: b.left !== undefined ? b.left / 3.5 : undefined, right: b.right !== undefined ? b.right / 3.5 : undefined, top: b.top !== undefined ? b.top / 3.5 : undefined, bottom: b.bottom !== undefined ? b.bottom / 3.5 : undefined, borderRadius: "50%", background: b.color, opacity: b.opacity, filter: "blur(12px)" }} />)}
        <span style={{ position: "absolute", left: 7, top: 8, width: 26, height: 7, borderRadius: 2, background: "rgba(255,255,255,0.92)" }} />
        <span style={{ position: "absolute", left: 7, top: 19, width: 40, height: 3, borderRadius: 2, background: "rgba(255,255,255,0.55)" }} />
        <svg viewBox="0 0 60 20" style={{ position: "absolute", left: 7, right: 7, bottom: 7, width: "calc(100% - 14px)", height: 18 }}><path d="M0 18 C 20 17, 40 12, 60 2" fill="none" stroke="#fff" strokeWidth="1.6" strokeDasharray="0 3.4" strokeLinecap="round" /></svg>
      </span>
      <span style={{ display: "block", height: 4, width: "60%", marginTop: 8, borderRadius: 2, background: "#d5dbe6" }} />
      <span style={{ display: "block", height: 14, marginTop: 6, borderRadius: 4, background: "#fff", border: "1px solid var(--line)" }} />
    </span>
  );
}


export function Avatar({ name, photo, size = 92 }: { name: string; photo?: string; size?: number }) {
  return photo
    ? <img src={photo} alt="" style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flex: "none", boxShadow: "0 0 0 3px #fff, 0 4px 14px rgba(11,18,32,0.18)" }} />
    : <span aria-hidden style={{ width: size, height: size, borderRadius: "50%", flex: "none", background: "linear-gradient(140deg, #1D5BFF, #0038B8)", color: "#fff", display: "grid", placeItems: "center", fontSize: size * 0.34, fontWeight: 700, boxShadow: "0 0 0 3px #fff, 0 4px 14px rgba(11,18,32,0.18)" }}>{initials(name)}</span>;
}

/* every record as a spreadsheet the member can keep */
function exportCsv() {
  const head = ["Date", "Time", "Activity", "Title", "Distance (km)", "Duration (min)", "Elevation (m)", "Place", "Steps", "Skips", "Weight (kg)", "Tags", "Note"];
  const q = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = RECORDS.map((r) => [r.date.toLocaleDateString("en-CA"), r.date.toTimeString().slice(0, 5), byId(r.activity).name, r.title, r.km ?? "", r.min, r.elev || "", r.place, r.steps ?? "", r.skips ?? "", r.kg ?? "", r.tags.join("; "), r.note ?? ""].map(q).join(","));
  const url = URL.createObjectURL(new Blob([[head.map(q).join(","), ...rows].join("\n")], { type: "text/csv" }));
  const a = document.createElement("a"); a.href = url; a.download = "ennoo-records.csv"; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}


/* ---------- Consistency: one square a day, Monday on top, a week a column ---------- */
const WEEKS = 15;
const HEAT = ["#E3E9F4", "#BFD2FF", "#86ABFF", "#3B74FF", "#0040C1"];
const dayKey = (d: Date) => d.toDateString();
const md = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
function Consistency() {
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<Date | null>(null);
  const { byDay, pb, count, best, current, earliest } = useMemo(() => {
    const byDay = new Map<string, number>();
    const pb = new Set<string>(), count = new Map<string, number>();
    RECORDS.forEach((r) => { const k = dayKey(r.date); byDay.set(k, (byDay.get(k) ?? 0) + r.min); count.set(k, (count.get(k) ?? 0) + 1); if (r.marks.includes("Personal best")) pb.add(k); });
    // streaks: days in a row with something logged
    const days = [...byDay.keys()].map((k) => new Date(k).getTime()).sort((a, b) => a - b);
    let best = 0, run = 0, prev = 0;
    days.forEach((t) => { run = prev && t - prev <= 864e5 * 1.5 ? run + 1 : 1; best = Math.max(best, run); prev = t; });
    const today = new Date(); today.setHours(0, 0, 0, 0);
    let current = 0;
    for (let d = new Date(today); byDay.has(dayKey(d)) || (current === 0 && d.getTime() === today.getTime()); d.setDate(d.getDate() - 1)) { if (byDay.has(dayKey(d))) current++; }
    return { byDay, pb, count, best, current, earliest: new Date(days[0] ?? Date.now()) };
  }, []);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const monday = new Date(today); monday.setDate(today.getDate() - ((today.getDay() + 6) % 7) - page * WEEKS * 7);
  const start = new Date(monday); start.setDate(monday.getDate() - (WEEKS - 1) * 7);
  const lastShown = new Date(monday); lastShown.setDate(monday.getDate() + 6);
  const end = lastShown > today ? today : lastShown;
  // the shade is minutes active that day; a personal-best day counts as the deepest
  const level = (min: number, best?: boolean) => (min <= 0 ? 0 : best || min >= 120 ? 4 : min < 30 ? 1 : min < 60 ? 2 : 3);
  const cols = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + d);
    return { day, v: day > today ? -1 : level(byDay.get(dayKey(day)) ?? 0, pb.has(dayKey(day))) };
  }));
  const active = cols.flat().filter((c) => c.v > 0).length;
  const canBack = start > earliest, canNext = page > 0;
  const nav = (on: boolean, l: string, I: typeof CaretRight, n: number) => (
    <button type="button" aria-label={l} disabled={!on} onClick={() => { setPage(page + n); setSel(null); }}
      style={{ width: 38, height: 38, borderRadius: "50%", display: "grid", placeItems: "center", background: "#fff", border: "1px solid var(--line)", color: "var(--ink)", opacity: on ? 1 : 0.35, flex: "none" }}><I size={16} weight="bold" /></button>
  );
  const tile = { background: "#fff", borderRadius: "var(--r-card)", border: "1px solid var(--line)", padding: "14px 16px" } as const;
  return (
    <>
      <div style={{ background: "linear-gradient(180deg, #F3F7FF 0%, #FFFFFF 100%)", borderRadius: "var(--r-card)", border: "1px solid var(--line)", padding: "16px 14px 14px" }}>
        <motion.div key={page} initial={{ opacity: 0, x: page ? -12 : 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}
          role="img" aria-label={`${active} active days from ${md(start)} to ${md(end)}`}
          style={{ display: "grid", gridTemplateColumns: `14px repeat(${WEEKS}, minmax(0, 1fr))`, gap: 4, alignItems: "center" }}>
          {["M", "T", "W", "T", "F", "S", "S"].map((l, i) => <span key={i} aria-hidden style={{ gridColumn: 1, gridRow: i + 1, fontSize: 10.5, fontWeight: 650, color: "var(--gray)" }}>{l}</span>)}
          {cols.map((w, i) => w.map((c, j) => (
            <button key={`${i}-${j}`} type="button" disabled={c.v < 0} onClick={() => setSel(sel && dayKey(sel) === dayKey(c.day) ? null : c.day)} aria-label={`${c.day.toDateString()}, ${byDay.get(dayKey(c.day)) ?? 0} minutes`}
              style={{ gridColumn: i + 2, gridRow: j + 1, aspectRatio: "1", padding: 0, borderRadius: 4, background: c.v < 0 ? "transparent" : HEAT[c.v], boxShadow: c.v < 0 ? "inset 0 0 0 1px #E3E9F4" : sel && dayKey(sel) === dayKey(c.day) ? "0 0 0 2px #fff, 0 0 0 3.5px var(--ink)" : "none" }} />
          )))}
        </motion.div>
        {/* the key in words: how long you were active that day */}
        <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: "#98A2B3" }}>Darker = more time active that day</p>
          <ul aria-label="Key" style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "grid", gridTemplateColumns: "1fr 1fr", rowGap: 6, columnGap: 10 }}>
            {["Rest day", "Under 30 min", "30 to 60 min", "1 to 2 hours", "Over 2 hours"].map((l, i) => (
              <li key={l} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, color: "#98A2B3" }}>
                <span aria-hidden style={{ width: 13, height: 13, borderRadius: 3.5, background: HEAT[i], flex: "none" }} />{l}
              </li>
            ))}
          </ul>
        </div>
        {/* tap a day to read it */}
        <p role="status" className="cap" style={{ marginTop: 10, fontSize: 12.5, textAlign: "center", minHeight: 18, color: sel ? "var(--ink)" : "#98A2B3" }}>
          {sel ? (() => { const k = dayKey(sel), m = byDay.get(k) ?? 0, n = count.get(k) ?? 0; return <><b>{sel.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</b>{" · "}{m ? `${m} min active, ${n} ${n === 1 ? "record" : "records"}${pb.has(k) ? ", personal best" : ""}` : "Rest day"}</>; })() : "Tap a day to see how long you were active. The darkest blue also marks a personal best."}
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
          {nav(canBack, "Earlier weeks", CaretLeft, 1)}
          <span className="num" style={{ flex: 1, textAlign: "center", fontSize: 14, fontWeight: 600, letterSpacing: 0 }} aria-live="polite">{md(start)} – {md(end)}</span>
          {nav(canNext, "Later weeks", CaretRight, -1)}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8 }}>
        <div style={tile}>
          <span className="cap" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "var(--ink)" }}><Fire size={16} weight="fill" color="#F79009" aria-hidden />Streak</span>
          <b className="num" style={{ display: "block", fontSize: 20, marginTop: 6, letterSpacing: 0 }}>{current} {current === 1 ? "day" : "days"}</b>
          <span className="cap">Your longest: {best} {best === 1 ? "day" : "days"}</span>
        </div>
        <div style={tile}>
          <span className="cap" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "var(--ink)" }}><CalendarCheck size={16} weight="fill" color="var(--blue)" aria-hidden />Active days</span>
          <b className="num" style={{ display: "block", fontSize: 20, marginTop: 6, letterSpacing: 0 }}>{active}</b>
          <span className="cap">In these {WEEKS} weeks</span>
        </div>
      </div>
    </>
  );
}

export default function Profile({ go, homeStyle = "blue", onHomeStyle }: { go: (r: Route) => void; profile: P | null; homeStyle?: HomeStyle; onHomeStyle?: (s: HomeStyle) => void }) {
  const me = useMe();
  const [sheet, setSheet] = useState<"settings" | "about" | "bell" | null>(null);
  const [note, setNote] = useState("");
  const added = useAddedGear(), deleted = useDeleted(), retired = useRetired();
  const gearCount = [...GEAR, ...added].filter((g) => !deleted.includes(g.id) && !retired.includes(g.id)).length + 1;
  const tell = (t: string) => { setNote(t); setTimeout(() => setNote(""), 2000); };

  const life = useMemo(() => ({
    records: RECORDS.length,
    hours: Math.round(RECORDS.reduce((n, r) => n + r.min, 0) / 60),
    days: new Set(RECORDS.map((r) => r.date.toDateString())).size,
    pbs: RECORDS.filter((r) => r.marks.includes("Personal best")).length,
  }), []);
  // what you do: share of records by sport, the top four and the rest
  const mix = useMemo(() => {
    const n = new Map<string, number>();
    RECORDS.forEach((r) => n.set(r.activity, (n.get(r.activity) ?? 0) + 1));
    const top = [...n.entries()].sort((a, b) => b[1] - a[1]);
    const pct = (c: number) => Math.round((c / RECORDS.length) * 100);
    const four = top.slice(0, 4).map(([a, c]) => ({ name: byId(a).name, pct: pct(c) }));
    return [...four, { name: "Others", pct: 100 - four.reduce((s, x) => s + x.pct, 0) }];
  }, []);
  const rows: [typeof Trophy, string, string, () => void][] = [
    [Trophy, "Achievements", `${achievementCount} goals completed`, () => go("achievements")],
    [Sneaker, "My gear", `${gearCount} gear items`, () => go("mygear")],
    [DownloadSimple, "Export data", "Your records as a spreadsheet", () => { exportCsv(); tell("Your records are downloading."); }],
    [Question, "Help and feedback", "Questions, ideas and problems", () => go("help")],
    [Info, "About Ennoo", "App version, terms and privacy", () => setSheet("about")],
  ];
  const settings = [
    { I: Ruler, l: "Units", v: "Kilometres" },
    { I: Watch, l: "Connected devices", v: "Garmin Forerunner 265" },
    { I: ShieldCheck, l: "Privacy", v: "Followers only" },
    { I: Bell, l: "Reminders", v: "Mon, Wed, Fri, Sat" },
  ];
  const card = { background: "#fff", borderRadius: "var(--r-card)", border: "1px solid var(--line)" } as const;
  const invite = async () => {
    const text = "Join me on Ennoo, a simple way to track every activity.";
    try { if (navigator.share) { await navigator.share({ title: "Ennoo", text, url: location.origin }); return; } await navigator.clipboard.writeText(`${text} ${location.origin}`); tell("Invite link copied."); } catch { /* closed */ }
  };

  return (
    <>
    <div className="body">
      <StatusBar />
      <header className="pad" style={{ paddingTop: 54, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Wordmark width={92} />
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="icon-btn" aria-label="Notifications, 2 new" onClick={() => setSheet("bell")} style={{ position: "relative" }}><Bell size={21} /><span aria-hidden style={{ position: "absolute", top: 9, right: 10, width: 8, height: 8, borderRadius: "50%", background: "var(--blue)", border: "2px solid #fff" }} /></button>
          <button type="button" className="icon-btn" aria-label="Settings" onClick={() => setSheet("settings")}><GearSix size={21} /></button>
        </div>
      </header>

      <div className="pad" style={{ paddingBottom: 120 }}>
        {/* who you are */}
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 18 }}>
          <Avatar name={me.name} photo={me.photo} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <h1 style={{ fontSize: 23, fontWeight: 750, letterSpacing: "-0.02em", lineHeight: 1.15 }}>{me.name}</h1>
              <button type="button" aria-label="Edit profile" onClick={() => go("editprofile")} style={{ width: 32, height: 32, borderRadius: "50%", background: "var(--blue-50)", color: "var(--blue)", display: "grid", placeItems: "center", flex: "none" }}><PencilSimple size={16} weight="bold" /></button>
            </div>
            {me.location && <p className="meta" style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 6, fontSize: 14 }}><MapPin size={15} aria-hidden />{me.location.replace(/, India$/, "")}</p>}
            <p className="meta" style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 3, fontSize: 14 }}><CalendarBlank size={15} aria-hidden />On Ennoo since {me.since}</p>
          </div>
        </div>
        {me.bio && <p style={{ marginTop: 14, fontSize: 15, fontStyle: "italic", paddingLeft: 12, borderLeft: "3px solid var(--blue)" }}>{me.bio}</p>}

        {/* membership: a midnight card, lit from one corner, with the Pro mark */}
        <button type="button" onClick={() => { openPro("profile"); go("pro"); }} aria-label="Ennoo Pro, annual plan, active. Manage"
          style={{ position: "relative", overflow: "hidden", isolation: "isolate", display: "flex", alignItems: "center", gap: 14, width: "100%", marginTop: 18, padding: "16px 14px 16px 16px", borderRadius: "var(--r-card)", color: "#fff", textAlign: "left",
            background: "linear-gradient(135deg, #0A1B4D 0%, #061235 55%, #040B24 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14), inset 0 0 0 1px rgba(122,162,255,0.18), 0 14px 28px -16px rgba(4,11,36,0.75)" }}>
          <span aria-hidden style={{ position: "absolute", zIndex: -1, right: -40, top: -60, width: 190, height: 190, borderRadius: "50%", background: "radial-gradient(circle, rgba(46,110,255,0.75) 0%, rgba(46,110,255,0) 68%)" }} />
          <span aria-hidden style={{ position: "absolute", zIndex: -1, left: -30, bottom: -70, width: 160, height: 160, borderRadius: "50%", background: "radial-gradient(circle, rgba(47,212,236,0.28) 0%, rgba(47,212,236,0) 70%)" }} />
          <span style={{ width: 52, height: 52, borderRadius: 16, flex: "none", display: "grid", placeItems: "center", background: "linear-gradient(160deg, rgba(255,255,255,0.22), rgba(255,255,255,0.06))", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35), inset 0 0 0 1px rgba(255,255,255,0.12)" }}>
            <img src="/img/pro-mark-3d.svg" alt="" style={{ width: 38, filter: "brightness(0) invert(1) drop-shadow(0 2px 4px rgba(0,0,0,0.35))" }} />
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <b style={{ fontSize: 17, letterSpacing: "-0.01em" }}>Ennoo Pro</b>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "2px 8px", borderRadius: 999, background: "rgba(62,226,154,0.16)", color: "#7CF0BE", fontSize: 11.5, fontWeight: 650 }}><span aria-hidden style={{ width: 6, height: 6, borderRadius: "50%", background: "#3EE29A" }} />Active</span>
            </span>
            <span style={{ display: "block", fontSize: 13, color: "rgba(255,255,255,0.78)", marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Annual · Renews Mar 2027</span>
          </span>
          <span style={{ width: 34, height: 34, borderRadius: "50%", flex: "none", display: "grid", placeItems: "center", background: "rgba(255,255,255,0.12)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.16)" }}><CaretRight size={16} weight="bold" /></span>
        </button>

        {/* lifetime */}
        <div className="sec"><h2 className="h2">Lifetime journey</h2><span className="cap">All time</span></div>
        <div style={{ ...card, padding: "16px 8px", display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
          {([[Stack, fmt(life.records), "Records"], [Clock, `${fmt(life.hours)} h`, "Duration"], [CalendarCheck, fmt(life.days), "Active days"]] as const).map(([I, v, l], i) => (
            <div key={l} style={{ display: "grid", justifyItems: "center", gap: 2, borderLeft: i ? "1px solid var(--line)" : "none" }}>
              <I size={22} color="var(--blue)" aria-hidden />
              <b className="num" style={{ fontSize: 22, letterSpacing: "-0.01em", marginTop: 4 }}>{v}</b>
              <span className="cap">{l}</span>
            </div>
          ))}
        </div>

        {/* what you do */}
        <div className="sec"><h2 className="h2">What you do</h2><span className="cap">All time</span></div>
        <div style={{ ...card, padding: 16 }}>
          <div style={{ display: "flex", height: 12, borderRadius: 6, overflow: "hidden", gap: 2 }} aria-hidden>
            {mix.map((m, i) => <motion.span key={m.name} initial={{ flexGrow: 0 }} animate={{ flexGrow: m.pct }} transition={{ delay: 0.1 + i * 0.06, duration: 0.8, ease: [0.16, 1, 0.3, 1] }} style={{ flexBasis: 0, background: SHADES[i] }} />)}
          </div>
          <div style={{ display: "grid", rowGap: 9, marginTop: 14 }}>
            {mix.map((m, i) => (
              <span key={m.name} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14.5 }}>
                <span aria-hidden style={{ width: 10, height: 10, borderRadius: "50%", background: SHADES[i], boxShadow: i === 4 ? "inset 0 0 0 1px #C9D0DC" : "none" }} />{m.name}
                <span className="num" style={{ marginLeft: "auto", fontWeight: 600, letterSpacing: 0 }}>{m.pct}%</span>
              </span>
            ))}
          </div>
        </div>

        {/* consistency: a heat map of days, paged back through time */}
        <div className="sec"><h2 className="h2">Consistency</h2><span className="cap">{WEEKS} weeks at a time</span></div>
        <Consistency />

        {/* gear, data, about */}
        <div style={{ display: "grid", gap: 8, marginTop: 32 }}>
          {rows.map(([I, l, sub, act]) => (
            <button key={l} type="button" onClick={act} style={{ ...card, display: "flex", alignItems: "center", gap: 14, padding: "12px 14px", textAlign: "left" }}>
              <span style={{ width: 44, height: 44, borderRadius: 13, background: "var(--blue-50)", color: "var(--blue)", display: "grid", placeItems: "center", flex: "none" }}><I size={23} /></span>
              <span style={{ flex: 1, minWidth: 0 }}><b style={{ display: "block", fontSize: 15.5 }}>{l}</b><span className="cap" style={{ fontSize: 13 }}>{sub}</span></span>
              <CaretRight size={16} color="var(--gray-2)" aria-hidden />
            </button>
          ))}
        </div>
        <p role="status" style={{ minHeight: 18, marginTop: 8, textAlign: "center", fontSize: 13, fontWeight: 600, color: "var(--blue)" }}>{note}</p>

        {/* invite: the reward on top, friends and progress underneath */}
        <div style={{ marginTop: 4, padding: 16, borderRadius: "var(--r-card)", background: "linear-gradient(135deg, #EEF3FF 0%, #F8FAFF 70%)", border: "1px solid #D6E3FF" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ position: "relative", width: 42, height: 42, flex: "none" }}>
              <motion.span aria-hidden animate={{ scale: [1, 1.35], opacity: [0.4, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }} style={{ position: "absolute", inset: 0, borderRadius: 13, background: "var(--blue)" }} />
              <span style={{ position: "absolute", inset: 0, borderRadius: 13, background: "linear-gradient(150deg, #2A6BFF, #0040C1)", color: "#fff", display: "grid", placeItems: "center" }}><Gift size={21} weight="fill" /></span>
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <b style={{ display: "block", fontSize: 15.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Get 30 days of Pro free</b>
              <span className="cap" style={{ display: "block", fontSize: 13 }}>1 more friend to go</span>
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 14, paddingTop: 12, borderTop: "1px solid #D9E4FB" }}>
            <span aria-hidden style={{ display: "flex", flex: "none" }}>
              {[["M", "#F97066"], ["K", "#2E90FA"]].map(([l, c], i) => <span key={l} style={{ width: 30, height: 30, borderRadius: "50%", marginLeft: i ? -8 : 0, background: c, color: "#fff", fontSize: 12.5, fontWeight: 700, display: "grid", placeItems: "center", boxShadow: "0 0 0 2px #F1F5FF" }}>{l}</span>)}
              <span style={{ width: 30, height: 30, borderRadius: "50%", marginLeft: -8, background: "#fff", color: "var(--blue)", fontSize: 16, fontWeight: 600, display: "grid", placeItems: "center", boxShadow: "0 0 0 2px #F1F5FF", border: "1.5px dashed #8FB0FF" }}>+</span>
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span aria-hidden style={{ display: "flex", gap: 3 }}>{[1, 1, 0].map((on, i) => <span key={i} style={{ flex: 1, height: 5, borderRadius: 3, background: on ? "var(--blue)" : "#CCDAFB" }} />)}</span>
              <span className="cap num" style={{ display: "block", marginTop: 5, fontSize: 12, letterSpacing: 0 }}>2 of 3 joined</span>
            </span>
            <button type="button" onClick={invite} style={{ flex: "none", height: 36, padding: "0 16px", borderRadius: 999, background: "var(--blue)", color: "#fff", fontSize: 13.5, fontWeight: 650 }}>Invite</button>
          </div>
        </div>
        {/* how it works, in three short steps (a real sequence, so numbered) */}
        <ol style={{ listStyle: "none", padding: "0 4px", margin: "10px 0 0", display: "grid", gap: 6 }}>
          {["Share your invite link with a friend", "They join Ennoo Pro", "After 3 friends join, you get 30 days free"].map((t, i) => (
            <li key={t} className="cap" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
              <span className="num" aria-hidden style={{ width: 18, height: 18, borderRadius: "50%", flex: "none", display: "grid", placeItems: "center", background: i < 2 ? "var(--blue-50)" : "#F2F4F7", color: i < 2 ? "var(--blue)" : "var(--gray)", fontSize: 10.5, fontWeight: 700 }}>{i + 1}</span>{t}
            </li>
          ))}
        </ol>
      </div>
    </div>

    <AnimatePresence>
      {sheet === "settings" && (
        <Sheet key="settings" id="settings" title="Settings" onClose={() => setSheet(null)} expandable>
          <h3 id="home-style" style={{ fontSize: 15.5, fontWeight: 700, margin: "10px 0 10px" }}>Home style</h3>
          <div role="radiogroup" aria-labelledby="home-style" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
            {homeStyles.map((h) => {
              const on = h.id === homeStyle;
              return (
                <button key={h.id} role="radio" aria-checked={on} onClick={() => onHomeStyle?.(h.id)} className="card"
                  style={{ position: "relative", padding: 8, textAlign: "left", borderColor: on ? "var(--blue)" : "var(--line)", boxShadow: on ? "0 0 0 1px var(--blue)" : "none" }}>
                  <HomeThumb look={h.id} />
                  <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8, padding: "0 2px" }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{h.name}</span>
                    {on && <CheckCircle size={18} weight="fill" color="var(--blue)" />}
                  </span>
                </button>
              );
            })}
          </div>
          <div style={{ marginTop: 18 }}>
            {settings.map(({ I, l, v }, i) => (
              <div key={l} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
                <I size={20} color="var(--gray)" aria-hidden /><span style={{ flex: 1, fontSize: 15 }}>{l}</span><span className="cap" style={{ fontSize: 13 }}>{v}</span>
              </div>
            ))}
          </div>
          <button className="btn btn-soft" style={{ width: "100%", margin: "12px 0 8px" }} onClick={() => go("welcome")}><SignOut size={18} />Sign out</button>
        </Sheet>
      )}
      {sheet === "about" && (
        <Sheet key="about" id="about" title="About Ennoo" onClose={() => setSheet(null)}>
          <p className="meta" style={{ marginTop: 10, lineHeight: 1.5 }}>Version 1.0 (prototype). Ennoo keeps every activity you log, from runs to weigh-ins, and shows how you are doing over time.</p>
          <div style={{ marginTop: 14 }}>
            {["Terms of service", "Privacy policy", "Open-source licences"].map((l, i) => <div key={l} style={{ display: "flex", alignItems: "center", padding: "14px 0", borderTop: i ? "1px solid var(--line)" : "none" }}><span style={{ flex: 1, fontSize: 15 }}>{l}</span><CaretRight size={15} color="var(--gray-2)" aria-hidden /></div>)}
          </div>
        </Sheet>
      )}
      {sheet === "bell" && (
        <Sheet key="bell" id="bell" title="Notifications" onClose={() => setSheet(null)}>
          {[["Plan for Thursday", "Easy run, 6 km at Adyar river loop."], ["Shoes nearly worn", "PUMA Nitro White is at 92% of 700 km."]].map(([t, b], i) => (
            <div key={t} style={{ display: "flex", gap: 12, padding: "14px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
              <span style={{ width: 36, height: 36, borderRadius: 11, background: "var(--blue-50)", color: "var(--blue)", display: "grid", placeItems: "center", flex: "none" }}>{i ? <Sneaker size={19} /> : <Check size={19} />}</span>
              <span><b style={{ display: "block", fontSize: 15 }}>{t}</b><span className="meta" style={{ fontSize: 13.5 }}>{b}</span></span>
            </div>
          ))}
        </Sheet>
      )}
    </AnimatePresence>
    </>
  );
}
