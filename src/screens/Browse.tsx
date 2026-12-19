import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, MagnifyingGlass, CaretRight, CaretDown, CaretUp, MapPin, CalendarBlank, Images, VideoCamera, ListBullets, ImageSquare, Clock, Mountains, ArrowsDownUp, Play, X, DownloadSimple, ShareNetwork, ArrowUpRight, Footprints, Scales, ChartBar } from "@phosphor-icons/react";
import { StatusBar, SportIcon, type Route } from "../components";
import { byId } from "../data";
import { goalPhoto } from "./Onboarding";
import { RECORDS, CATS, catOf, itemsOf, itemFor, matches, openItem, browseAt, AMETRICS, counts, valueOf, type AMetric, type CatId, type Item, type Rec } from "../browse";

/* ---------- shared bits ---------- */
const BLUE = "var(--blue)";
const fmtN = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 1 });
const plural = (n: number, one: string, many = `${one}s`) => `${fmtN(n)} ${n === 1 ? one : many}`;
const records = (n: number) => plural(n, "record");
const tile = { border: "1px solid var(--line)", borderRadius: 16, background: "#fff" } as const;

/* an item's picture: a photo, a sport icon, a person's initial, a mood face or an icon */
export function ItemVisual({ it, size = 44, round }: { it: Item; size?: number; round?: boolean }) {
  const box = { width: size, height: size, flex: "none", borderRadius: round ? "50%" : Math.round(size * 0.28), display: "grid", placeItems: "center", overflow: "hidden" } as const;
  if (it.img) return <span style={{ ...box, background: "var(--bg)" }}><img src={it.img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /></span>;
  if (it.feelImg) return <span style={{ ...box, background: "#FFF7E0", borderRadius: "50%" }}><img src={it.feelImg} alt="" style={{ width: size * 0.72, height: size * 0.72 }} /></span>;
  if (it.initial) return <span style={{ ...box, borderRadius: "50%", background: "var(--blue-50)", color: BLUE, fontWeight: 700, fontSize: size * 0.42 }}>{it.initial}</span>;
  if (it.sport) return <span style={{ ...box, background: "var(--blue-50)" }}><SportIcon Icon={byId(it.sport).Icon} size={size * 0.55} /></span>;
  const I = it.Icon!;
  return <span style={{ ...box, background: "var(--blue-50)", color: BLUE }}><I size={size * 0.5} /></span>;
}

function TopBar({ title, sub, onBack }: { title: React.ReactNode; sub?: React.ReactNode; onBack: () => void }) {
  return (
    <header className="pad" style={{ paddingTop: 52, paddingBottom: 6, display: "grid", gridTemplateColumns: "44px 1fr 44px", alignItems: "center", gap: 8 }}>
      <button className="icon-btn" aria-label="Back" onClick={onBack} style={{ width: 44, height: 44 }}><ArrowLeft size={20} /></button>
      <div style={{ textAlign: "center", minWidth: 0 }}>
        <h1 style={{ fontSize: 19, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</h1>
        {sub && <p className="cap" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 4, marginTop: 1 }}>{sub}</p>}
      </div>
      <span />
    </header>
  );
}

/* a native select dressed as a pill, so it works with keyboards and screen readers */
function Picker<T extends string>({ value, options, onChange, label, Icon, wide }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string; Icon?: typeof CaretDown; wide?: boolean }) {
  return (
    <label style={{ position: "relative", display: "flex", alignItems: "center", height: wide ? 46 : 36, flex: wide ? 1 : "none", minWidth: 0,
      borderRadius: wide ? 14 : 999, border: "1px solid var(--line)", background: wide ? "#F7F9FC" : "var(--blue-50)", color: wide ? "var(--ink)" : BLUE }}>
      {Icon && <Icon size={wide ? 18 : 15} style={{ position: "absolute", left: wide ? 14 : 12, pointerEvents: "none" }} aria-hidden />}
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}
        style={{ appearance: "none", WebkitAppearance: "none", border: 0, background: "transparent", color: "inherit", font: "inherit", fontSize: wide ? 15 : 13, fontWeight: 600,
          height: "100%", width: "100%", padding: `0 ${wide ? 38 : 30}px 0 ${Icon ? (wide ? 42 : 32) : 14}px`, cursor: "pointer" }}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <CaretDown size={14} weight="bold" style={{ position: "absolute", right: wide ? 15 : 11, pointerEvents: "none" }} aria-hidden />
    </label>
  );
}

/* ---------- a record's numbers, in the sport's own terms ---------- */
function mainValue(r: Rec) {
  if (r.kg) return `${fmtN(r.kg)} kg`;
  if (r.km) return `${fmtN(r.km)} km`;
  if (r.skips) return `${fmtN(r.skips)} skips`;
  return `${r.min} min`;
}
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function RecordRow({ r, onOpen }: { r: Rec; onOpen: () => void }) {
  const A = byId(r.activity);
  const thumb = r.photos[0] ?? (r.kg ? undefined : goalPhoto(r.activity).src);
  return (
    <button type="button" onClick={onOpen} aria-label={`${r.title}, ${A.name}, ${r.date.toDateString()}, ${mainValue(r)}`}
      style={{ ...tile, display: "flex", alignItems: "center", gap: 12, padding: 12, textAlign: "left", width: "100%" }}>
      <span style={{ width: 80, flex: "none", paddingRight: 10, borderRight: "1px solid var(--line)" }}>
        <b style={{ display: "block", fontSize: 13.5, whiteSpace: "nowrap" }}>{r.date.getDate()} {MON[r.date.getMonth()]} {String(r.date.getFullYear()).slice(2)}</b>
        <span className="cap" style={{ display: "block" }}>{r.date.toLocaleDateString("en-GB", { weekday: "long" })}</span>
        <span className="cap num" style={{ display: "block", letterSpacing: 0 }}>{r.date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden" }}><SportIcon Icon={A.Icon} size={16} /><span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{r.title}</span></span>
        <b className="num" style={{ display: "block", fontSize: 20, letterSpacing: 0, marginTop: 2 }}>{mainValue(r)}</b>
        <span className="cap num" style={{ display: "flex", flexWrap: "wrap", columnGap: 10, letterSpacing: 0 }}>
          {!r.kg && (r.km || r.skips) && <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><Clock size={12} aria-hidden />{r.min} min</span>}
          {r.elev > 0 && <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><Mountains size={12} aria-hidden />{fmtN(r.elev)} m</span>}
          {r.steps && <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><Footprints size={12} aria-hidden />{fmtN(r.steps)}</span>}
          {r.kg && <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><Scales size={12} aria-hidden />Weigh-in</span>}
        </span>
      </span>
      {thumb ? <img src={thumb} alt="" style={{ width: 58, height: 58, borderRadius: 12, objectFit: "cover", flex: "none" }} />
        : <span style={{ width: 58, height: 58, borderRadius: 12, flex: "none", background: "var(--blue-50)", display: "grid", placeItems: "center" }}><SportIcon Icon={A.Icon} size={26} /></span>}
      <CaretRight size={16} color="var(--gray-2)" aria-hidden />
    </button>
  );
}

/* ---------- a category's list ---------- */
type Sort = "most" | "least" | "az";
export function BrowseList({ go }: { go: (r: Route) => void }) {
  const cat = catOf(browseAt().cat);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("most");
  const all = useMemo(() => itemsOf(cat.id), [cat.id]);
  const fixed = ["feel", "marks", "time"].includes(cat.id);
  const t = q.trim().toLowerCase();
  const list = all.filter((x) => !t || x.label.toLowerCase().includes(t))
    .sort((a, b) => (fixed && sort === "most" ? 0 : sort === "az" ? a.label.localeCompare(b.label) : sort === "least" ? a.count - b.count : b.count - a.count));
  const noun = cat.id === "people" ? (all.length === 1 ? "person" : "people") : cat.id === "feel" ? "moods" : cat.id === "time" ? "times" : cat.id === "marks" ? "types" : cat.id === "goals" ? "goals" : cat.label.toLowerCase();
  return (
    <div className="body" style={{ background: "#fff" }}>
      <div style={{ position: "sticky", top: 0, zIndex: 5, background: "#fff" }}>
        <StatusBar />
        <TopBar title={cat.label} onBack={() => go("search")} />
        {!fixed && (
          <div className="pad" style={{ paddingTop: 6 }}>
            <div style={{ position: "relative" }}>
              <MagnifyingGlass size={17} color="var(--gray)" aria-hidden style={{ position: "absolute", left: 14, top: 15 }} />
              <input type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${cat.label.toLowerCase()}`} aria-label={`Search ${cat.label.toLowerCase()}`}
                style={{ height: 46, paddingLeft: 40, background: "var(--bg)", borderColor: "transparent" }} />
            </div>
          </div>
        )}
      </div>
      <div className="pad" style={{ paddingBottom: 40 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "14px 0 8px" }}>
          <p className="meta" style={{ fontSize: 14 }}>{list.length} {noun}</p>
          {!fixed && <Picker label="Sort" value={sort} onChange={setSort} options={[["most", "Most used"], ["least", "Least used"], ["az", "A to Z"]]} />}
        </div>
        {list.map((it, i) => (
          <button key={it.key} type="button" onClick={() => { openItem(cat.id, it.key); go("browseitem"); }} aria-label={`${it.label}, ${records(it.count)}`}
            style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", textAlign: "left", padding: "12px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
            <ItemVisual it={it} size={cat.id === "locations" || cat.id === "gear" ? 52 : 44} round={cat.id === "people"} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 15.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.label}</span>
              {it.sub === "Primary goal" && <span style={{ display: "inline-block", marginTop: 3, padding: "1px 8px", borderRadius: 999, background: "var(--blue-50)", color: BLUE, fontSize: 11, fontWeight: 650 }}>Primary goal</span>}
              <span className="cap" style={{ display: "block", marginTop: 1 }}>{records(it.count)}</span>
            </span>
            <CaretRight size={16} color="var(--gray-2)" aria-hidden />
          </button>
        ))}
        {!list.length && <p className="meta" style={{ padding: "24px 0", textAlign: "center" }}>Nothing called “{q}”.</p>}
      </div>
    </div>
  );
}

/* ---------- dates: 7 days, 1, 3, 6 months, a year, all time or your own dates ---------- */
type Span = "7d" | "1m" | "3m" | "6m" | "1y" | "all" | "custom";
const SPANS: [Span, string][] = [["7d", "Last 7 days"], ["1m", "Last month"], ["3m", "Last 3 months"], ["6m", "Last 6 months"], ["1y", "Last year"], ["all", "All time"], ["custom", "Custom dates"]];
type Dates = { span: Span; from: string; to: string };
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function bounds({ span, from, to }: Dates, recs: Rec[]) {
  const today = dayStart(new Date()), end = new Date(today.getTime() + 864e5 - 1);
  const back = (m: number) => new Date(today.getFullYear(), today.getMonth() - m, today.getDate() + 1);
  if (span === "custom") { const f = new Date(`${from}T00:00`), t = new Date(`${to}T23:59:59`); return f <= t ? { start: f, end: t } : { start: dayStart(t), end: new Date(f.getTime() + 864e5 - 1) }; }
  if (span === "all") return { start: dayStart(recs[recs.length - 1]?.date ?? today), end };
  if (span === "7d") return { start: new Date(today.getTime() - 6 * 864e5), end };
  return { start: back({ "1m": 1, "3m": 3, "6m": 6, "1y": 12 }[span]), end };
}
function DatePick({ value, onChange }: { value: Dates; onChange: (d: Dates) => void }) {
  return (
    <>
      <Picker wide label="Dates" value={value.span} onChange={(span) => onChange({ ...value, span })} options={SPANS} Icon={CalendarBlank} />
      {value.span === "custom" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8 }}>
          {(["from", "to"] as const).map((k) => (
            <label key={k} style={{ display: "grid", gap: 4 }}>
              <span className="cap">{k === "from" ? "From" : "To"}</span>
              <input type="date" className="input" value={value[k]} max={iso(new Date())} onChange={(e) => e.target.value && onChange({ ...value, [k]: e.target.value })} style={{ height: 44, fontSize: 14.5 }} />
            </label>
          ))}
        </div>
      )}
    </>
  );
}

/* ---------- activity filter: All, or any one or more of the sports here ---------- */
function ActFilter({ options, sel, onChange, countOf }: { options: string[]; sel: string[]; onChange: (s: string[]) => void; countOf: (a: string) => number }) {
  const all = sel.length === 0;
  const toggle = (a: string) => { const n = sel.includes(a) ? sel.filter((x) => x !== a) : [...sel, a]; onChange(n.length === options.length ? [] : n); };
  const chip = (on: boolean) => ({ flex: "none", height: 36, padding: "0 12px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: on ? 650 : 500,
    background: on ? BLUE : "#fff", color: on ? "#fff" : "var(--ink)", border: `1px solid ${on ? BLUE : "var(--line)"}` } as const);
  return (
    <div role="group" aria-label="Activities" style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none", margin: "10px -20px 0", padding: "0 20px" }}>
      <button type="button" aria-pressed={all} onClick={() => onChange([])} style={chip(all)}>All activities</button>
      {options.map((a) => {
        const on = !all && sel.includes(a), A = byId(a);
        return (
          <button key={a} type="button" aria-pressed={on} onClick={() => toggle(a)} style={chip(on)}>
            <SportIcon Icon={A.Icon} size={16} selected={on} />{A.name}<span className="num" style={{ opacity: 0.75, fontWeight: 500 }}>{countOf(a)}</span>
          </button>
        );
      })}
    </div>
  );
}
const sportsIn = (recs: Rec[]) => itemsOf("activities", recs).map((x) => x.key);

/* ---------- an item: Overview, Analytics, Records ---------- */
type Tab = "overview" | "analytics" | "records";
export function BrowseItem({ go }: { go: (r: Route) => void }) {
  const start = browseAt();
  // items opened from inside an item stack up, so Back steps out one at a time
  const [stack, setStack] = useState<{ cat: CatId; key: string }[]>([{ cat: start.cat, key: start.key ?? "" }]);
  const cur = stack[stack.length - 1];
  const [tab, setTab] = useState<Tab>("overview");
  const [view, setView] = useState<"list" | "gallery">("list");
  const [dates, setDates] = useState<Dates>(() => ({ span: "all", from: iso(new Date(Date.now() - 30 * 864e5)), to: iso(new Date()) }));
  const cat = catOf(cur.cat), it = itemFor(cur.cat, cur.key);
  const mine = useMemo(() => RECORDS.filter((r) => matches(r, cur.cat, cur.key)), [cur.cat, cur.key]);
  const open = (c: CatId, key: string) => { openItem(c, key); setStack((s) => [...s, { cat: c, key }]); setTab("overview"); setView("list"); };
  const back = () => { if (stack.length > 1) { setStack((s) => s.slice(0, -1)); setTab("overview"); } else go(start.from === "search" ? "search" : "browse"); };
  const sub = cur.cat === "locations" ? <><MapPin size={13} weight="fill" aria-hidden />{it.sub ? `${it.sub} · ` : ""}Location</> : cat.one;
  const tabs: [Tab, string][] = [["overview", "Overview"], ["analytics", "Analytics"], ["records", `Records (${mine.length})`]];
  const [media, setMedia] = useState<Media | null>(null);
  return (
    <>
    <div className="body" style={{ background: "#fff" }}>
      <div style={{ position: "sticky", top: 0, zIndex: 5, background: "#fff" }}>
        <StatusBar />
        <TopBar title={it.label} sub={sub} onBack={back} />
        <div role="tablist" aria-label={`${it.label} views`} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", borderBottom: "1px solid var(--line)", margin: "4px 0 0" }}>
          {tabs.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              style={{ height: 46, fontSize: 15, fontWeight: tab === id ? 650 : 500, color: tab === id ? BLUE : "var(--gray)", borderBottom: `3px solid ${tab === id ? BLUE : "transparent"}`, marginBottom: -1 }}>{label}</button>
          ))}
        </div>
      </div>
      <div className="pad" style={{ paddingTop: 14, paddingBottom: 48 }} key={`${cur.cat}-${cur.key}`}>
        {tab === "overview" && <Overview it={it} cat={cur.cat} recs={mine} onOpen={open} onMemories={() => { setTab("records"); setView("gallery"); }} />}
        {tab === "analytics" && <Analytics cat={cur.cat} recs={mine} dates={dates} setDates={setDates} />}
        {tab === "records" && <Records cat={cur.cat} recs={mine} dates={dates} setDates={setDates} view={view} setView={setView} go={go} onMedia={setMedia} />}
      </div>
    </div>
    <AnimatePresence>{media && <MediaViewer key="viewer" m={media} onClose={() => setMedia(null)} go={go} />}</AnimatePresence>
    </>
  );
}

/* ---------- Overview: every category but this one, in the shared order ---------- */
function Section({ title, count, unit, more, open, onToggle, children }: { title: string; count?: number; unit?: string; more?: boolean; open?: boolean; onToggle?: () => void; children: React.ReactNode }) {
  return (
    <section style={{ marginTop: 22 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 10 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700 }}>{title}{count !== undefined && <span style={{ fontWeight: 400, fontSize: 14.5, color: "var(--gray)" }}> ({count} {unit})</span>}</h2>
        {more && <button type="button" className="link" aria-expanded={open} onClick={onToggle} style={{ fontSize: 14 }}>{open ? "Show less" : "See all"}{open ? <CaretUp size={13} weight="bold" /> : <CaretDown size={13} weight="bold" />}</button>}
      </div>
      {children}
    </section>
  );
}

const UNITS: Record<CatId, [string, string]> = {
  activities: ["type", "types"], time: ["time", "times"], locations: ["place", "places"], feel: ["mood", "moods"], marks: ["type", "types"],
  tags: ["tag", "tags"], gear: ["item", "items"], people: ["person", "people"], goals: ["goal", "goals"],
};
const LIMIT: Record<CatId, number> = { activities: 4, time: 4, locations: 3, feel: 5, marks: 4, tags: 6, gear: 3, people: 3, goals: 3 };

function Overview({ it, cat, recs, onOpen, onMemories }: { it: Item; cat: CatId; recs: Rec[]; onOpen: (c: CatId, key: string) => void; onMemories: () => void }) {
  const [openSec, setOpenSec] = useState<Partial<Record<CatId, boolean>>>({});
  if (!recs.length) return <p className="meta" style={{ textAlign: "center", padding: "40px 0" }}>No records yet.</p>;
  const first = recs[recs.length - 1].date, last = recs[0].date;
  const sports = itemsOf("activities", recs);
  const hero = it.img ?? goalPhoto(it.sport ?? sports[0].key).src;
  const photos = recs.reduce((n, r) => n + r.photos.length, 0), videos = recs.reduce((n, r) => n + r.videos, 0);
  const monthYear = (d: Date) => d.toLocaleDateString("en-GB", { month: "short", year: "numeric" });

  const body = (c: CatId, list: Item[]) => {
    const go = (k: string) => onOpen(c, k);
    if (c === "activities" || c === "time" || c === "feel" || c === "marks") return <Tiles items={list} onOpen={go} sport={c === "activities"} />;
    if (c === "tags") return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {list.map((x) => (
          <button key={x.key} type="button" onClick={() => go(x.key)} style={{ height: 36, padding: "0 13px", borderRadius: 999, border: "1px solid var(--line)", background: "#fff", display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 500 }}>
            {x.label} · <span className="num" style={{ letterSpacing: 0 }}>{x.count}</span>
          </button>
        ))}
      </div>
    );
    if (c === "people" && list.length > 2) return (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
        {list.map((x) => (
          <button key={x.key} type="button" onClick={() => go(x.key)} style={{ ...tile, padding: "12px 6px", display: "grid", justifyItems: "center", gap: 4 }} aria-label={`${x.label}, ${records(x.count)}`}>
            <ItemVisual it={x} size={38} round /><span style={{ fontSize: 14, fontWeight: 600 }}>{x.label}</span><span className="num cap" style={{ letterSpacing: 0 }}>{x.count}</span>
          </button>
        ))}
      </div>
    );
    return <Rows items={list} onOpen={go} round={c === "people"} />;
  };

  const section = (c: CatId) => {
    // only what happened: a category with nothing in it, or the item's own category, stays out
    const all = itemsOf(c, recs).filter((x) => x.count > 0);
    if (c === cat || !all.length) return null;
    const lim = LIMIT[c], more = all.length > lim, open = !!openSec[c];
    const [one, many] = UNITS[c];
    const title = c === "gear" ? "Gear used" : catOf(c).label;
    return (
      <Section key={c} title={title} count={all.length} unit={all.length === 1 ? one : many} more={more} open={open} onToggle={() => setOpenSec((s) => ({ ...s, [c]: !s[c] }))}>
        {body(c, open ? all : all.slice(0, lim))}
      </Section>
    );
  };

  const mem = ([[Images, photos, "Photo"], [VideoCamera, videos, "Video"]] as const).filter(([, n]) => n > 0);
  return (
    <>
      {/* hero: the picture of the item, its sports, how many records and since when */}
      <div style={{ position: "relative", height: 164, borderRadius: 20, overflow: "hidden", background: "linear-gradient(135deg, #1747E6, #061657)" }}>
        <img src={hero} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        <span aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(11,18,32,0.05) 20%, rgba(11,18,32,0.74) 100%)" }} />
        <div style={{ position: "absolute", left: 16, right: 16, bottom: 14, color: "#fff" }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }} aria-label={`Activities: ${sports.map((s) => s.label).join(", ")}`}>
            {sports.slice(0, 5).map((s) => (
              <span key={s.key} title={s.label} style={{ width: 34, height: 34, borderRadius: "50%", background: "#fff", display: "grid", placeItems: "center", boxShadow: "0 2px 8px rgba(0,0,0,0.18)" }}>
                <SportIcon Icon={byId(s.key).Icon} size={19} />
              </span>
            ))}
            {sports.length > 5 && <span className="num" style={{ height: 34, padding: "0 10px", borderRadius: 999, background: "rgba(255,255,255,0.22)", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 650 }}>+{sports.length - 5}</span>}
          </div>
          <span style={{ display: "block", fontSize: 22, fontWeight: 700 }}>{records(recs.length)}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13.5, opacity: 0.92 }}><CalendarBlank size={14} aria-hidden />{monthYear(first) === monthYear(last) ? monthYear(last) : `${monthYear(first)} – ${monthYear(last)}`}</span>
        </div>
      </div>

      {section("activities")}
      {mem.length > 0 && (
        <Section title="Memories">
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${mem.length}, 1fr)`, gap: 8 }}>
            {mem.map(([I, n, l]) => (
              <button key={l} type="button" onClick={onMemories} style={{ ...tile, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, textAlign: "left" }} aria-label={`${plural(n, l.toLowerCase())}, open the gallery`}>
                <span style={{ width: 44, height: 44, borderRadius: 12, background: "var(--blue-50)", color: BLUE, display: "grid", placeItems: "center" }}><I size={22} /></span>
                <span style={{ flex: 1 }}><b className="num" style={{ display: "block", fontSize: 19, letterSpacing: 0 }}>{n}</b><span className="cap">{n === 1 ? l : `${l}s`}</span></span>
                <CaretRight size={15} color="var(--gray-2)" aria-hidden />
              </button>
            ))}
          </div>
        </Section>
      )}
      {CATS.filter((c) => c.id !== "activities").map((c) => section(c.id))}
    </>
  );
}

function Rows({ items, onOpen, round }: { items: Item[]; onOpen: (key: string) => void; round?: boolean }) {
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {items.map((x) => (
        <button key={x.key} type="button" onClick={() => onOpen(x.key)} style={{ ...tile, display: "flex", alignItems: "center", gap: 12, padding: "8px 14px 8px 8px", textAlign: "left" }}>
          <ItemVisual it={x} size={40} round={round} />
          <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.label}</span>
          <span className="cap" style={{ fontSize: 13.5 }}>{records(x.count)}</span>
        </button>
      ))}
    </div>
  );
}

/* tiles that fit what is there: one or two lie wide, with the count at the end; more share a row */
function Tiles({ items, onOpen, sport }: { items: Item[]; onOpen: (key: string) => void; sport?: boolean }) {
  const icon = (x: Item, s: number) => sport ? <SportIcon Icon={byId(x.key).Icon} size={s} /> : x.feelImg ? <img src={x.feelImg} alt="" style={{ width: s + 4, height: s + 4 }} /> : x.Icon ? <x.Icon size={s} color={BLUE} /> : null;
  if (items.length <= 2) return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`, gap: 8 }}>
      {items.map((x) => (
        <button key={x.key} type="button" onClick={() => onOpen(x.key)} aria-label={`${x.label}, ${records(x.count)}`}
          style={{ ...tile, padding: "12px 14px", display: "flex", alignItems: "center", gap: 10, textAlign: "left" }}>
          <span style={{ width: 40, height: 40, borderRadius: 12, background: "var(--blue-50)", display: "grid", placeItems: "center", flex: "none" }}>{icon(x, 22)}</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 14.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.label}</span>
            <span className="cap num" style={{ letterSpacing: 0 }}>{records(x.count)}</span>
          </span>
        </button>
      ))}
    </div>
  );
  const cols = Math.min(items.length, sport ? 4 : 5);
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 6 }}>
      {items.map((x) => (
        <button key={x.key} type="button" onClick={() => onOpen(x.key)} aria-label={`${x.label}, ${records(x.count)}`}
          style={{ ...tile, padding: "11px 2px", display: "grid", justifyItems: "center", gap: 3 }}>
          {icon(x, 24)}
          <b className="num" style={{ fontSize: 17, letterSpacing: 0, marginTop: 2 }}>{x.count}</b>
          <span className="cap" style={{ fontSize: cols > 4 ? 11 : 11.5, textAlign: "center", lineHeight: 1.2, maxWidth: "100%", padding: "0 2px", overflowWrap: "anywhere" }}>{x.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- Analytics: six metrics, each for the sports that count it ---------- */
type Bucket = { from: Date; to: Date; label: string };
function bucketsOf(start: Date, end: Date): Bucket[] {
  const days = (end.getTime() - start.getTime()) / 864e5;
  const out: Bucket[] = [];
  if (days <= 14) {
    for (let d = dayStart(start); d <= end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1))
      out.push({ from: d, to: new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), label: days <= 7 ? d.toLocaleDateString("en-GB", { weekday: "short" }) : String(d.getDate()) });
  } else if (days <= 100) {
    // weeks start on Monday
    let d = dayStart(start); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
    for (; d <= end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7))
      out.push({ from: d, to: new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7), label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) });
  } else {
    const years = start.getFullYear() !== end.getFullYear();
    for (let d = new Date(start.getFullYear(), start.getMonth(), 1); d <= end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1))
      out.push({ from: d, to: new Date(d.getFullYear(), d.getMonth() + 1, 1), label: d.toLocaleDateString("en-GB", { month: "short" }) + (years && d.getMonth() === 0 ? ` ’${String(d.getFullYear()).slice(2)}` : "") });
  }
  return out;
}
function fmtM(m: AMetric, v: number, short = false) {
  const k = (n: number) => (n >= 10000 ? `${fmtN(Math.round(n / 100) / 10)}k` : fmtN(Math.round(n)));
  switch (m) {
    case "distance": return `${fmtN(v >= 100 || short ? Math.round(v) : Math.round(v * 10) / 10)}${short ? "" : " km"}`;
    case "duration": return `${fmtN(Math.round(v * 10) / 10)}${short ? "" : " h"}`;
    case "sessions": return fmtN(v);
    case "steps": case "skips": return short ? k(v) : fmtN(Math.round(v));
    case "weight": return `${fmtN(Math.round(v * 10) / 10)}${short ? "" : " kg"}`;
  }
}

function Analytics({ cat, recs, dates, setDates }: { cat: CatId; recs: Rec[]; dates: Dates; setDates: (d: Dates) => void }) {
  const sports = sportsIn(recs);
  const avail = AMETRICS.filter((m) => sports.some((a) => counts(a, m.id)));
  const [metric, setMetric] = useState<AMetric>(avail[0]?.id ?? "sessions");
  const m = avail.find((x) => x.id === metric) ?? avail[0];
  const [sel, setSel] = useState<string[]>([]);
  if (!m) return <p className="meta" style={{ textAlign: "center", padding: "40px 0" }}>Nothing to chart yet.</p>;
  // the sports that count this metric; picking a metric starts again from all of them
  const options = sports.filter((a) => counts(a, m.id));
  const pick = sel.filter((a) => options.includes(a));
  const acts = pick.length ? pick : options;
  const { start, end } = bounds(dates, recs);
  const inR = recs.filter((r) => acts.includes(r.activity) && r.date >= start && r.date <= end);
  const bks = bucketsOf(start, end).map((b) => {
    const rs = inR.filter((r) => r.date >= b.from && r.date < b.to);
    const sum = rs.reduce((n, r) => n + valueOf(r, m.id), 0);
    return { ...b, n: rs.length, v: m.avg ? (rs.length ? sum / rs.length : NaN) : sum };
  });
  const total = inR.reduce((n, r) => n + valueOf(r, m.id), 0);
  const stats: [string, string][] = m.avg
    ? inR.length ? [["Latest", fmtM(m.id, inR[0].kg ?? 0)], ["Change", `${(inR[0].kg ?? 0) - (inR[inR.length - 1].kg ?? 0) > 0 ? "+" : ""}${fmtM(m.id, (inR[0].kg ?? 0) - (inR[inR.length - 1].kg ?? 0))}`], ["Weigh-ins", fmtN(inR.length)]] : []
    : m.id === "sessions" ? [["Sessions", fmtN(inR.length)], ["Per week", fmtN(Math.round((inR.length / Math.max(1, (end.getTime() - start.getTime()) / (7 * 864e5))) * 10) / 10)], ["Active days", fmtN(new Set(inR.map((r) => r.date.toDateString())).size)]]
    : [["Total", `${fmtM(m.id, total)}${m.unit === "steps" || m.unit === "skips" ? ` ${m.unit}` : ""}`], ["Per session", inR.length ? fmtM(m.id, total / inR.length) : "–"], ["Sessions", fmtN(inR.length)]];
  return (
    <>
      <div role="radiogroup" aria-label="Metric" style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none", margin: "0 -20px 12px", padding: "0 20px" }}>
        {avail.map((x) => (
          <button key={x.id} type="button" role="radio" aria-checked={x.id === m.id} onClick={() => { setMetric(x.id); setSel([]); }}
            style={{ flex: "none", height: 38, padding: "0 15px", borderRadius: 999, fontSize: 14, fontWeight: x.id === m.id ? 650 : 500, background: x.id === m.id ? "var(--ink)" : "#fff", color: x.id === m.id ? "#fff" : "var(--ink)", border: `1px solid ${x.id === m.id ? "var(--ink)" : "var(--line)"}` }}>{x.label}</button>
        ))}
      </div>
      <DatePick value={dates} onChange={setDates} />
      {cat !== "activities" && options.length > 1 && <ActFilter options={options} sel={pick} onChange={setSel} countOf={(a) => recs.filter((r) => r.activity === a && r.date >= start && r.date <= end).length} />}
      <div style={{ ...tile, marginTop: 14, padding: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ width: 36, height: 36, borderRadius: 10, background: "var(--blue-50)", color: BLUE, display: "grid", placeItems: "center" }}><ChartBar size={20} /></span>
          <span style={{ flex: 1 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700 }}>{m.label}</h2>
            <span className="cap">{acts.length === 1 ? byId(acts[0]).name : `${acts.length} activities`} · {SPANS.find((s) => s[0] === dates.span)![1]}</span>
          </span>
        </div>
        {!inR.length ? <p className="meta" style={{ textAlign: "center", padding: "36px 0 20px" }}>No records in these dates.</p> : (<>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${stats.length}, 1fr)`, gap: 8, marginTop: 14 }}>
            {stats.map(([l, v]) => (
              <div key={l} style={{ background: "#F7F9FC", borderRadius: 12, padding: "10px 12px" }}>
                <span className="cap" style={{ display: "block" }}>{l}</span>
                <b className="num" style={{ fontSize: 16.5, letterSpacing: 0 }}>{v}</b>
              </div>
            ))}
          </div>
          {m.avg ? <LineChart pts={bks.filter((b) => !isNaN(b.v)).map((b) => ({ x: b.label, y: b.v }))} fmt={(v) => fmtM(m.id, v, true)} key={`${m.id}-${dates.span}`} />
            : <BarChart bars={bks.map((b) => ({ label: b.label, v: b.v }))} fmt={(v) => fmtM(m.id, v, true)} key={`${m.id}-${dates.span}-${acts.join()}`} />}
        </>)}
      </div>
    </>
  );
}

function BarChart({ bars, fmt }: { bars: { label: string; v: number }[]; fmt: (n: number) => string }) {
  const W = 300, H = 180, T = 22, B = 24;
  const max = Math.max(...bars.map((b) => b.v), 0) || 1, slot = W / bars.length, bw = Math.min(36, slot * 0.64);
  const every = Math.ceil(bars.length / 7), labelAll = bars.length <= 8;
  const top = bars.findIndex((b) => b.v === max);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={bars.map((b) => `${b.label} ${fmt(b.v)}`).join(", ")} style={{ display: "block", marginTop: 14, overflow: "visible" }}>
      <defs><linearGradient id="bc-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0054FB" /><stop offset="1" stopColor="#6C9BFF" /></linearGradient></defs>
      {[0.5, 1].map((f) => <line key={f} x1="0" x2={W} y1={H - B - (H - T - B) * f} y2={H - B - (H - T - B) * f} stroke="#EEF1F5" strokeDasharray="3 4" />)}
      <line x1="0" x2={W} y1={H - B} y2={H - B} stroke="#E4E7EC" />
      {bars.map((b, i) => {
        const h = ((H - T - B) * b.v) / max, x = slot * i + (slot - bw) / 2, y = H - B - h;
        return (
          <g key={i}>
            <motion.rect x={x} width={bw} rx={Math.min(7, bw / 3)} fill={b.v ? "url(#bc-fill)" : "#E4E7EC"} initial={{ y: H - B, height: 0 }} animate={{ y: b.v ? y : H - B - 2, height: b.v ? Math.max(h, 2) : 2 }} transition={{ duration: 0.45, delay: Math.min(i * 0.03, 0.3), ease: "easeOut" }} />
            {b.v > 0 && (labelAll || i === top) && <text x={x + bw / 2} y={y - 6} fontSize="11" fontWeight="700" textAnchor="middle" fill="#0B1220">{fmt(b.v)}</text>}
            {i % every === 0 && <text x={x + bw / 2} y={H - 6} fontSize="10.5" textAnchor="middle" fill="#667085">{b.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}

function LineChart({ pts, fmt }: { pts: { x: string; y: number }[]; fmt: (n: number) => string }) {
  const W = 300, H = 180, L = 40, T = 24, B = 24;
  if (pts.length < 2) return <p className="meta" style={{ padding: "26px 0", textAlign: "center" }}>One more weigh-in will draw a trend.</p>;
  const ys = pts.map((p) => p.y), lo = Math.min(...ys), hi = Math.max(...ys), pad = Math.max((hi - lo) * 0.2, 0.5);
  const y0 = lo - pad, y1 = hi + pad;
  const X = (i: number) => L + 8 + ((W - L - 20) * i) / (pts.length - 1);
  const Y = (v: number) => T + (H - T - B) * (1 - (v - y0) / (y1 - y0));
  const line = pts.map((p, i) => `${i ? "L" : "M"}${X(i)} ${Y(p.y)}`).join(" ");
  const every = Math.ceil(pts.length / 7), labelAll = pts.length <= 8;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={pts.map((p) => `${p.x} ${fmt(p.y)}`).join(", ")} style={{ display: "block", marginTop: 14, overflow: "visible" }}>
      <defs><linearGradient id="lc-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0054FB" stopOpacity="0.16" /><stop offset="1" stopColor="#0054FB" stopOpacity="0" /></linearGradient></defs>
      {[0, 1, 2].map((k) => { const v = y0 + ((y1 - y0) * (k + 0.5)) / 3; return <g key={k}><line x1={L} x2={W} y1={Y(v)} y2={Y(v)} stroke="#EEF1F5" /><text x={L - 6} y={Y(v) + 4} fontSize="10" textAnchor="end" fill="#667085">{fmt(v)}</text></g>; })}
      <path d={`${line} L${X(pts.length - 1)} ${H - B} L${X(0)} ${H - B} Z`} fill="url(#lc-fill)" />
      <motion.path d={line} fill="none" stroke="#0054FB" strokeWidth="2.5" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: "easeOut" }} />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={X(i)} cy={Y(p.y)} r="4" fill="#0054FB" stroke="#fff" strokeWidth="2" />
          {(labelAll || i === 0 || i === pts.length - 1) && <text x={X(i)} y={Y(p.y) - 9} fontSize="11" fontWeight="700" textAnchor="middle" fill="#0B1220">{fmt(p.y)}</text>}
          {i % every === 0 && <text x={X(i)} y={H - 6} fontSize="10.5" textAnchor="middle" fill="#667085">{p.x}</text>}
        </g>
      ))}
    </svg>
  );
}

/* ---------- Records: the list, or the photos and videos ---------- */
type RSort = "new" | "old" | "dist" | "time";
type Media = { id: string; src: string; video: boolean; r: Rec };
function Records({ cat, recs, dates, setDates, view, setView, go, onMedia }: { cat: CatId; recs: Rec[]; dates: Dates; setDates: (d: Dates) => void; view: "list" | "gallery"; setView: (v: "list" | "gallery") => void; go: (r: Route) => void; onMedia: (m: Media) => void }) {
  const [sort, setSort] = useState<RSort>("new");
  const [kind, setKind] = useState<"all" | "photos" | "videos">("all");
  const [sel, setSel] = useState<string[]>([]);
  const [more, setMore] = useState(20);
  const { start, end } = bounds(dates, recs);
  const inDates = recs.filter((r) => r.date >= start && r.date <= end);
  const options = sportsIn(inDates);
  const pick = sel.filter((a) => options.includes(a));
  const shown = inDates.filter((r) => !pick.length || pick.includes(r.activity));
  const sorted = [...shown].sort((a, b) => (sort === "old" ? a.date.getTime() - b.date.getTime() : sort === "dist" ? (b.km ?? 0) - (a.km ?? 0) : sort === "time" ? b.min - a.min : b.date.getTime() - a.date.getTime()));
  const media: Media[] = sorted.flatMap((r) => [...r.photos.map((src, i) => ({ id: `${r.id}-p${i}`, src, video: false, r })), ...Array.from({ length: r.videos }, (_, i) => ({ id: `${r.id}-v${i}`, src: r.photos[0] ?? goalPhoto(r.activity).src, video: true, r }))]);
  const nP = media.filter((m) => !m.video).length, nV = media.length - nP;
  const pickM = media.filter((m) => kind === "all" || (kind === "videos") === m.video);
  const months = pickM.reduce<{ key: string; label: string; items: Media[] }[]>((acc, m) => {
    const key = `${m.r.date.getFullYear()}-${m.r.date.getMonth()}`, last = acc[acc.length - 1];
    if (last && last.key === key) last.items.push(m); else acc.push({ key, label: m.r.date.toLocaleDateString("en-GB", { month: "long", year: "numeric" }), items: [m] });
    return acc;
  }, []);
  const sorts: [RSort, string][] = [["new", "Newest first"], ["old", "Oldest first"], ...(shown.some((r) => r.km) ? [["dist", "Longest distance"] as [RSort, string]] : []), ["time", "Longest time"]];
  return (
    <>
      <DatePick value={dates} onChange={setDates} />
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <Picker wide label="Sort" value={sort} onChange={setSort} options={sorts} Icon={ArrowsDownUp} />
        <div role="radiogroup" aria-label="View" style={{ display: "flex", border: "1px solid var(--line)", borderRadius: 14, overflow: "hidden", flex: "none" }}>
          {([["list", ListBullets, "List"], ["gallery", ImageSquare, "Gallery"]] as const).map(([v, I, l]) => (
            <button key={v} type="button" role="radio" aria-checked={view === v} aria-label={l} onClick={() => setView(v)}
              style={{ width: 52, height: 44, display: "grid", placeItems: "center", background: view === v ? BLUE : "#fff", color: view === v ? "#fff" : "var(--ink)" }}><I size={21} /></button>
          ))}
        </div>
      </div>
      {cat !== "activities" && options.length > 1 && <ActFilter options={options} sel={pick} onChange={setSel} countOf={(a) => inDates.filter((r) => r.activity === a).length} />}
      {!shown.length && <p className="meta" style={{ textAlign: "center", padding: "40px 0" }}>No records in these dates.</p>}

      {view === "list" ? (
        <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
          {sorted.slice(0, more).map((r) => <RecordRow key={r.id} r={r} onOpen={() => go("summary")} />)}
          {sorted.length > more && <button type="button" className="btn btn-soft" style={{ width: "100%" }} onClick={() => setMore(more + 20)}>Show more ({sorted.length - more} left)</button>}
        </div>
      ) : shown.length > 0 && (
        <>
          <div role="radiogroup" aria-label="Media" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 12 }}>
            {([["all", `All (${media.length})`], ["photos", `Photos (${nP})`], ["videos", `Videos (${nV})`]] as const).map(([k, l]) => (
              <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
                style={{ height: 40, borderRadius: 12, fontSize: 13.5, fontWeight: 600, background: kind === k ? BLUE : "#fff", color: kind === k ? "#fff" : "var(--ink)", border: `1px solid ${kind === k ? BLUE : "var(--line)"}` }}>{l}</button>
            ))}
          </div>
          {!pickM.length && <p className="meta" style={{ textAlign: "center", padding: "30px 0" }}>No {kind === "videos" ? "videos" : "photos"} here yet.</p>}
          {months.slice(0, 8).map((mo) => (
            <section key={mo.key} style={{ marginTop: 18 }}>
              <h3 style={{ fontSize: 16.5, fontWeight: 700, marginBottom: 8 }}>{mo.label} <span style={{ fontWeight: 400, color: "var(--gray)", fontSize: 14 }}>({mo.items.length})</span></h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4 }}>
                {mo.items.map((m) => (
                  <button key={m.id} type="button" onClick={() => onMedia(m)} aria-label={`${m.video ? "Video" : "Photo"} from ${m.r.title}, ${m.r.date.toDateString()}`}
                    style={{ position: "relative", aspectRatio: "1", borderRadius: 10, overflow: "hidden", padding: 0 }}>
                    <img src={m.src} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                    {m.video && <span style={{ position: "absolute", right: 6, bottom: 6, display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 7px", borderRadius: 999, background: "rgba(11,18,32,0.7)", color: "#fff", fontSize: 11, fontWeight: 650 }}><Play size={10} weight="fill" />{vidLen(m.r)}</span>}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </>
  );
}
const vidLen = (r: Rec) => `0:${String(12 + (r.min % 40)).padStart(2, "0")}`;

/* one photo or video, full screen: save it, share it, or open the record it came from */
function MediaViewer({ m, onClose, go }: { m: Media; onClose: () => void; go: (r: Route) => void }) {
  const [note, setNote] = useState("");
  const A = byId(m.r.activity);
  const url = new URL(m.src, location.href).href;
  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: m.r.title, text: `${m.r.title} · ${m.r.date.toDateString()}`, url }); return; }
      await navigator.clipboard.writeText(url); setNote("Link copied");
    } catch { /* closed the share sheet */ }
  };
  const btn = { flex: 1, height: 52, borderRadius: 14, display: "grid", justifyItems: "center", alignContent: "center", gap: 2, fontSize: 12, fontWeight: 600, color: "#fff", background: "rgba(255,255,255,0.12)" } as const;
  return (
    <motion.div role="dialog" aria-modal="true" aria-label={`${m.video ? "Video" : "Photo"} from ${m.r.title}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{ position: "absolute", inset: 0, zIndex: 60, background: "#05070C", display: "flex", flexDirection: "column", color: "#fff" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "54px 16px 12px" }}>
        <button type="button" aria-label="Close" onClick={onClose} style={{ width: 40, height: 40, borderRadius: "50%", background: "rgba(255,255,255,0.12)", display: "grid", placeItems: "center", color: "#fff" }}><X size={20} /></button>
        <span style={{ flex: 1, minWidth: 0 }}>
          <b style={{ display: "block", fontSize: 15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.r.title}</b>
          <span style={{ fontSize: 12.5, opacity: 0.75 }}>{m.r.date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {m.r.place}</span>
        </span>
      </div>
      <div style={{ flex: 1, minHeight: 0, position: "relative", display: "grid", placeItems: "center" }}>
        <img src={m.src} alt={`${A.name}, ${m.r.title}`} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
        {m.video && <span aria-hidden style={{ position: "absolute", width: 64, height: 64, borderRadius: "50%", background: "rgba(255,255,255,0.88)", display: "grid", placeItems: "center", color: "#0B1220" }}><Play size={28} weight="fill" /></span>}
        {m.video && <span className="num" style={{ position: "absolute", right: 14, bottom: 12, padding: "3px 9px", borderRadius: 999, background: "rgba(11,18,32,0.7)", fontSize: 12, fontWeight: 650 }}>{vidLen(m.r)}</span>}
      </div>
      <AnimatePresence>{note && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status" style={{ textAlign: "center", fontSize: 13, padding: "6px 0" }} onAnimationComplete={() => setTimeout(() => setNote(""), 1400)}>{note}</motion.p>}</AnimatePresence>
      <div style={{ display: "flex", gap: 8, padding: "12px 16px 30px" }}>
        <a href={m.src} download style={{ ...btn, textDecoration: "none" }}><DownloadSimple size={20} />Download</a>
        <button type="button" onClick={share} style={btn}><ShareNetwork size={20} />Share</button>
        <button type="button" onClick={() => go("summary")} style={{ ...btn, background: "var(--blue)" }}>
          <ArrowUpRight size={20} weight="bold" />View record
        </button>
      </div>
    </motion.div>
  );
}

