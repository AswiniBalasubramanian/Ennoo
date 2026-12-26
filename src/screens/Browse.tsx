import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, MagnifyingGlass, CaretRight, CaretDown, CaretUp, MapPin, CalendarBlank, Images, VideoCamera, ListBullets, ImageSquare, Clock, Mountains, ArrowsDownUp, Play, X, DownloadSimple, ShareNetwork, ArrowUpRight, Footprints, ChartLine, Sneaker, Check } from "@phosphor-icons/react";
import { StatusBar, SportIcon, type Route } from "../components";
import { byId } from "../data";
import { goalPhoto } from "./Onboarding";
import { Sheet } from "../sheet";
import { NotFound } from "./Empty";
import { RECORDS, CATS, catOf, itemsOf, itemFor, matches, openItem, browseAt, AMETRICS, counts, valueOf, type AMetric, type CatId, type Item, type Rec } from "../browse";

/* ---------- shared bits ---------- */
const BLUE = "var(--blue)";
const fmtN = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 1 });
const plural = (n: number, one: string, many = `${one}s`) => `${fmtN(n)} ${n === 1 ? one : many}`;
const records = (n: number) => plural(n, "record");

/* an item's picture: a photo, a sport icon, a person's initial, a mood face or an icon */
export const UNITS_OF = (c: CatId, n: number) => `${n} ${UNITS[c][n === 1 ? 0 : 1]}`;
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
      <button className="icon-btn" aria-label="Back" onClick={onBack} style={{ width: 44, height: 44, border: 0, background: "transparent", marginLeft: -10 }}><ArrowLeft size={22} /></button>
      <div style={{ textAlign: "center", minWidth: 0 }}>
        <h1 style={{ fontSize: 17, fontWeight: 650, letterSpacing: "-0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</h1>
        {sub && <p className="cap" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 4, marginTop: 1 }}>{sub}</p>}
      </div>
      <span />
    </header>
  );
}

/* a native select dressed as a pill, so it works with keyboards and screen readers */
export function Picker<T extends string>({ value, options, onChange, label, Icon, wide }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string; Icon?: typeof CaretDown; wide?: boolean }) {
  return (
    <label className="pick" style={{ position: "relative", display: "flex", alignItems: "center", height: wide ? 46 : 36, flex: wide ? 1 : "none", minWidth: 0,
      borderRadius: wide ? 14 : 999, border: "1px solid var(--line)", background: wide ? "#F7F9FC" : "var(--blue-50)", color: wide ? "var(--ink)" : BLUE }}>
      {Icon && <Icon size={wide ? 18 : 15} style={{ position: "absolute", left: wide ? 14 : 12, pointerEvents: "none" }} aria-hidden />}
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}
        style={{ appearance: "none", WebkitAppearance: "none", border: 0, background: "transparent", color: "inherit", font: "inherit", fontSize: wide ? 15 : 13, fontWeight: 600,
          height: "100%", width: "100%", padding: `0 ${wide ? 38 : 26}px 0 ${Icon ? (wide ? 42 : 30) : 12}px`, cursor: "pointer" }}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <CaretDown size={wide ? 14 : 12} weight="bold" style={{ position: "absolute", right: wide ? 15 : 10, pointerEvents: "none" }} aria-hidden />
    </label>
  );
}

/* ---------- a record's numbers, in the sport's own terms ---------- */
function mainParts(r: Rec): [string, string] {
  if (r.kg) return [fmtN(r.kg), "kg"];
  if (r.km) return [fmtN(r.km), "km"];
  if (r.skips) return [fmtN(r.skips), "skips"];
  return [String(r.min), "min"];
}
const when = (d: Date) => `${d.toLocaleDateString("en-GB", { weekday: "short" })} ${d.getDate()} ${d.toLocaleDateString("en-GB", { month: "short" }).slice(0, 3)} · ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
export function RecordRow({ r, onOpen, first }: { r: Rec; onOpen: () => void; first?: boolean }) {
  const A = byId(r.activity);
  const thumb = r.photos[0] ?? goalPhoto(r.activity).src;
  const [v, u] = mainParts(r);
  const bits = [
    !r.kg && (r.km || r.skips) ? <><Clock size={12} aria-hidden />{r.min} min</> : null,
    r.elev > 0 ? <><Mountains size={12} aria-hidden />{fmtN(r.elev)} m</> : null,
    r.steps ? <><Footprints size={12} aria-hidden />{fmtN(r.steps)}</> : null,
  ].filter(Boolean).slice(0, 2);
  return (
    <button type="button" onClick={onOpen} aria-label={`${r.title}, ${A.name}, ${r.date.toDateString()}, ${v} ${u}`}
      style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", textAlign: "left", width: "100%", borderTop: first ? "none" : "1px solid var(--line)" }}>
      <span style={{ position: "relative", width: 54, height: 54, flex: "none" }}>
        {thumb ? <img src={thumb} alt="" style={{ width: 54, height: 54, borderRadius: 14, objectFit: "cover", display: "block" }} />
          : <span style={{ width: 54, height: 54, borderRadius: 14, background: "var(--blue-50)", display: "grid", placeItems: "center" }}><SportIcon Icon={A.Icon} size={26} /></span>}
        {thumb && <span aria-hidden style={{ position: "absolute", right: -5, bottom: -5, width: 24, height: 24, borderRadius: "50%", background: "#fff", boxShadow: "0 0 0 2px #fff, 0 1px 4px rgba(11,18,32,0.18)", display: "grid", placeItems: "center" }}><SportIcon Icon={A.Icon} size={14} /></span>}
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.title}</span>
        <span className="cap num" style={{ display: "block", letterSpacing: 0, marginTop: 1 }}>{when(r.date)}</span>
        {bits.length > 0 && <span className="cap num" style={{ display: "flex", columnGap: 10, letterSpacing: 0, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden" }}>
          {bits.map((b, i) => <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>{b}</span>)}
        </span>}
      </span>
      <span style={{ textAlign: "right", flex: "none" }}>
        <b className="num" style={{ display: "block", fontSize: 19, letterSpacing: 0, lineHeight: 1.1 }}>{v}</b>
        <span className="cap">{u}</span>
      </span>
      <CaretRight size={15} color="var(--gray-2)" aria-hidden />
    </button>
  );
}
/* records as one list: by month when they run in date order */
export function RecordList({ recs, onOpen, byMonth = true }: { recs: Rec[]; onOpen: (r: Rec) => void; byMonth?: boolean }) {
  const groups = byMonth
    ? recs.reduce<{ key: string; label: string; items: Rec[] }[]>((acc, r) => {
        const key = `${r.date.getFullYear()}-${r.date.getMonth()}`, last = acc[acc.length - 1];
        if (last && last.key === key) last.items.push(r); else acc.push({ key, label: r.date.toLocaleDateString("en-GB", { month: "long", year: "numeric" }), items: [r] });
        return acc;
      }, [])
    : [{ key: "all", label: "", items: recs }];
  return (
    <>
      {groups.map((g) => (
        <section key={g.key} style={{ marginTop: 14 }} aria-label={g.label || "Records"}>
          {g.label && <h3 style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 14, fontWeight: 650, color: "var(--gray)", margin: "0 2px 6px" }}>{g.label}<span className="num" style={{ fontWeight: 500 }}>{records(g.items.length)}</span></h3>}
          <div style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: "var(--r-card)", padding: "0 14px" }}>
            {g.items.map((r, i) => <RecordRow key={r.id} r={r} first={i === 0} onOpen={() => onOpen(r)} />)}
          </div>
        </section>
      ))}
    </>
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
export type Span = "7d" | "1m" | "3m" | "6m" | "ytd" | "1y" | "all" | "custom";
export const SPANS: [Span, string][] = [["7d", "7 days"], ["1m", "1 month"], ["3m", "3 months"], ["6m", "6 months"], ["ytd", "This year"], ["1y", "1 year"], ["all", "All time"], ["custom", "Custom"]];
const SPAN_TEXT: Record<Span, string> = { "7d": "last 7 days", "1m": "last month", "3m": "last 3 months", "6m": "last 6 months", ytd: "this year so far", "1y": "last year", all: "all time", custom: "these dates" };
export type Dates = { span: Span; from: string; to: string };
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function bounds({ span, from, to }: Dates, recs: Rec[]) {
  const today = dayStart(new Date()), end = new Date(today.getTime() + 864e5 - 1);
  const back = (m: number) => new Date(today.getFullYear(), today.getMonth() - m, today.getDate() + 1);
  if (span === "custom") { const f = new Date(`${from}T00:00`), t = new Date(`${to}T23:59:59`); return f <= t ? { start: f, end: t } : { start: dayStart(t), end: new Date(f.getTime() + 864e5 - 1) }; }
  if (span === "all") return { start: dayStart(recs[recs.length - 1]?.date ?? today), end };
  if (span === "7d") return { start: new Date(today.getTime() - 6 * 864e5), end };
  if (span === "ytd") return { start: new Date(today.getFullYear(), 0, 1), end };
  return { start: back({ "1m": 1, "3m": 3, "6m": 6, "1y": 12 }[span]), end };
}
export function DatePick({ value, onChange }: { value: Dates; onChange: (d: Dates) => void }) {
  return (
    <>
      <Picker label="Dates" value={value.span} onChange={(span) => onChange({ ...value, span })} options={SPANS} Icon={CalendarBlank} />
      {value.span === "custom" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10, flexBasis: "100%" }}>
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

/* ---------- activity filter: a dropdown with All, or any one or more of the sports here ---------- */
export function ActDrop({ options, sel, onChange, countOf, align = "left" }: { options: string[]; sel: string[]; onChange: (s: string[]) => void; countOf: (a: string) => number; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  const all = sel.length === 0;
  const toggle = (a: string) => { const n = sel.includes(a) ? sel.filter((x) => x !== a) : [...sel, a]; onChange(n.length === options.length ? [] : n); };
  const label = all ? "All activities" : sel.length === 1 ? byId(sel[0]).name : `${sel.length} activities`;
  const box = (on: boolean) => <span aria-hidden style={{ width: 20, height: 20, borderRadius: 6, flex: "none", display: "grid", placeItems: "center", border: on ? "none" : "1.5px solid #C3C9D4", background: on ? BLUE : "#fff", color: "#fff" }}>{on && <Check size={12} weight="bold" />}</span>;
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button type="button" className="drop-btn" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        style={{ height: 36, padding: "0 10px 0 12px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, background: open ? "var(--blue-100)" : "var(--blue-50)", color: BLUE, border: "1px solid var(--line)" }}>
        {all ? <Sneaker size={15} aria-hidden /> : <SportIcon Icon={byId(sel[0]).Icon} size={15} />}{label}<CaretDown size={12} weight="bold" aria-hidden style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform .2s" }} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="group" aria-label="Activities" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}
            style={{ position: "absolute", top: 42, ...(align === "right" ? { right: 0 } : { left: 0 }), zIndex: 20, minWidth: 236, padding: 6, borderRadius: "var(--r-tile)", background: "#fff", boxShadow: "0 12px 32px -8px rgba(11,18,32,0.28), 0 0 0 1px rgba(11,18,32,0.06)" }}>
            <button type="button" role="checkbox" aria-checked={all} onClick={() => onChange([])} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", height: 44, padding: "0 10px", borderRadius: 10, fontSize: 14.5, fontWeight: all ? 650 : 500, textAlign: "left" }}>
              {box(all)}<span style={{ flex: 1 }}>All activities</span>
            </button>
            <span aria-hidden style={{ display: "block", height: 1, background: "var(--line)", margin: "2px 8px" }} />
            {options.map((a) => {
              const on = !all && sel.includes(a), A = byId(a);
              return (
                <button key={a} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(a)} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", height: 44, padding: "0 10px", borderRadius: 10, fontSize: 14.5, fontWeight: on ? 650 : 500, textAlign: "left" }}>
                  {box(on)}<SportIcon Icon={A.Icon} size={18} /><span style={{ flex: 1 }}>{A.name}</span><span className="cap num">{countOf(a)}</span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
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
  const [period, setPeriod] = useState<Period | null>(null);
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
        {tab === "analytics" && <Analytics cat={cur.cat} recs={mine} dates={dates} setDates={setDates} onPeriod={setPeriod} />}
        {tab === "records" && <Records cat={cur.cat} recs={mine} dates={dates} setDates={setDates} view={view} setView={setView} go={go} onMedia={setMedia} />}
      </div>
    </div>
    <AnimatePresence>{media && <MediaViewer key="viewer" m={media} onClose={() => setMedia(null)} go={go} />}</AnimatePresence>
    <AnimatePresence>{period && <PeriodSheet key="period" p={period} onClose={() => setPeriod(null)} go={go} />}</AnimatePresence>
    </>
  );
}

/* ---------- Overview: every category but this one, in the shared order ---------- */
function Section({ title, count, unit, more, open, onToggle, children }: { title: string; count?: number; unit?: string; more?: boolean; open?: boolean; onToggle?: () => void; children: React.ReactNode }) {
  return (
    <section style={{ marginTop: 22 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 10 }}>
        <h2 className="h2">{title}{count !== undefined && <span style={{ fontWeight: 400, fontSize: 14.5, color: "var(--gray)" }}> ({count} {unit})</span>}</h2>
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
  if (!recs.length) return <NotFound title="No records yet" body="Log an activity and it shows up here." />;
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
          <button key={x.key} type="button" onClick={() => go(x.key)} style={{ height: 36, padding: "0 6px 0 13px", borderRadius: 999, background: "#F4F6FA", display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 550 }}>
            {x.label}<span className="num" style={{ letterSpacing: 0, minWidth: 24, height: 24, padding: "0 7px", borderRadius: 999, background: "#fff", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 650, color: "var(--gray)" }}>{x.count}</span>
          </button>
        ))}
      </div>
    );
    if (c === "people" && list.length > 2) return (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
        {list.map((x) => (
          <button key={x.key} type="button" onClick={() => go(x.key)} style={{ ...soft, padding: "12px 6px", display: "grid", justifyItems: "center", gap: 4 }} aria-label={`${x.label}, ${records(x.count)}`}>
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
      <div style={{ position: "relative", height: 164, borderRadius: "var(--r-card)", overflow: "hidden", background: "linear-gradient(135deg, #1747E6, #061657)" }}>
        <img src={hero} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        <span aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(11,18,32,0.05) 20%, rgba(11,18,32,0.74) 100%)" }} />
        <div style={{ position: "absolute", left: 16, right: 16, bottom: 14, color: "#fff" }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }} aria-label={`Activities: ${sports.map((s) => s.label).join(", ")}`}>
            {sports.slice(0, 3).map((s) => (
              <span key={s.key} title={s.label} style={{ width: 34, height: 34, borderRadius: "50%", background: "#fff", display: "grid", placeItems: "center", boxShadow: "0 2px 8px rgba(0,0,0,0.18)" }}>
                <SportIcon Icon={byId(s.key).Icon} size={19} />
              </span>
            ))}
            {sports.length > 3 && <span className="num" style={{ height: 34, minWidth: 34, padding: "0 9px", borderRadius: 999, background: "rgba(255,255,255,0.9)", color: "var(--ink)", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 700 }}>+{sports.length - 3}</span>}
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
              <button key={l} type="button" onClick={onMemories} style={{ ...soft, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, textAlign: "left" }} aria-label={`${plural(n, l.toLowerCase())}, open the gallery`}>
                <span style={{ width: 44, height: 44, borderRadius: 12, background: "#fff", color: BLUE, display: "grid", placeItems: "center" }}><I size={22} /></span>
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
        <button key={x.key} type="button" onClick={() => onOpen(x.key)} style={{ ...soft, display: "flex", alignItems: "center", gap: 12, padding: "8px 14px 8px 8px", textAlign: "left" }}>
          <ItemVisual it={x} size={40} round={round} />
          <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.label}</span>
          <span className="cap" style={{ fontSize: 13.5 }}>{records(x.count)}</span>
        </button>
      ))}
    </div>
  );
}

/* tiles that fit what is there: one or two lie wide, more share a row */
const soft = { background: "#F4F6FA", borderRadius: "var(--r-tile)" } as const;
function Tiles({ items, onOpen, sport }: { items: Item[]; onOpen: (key: string) => void; sport?: boolean }) {
  const icon = (x: Item, s: number) => sport ? <SportIcon Icon={byId(x.key).Icon} size={s} /> : x.feelImg ? <img src={x.feelImg} alt="" style={{ width: s + 4, height: s + 4 }} /> : x.Icon ? <x.Icon size={s} color={BLUE} /> : null;
  if (items.length <= 2) return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`, gap: 8 }}>
      {items.map((x) => (
        <button key={x.key} type="button" onClick={() => onOpen(x.key)} aria-label={`${x.label}, ${records(x.count)}`}
          style={{ ...soft, padding: "12px 14px", display: "flex", alignItems: "center", gap: 12, textAlign: "left" }}>
          <span style={{ width: 40, height: 40, borderRadius: 12, background: "#fff", display: "grid", placeItems: "center", flex: "none" }}>{icon(x, 22)}</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 14.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.label}</span>
            <span className="cap num" style={{ letterSpacing: 0 }}>{records(x.count)}</span>
          </span>
          <CaretRight size={15} color="var(--gray-2)" aria-hidden />
        </button>
      ))}
    </div>
  );
  const cols = Math.min(items.length, sport ? 4 : 5);
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 6 }}>
      {items.map((x) => (
        <button key={x.key} type="button" onClick={() => onOpen(x.key)} aria-label={`${x.label}, ${records(x.count)}`}
          style={{ ...soft, padding: "12px 6px", display: "grid", justifyItems: "center", alignContent: "start", gap: 3 }}>
          {icon(x, 24)}
          <b className="num" style={{ fontSize: 18, letterSpacing: 0, marginTop: 3 }}>{x.count}</b>
          <span className="cap" lang="en" style={{ fontSize: cols > 4 ? 11 : 11.5, textAlign: "center", lineHeight: 1.2, maxWidth: "100%", hyphens: "auto", WebkitHyphens: "auto" }}>{x.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- Analytics: six metrics, each for the sports that count it ---------- */
type Bucket = { from: Date; to: Date; tip: string; axis: string };
const dShort = (d: Date) => `${d.getDate()} ${d.toLocaleDateString("en-GB", { month: "short" }).slice(0, 3)}`;
const dLong = (d: Date) => `${dShort(d)} ${d.getFullYear()}`;
function bucketsOf(start: Date, end: Date): Bucket[] {
  const days = (end.getTime() - start.getTime()) / 864e5;
  const out: Bucket[] = [];
  const next = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  if (days <= 14) {
    for (let d = dayStart(start); d <= end; d = next(d, 1))
      out.push({ from: d, to: next(d, 1), tip: `${d.toLocaleDateString("en-GB", { weekday: "short" })}, ${dLong(d)}`, axis: days <= 7 ? d.toLocaleDateString("en-GB", { weekday: "narrow" }) : String(d.getDate()) });
  } else if (days <= 200) {
    // weeks start on Monday; the axis names each month where it begins
    let d = dayStart(start); d = next(d, -((d.getDay() + 6) % 7));
    for (; d <= end; d = next(d, 7)) {
      const e = next(d, 6), turns = d.getDate() === 1 || e.getMonth() !== d.getMonth();
      out.push({ from: d, to: next(d, 7), tip: d.getMonth() === e.getMonth() ? `${d.getDate()} – ${dLong(e)}` : `${dShort(d)} – ${dLong(e)}`, axis: turns ? e.toLocaleDateString("en-GB", { month: "short" }).slice(0, 3).toUpperCase() : "" });
    }
  } else {
    for (let d = new Date(start.getFullYear(), start.getMonth(), 1); d <= end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1))
      out.push({ from: d, to: new Date(d.getFullYear(), d.getMonth() + 1, 1), tip: d.toLocaleDateString("en-GB", { month: "long", year: "numeric" }), axis: d.toLocaleDateString("en-GB", { month: "short" }).slice(0, 3).toUpperCase() });
  }
  return out;
}
function fmtM(m: AMetric, v: number, short = false) {
  const k = (n: number) => (n >= 1000 ? `${fmtN(Math.round(n / 100) / 10)}k` : fmtN(Math.round(n)));
  switch (m) {
    case "distance": return `${fmtN(v >= 100 || (short && v >= 10) ? Math.round(v) : Math.round(v * 10) / 10)}${short ? "" : " km"}`;
    case "duration": return `${fmtN(Math.round(v * 10) / 10)}${short ? "" : " h"}`;
    case "sessions": return fmtN(v);
    case "steps": case "skips": return short ? k(v) : fmtN(Math.round(v));
    case "weight": return `${fmtN(Math.round(v * 10) / 10)}${short ? "" : " kg"}`;
  }
}

type Period = { title: string; recs: Rec[] };
const RANGE_CHIPS: [Span, string][] = [["7d", "7D"], ["1m", "1M"], ["3m", "3M"], ["6m", "6M"], ["ytd", "YTD"], ["1y", "1Y"], ["all", "All"]];
const PRIOR: Partial<Record<Span, string>> = { "7d": "the 7 days before", "1m": "the month before", "3m": "the three months before", "6m": "the six months before", ytd: "the same stretch last year", "1y": "the year before" };
const THING: Record<AMetric, string> = { distance: "distance", duration: "time", sessions: "sessions", steps: "steps", skips: "skips", weight: "weigh-ins" };

function Analytics({ cat, recs, dates, setDates, onPeriod }: { cat: CatId; recs: Rec[]; dates: Dates; setDates: (d: Dates) => void; onPeriod: (p: Period) => void }) {
  const sports = sportsIn(recs);
  const avail = AMETRICS.filter((m) => sports.some((a) => counts(a, m.id)));
  const [metric, setMetric] = useState<AMetric>(avail[0]?.id ?? "sessions");
  const m = avail.find((x) => x.id === metric) ?? avail[0];
  const [sel, setSel] = useState<string[]>([]);
  const [at, setAt] = useState<number | null>(null);
  if (!m) return <p className="meta" style={{ textAlign: "center", padding: "40px 0" }}>Nothing to chart yet.</p>;
  // the sports that count this metric; picking a metric starts again from all of them
  const options = sports.filter((a) => counts(a, m.id));
  const pick = sel.filter((a) => options.includes(a));
  const acts = pick.length ? pick : options;
  const mineM = recs.filter((r) => acts.includes(r.activity));
  const { start, end } = bounds(dates, recs);
  const inR = mineM.filter((r) => r.date >= start && r.date <= end);
  const sum = (rs: Rec[]) => rs.reduce((n, r) => n + valueOf(r, m.id), 0);
  const bks = bucketsOf(start, end).map((b) => {
    const rs = inR.filter((r) => r.date >= b.from && r.date < b.to);
    return { ...b, rs, v: m.avg ? (rs.length ? sum(rs) / rs.length : NaN) : sum(rs) };
  }).filter((b) => !m.avg || !isNaN(b.v));
  const total = sum(inR);
  const unit = m.id === "duration" ? "h" : m.id === "sessions" ? "" : m.unit;
  const show = (v: number) => `${fmtM(m.id, v, true)}${unit ? ` ${unit}` : ""}`;
  const isToday = end.toDateString() === new Date().toDateString();
  const span = `${dLong(start)} – ${isToday ? "Today" : dLong(end)}`;
  const choose = (i: number | null) => setAt(i);
  const picked = at !== null && bks[at] ? bks[at] : null;

  // the period before, the same length, for the summary
  const len = end.getTime() - start.getTime();
  const prior = dates.span === "ytd"
    ? mineM.filter((r) => r.date >= new Date(start.getFullYear() - 1, 0, 1) && r.date <= new Date(end.getFullYear() - 1, end.getMonth(), end.getDate(), 23, 59))
    : mineM.filter((r) => r.date >= new Date(start.getTime() - len) && r.date < start);
  const range = SPAN_TEXT[dates.span];
  const theRange = dates.span === "ytd" ? "this year so far" : `the ${range}`, TheRange = dates.span === "ytd" ? "So far this year" : `In the ${range}`;
  const kgFirst = inR[inR.length - 1]?.kg, kgLast = inR[0]?.kg;
  const glance = !inR.length ? `You haven't logged any ${THING[m.id]} in ${theRange}.`
    : m.avg ? `Over ${theRange} your weight went from ${fmtN(kgFirst ?? 0)} kg to ${fmtN(kgLast ?? 0)} kg across ${plural(inR.length, "weigh-in")}.`
    : (() => {
        const now = m.id === "sessions" ? plural(inR.length, "session") : show(total);
        const before = m.id === "sessions" ? prior.length : sum(prior);
        if (dates.span === "all" || dates.span === "custom" || !PRIOR[dates.span]) return `In ${dates.span === "all" ? "all" : "these dates"} you logged ${now} across ${plural(inR.length, "session")}.`;
        if (!before) return `${TheRange} you logged ${now}. Nothing was logged in ${PRIOR[dates.span]}.`;
        const pct = Math.round(((m.id === "sessions" ? inR.length : total) - before) / before * 100);
        const then = m.id === "sessions" ? plural(before, "session") : show(before);
        return pct === 0 ? `${TheRange} you logged ${now}, the same as ${PRIOR[dates.span]}.`
          : `${TheRange} you logged ${now}, ${pct > 0 ? "up" : "down"} ${Math.abs(pct)}% from ${then} in ${PRIOR[dates.span]}.`;
      })();
  const headLabel = m.avg ? "Latest weigh-in" : m.id === "sessions" ? "Sessions" : `Total ${m.label.toLowerCase()}`;
  const headValue = m.avg ? (kgLast ?? 0) : m.id === "sessions" ? inR.length : total;
  const chip = (on: boolean) => ({ flex: "none", height: 36, padding: "0 15px", borderRadius: 999, fontSize: 14, fontWeight: on ? 650 : 500, background: on ? BLUE : "#fff", color: on ? "#fff" : "var(--ink)", border: `1px solid ${on ? BLUE : "var(--line)"}` } as const);

  return (
    <>
      {/* activity, then the metric */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {/* always say which activity the chart is for: a dropdown when there is a choice, a plain pill when there is one */}
        <div style={{ flex: "none" }}>
          {cat !== "activities" && options.length > 1
            ? <ActDrop options={options} sel={pick} onChange={(v) => { setSel(v); choose(null); }} countOf={(a) => recs.filter((r) => r.activity === a && r.date >= start && r.date <= end).length} />
            : <span aria-label={`Activity: ${byId(options[0]).name}`} style={{ height: 36, padding: "0 13px 0 11px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, background: "var(--blue-50)", color: BLUE, border: "1px solid var(--line)", whiteSpace: "nowrap" }}>
                <SportIcon Icon={byId(options[0]).Icon} size={15} />{byId(options[0]).name}
              </span>}
        </div>
        <div role="radiogroup" aria-label="Metric" style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none", flex: 1, marginRight: -20, paddingRight: 20 }}>
          {avail.map((x) => <button key={x.id} type="button" role="radio" aria-checked={x.id === m.id} onClick={() => { setMetric(x.id); setSel([]); choose(null); }} style={chip(x.id === m.id)}>{x.label}</button>)}
        </div>
      </div>

      {/* the total, or the point being read */}
      <div style={{ minHeight: 92, marginTop: 18 }}>
        {picked ? (
          <button type="button" onClick={() => picked.rs.length && onPeriod({ title: picked.tip, recs: picked.rs })} aria-label={`${show(picked.v)}, ${picked.tip}${picked.rs.length ? ", open records" : ""}`}
            style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "12px 14px", borderRadius: "var(--r-tile)", background: "#F4F6FA", textAlign: "left" }}>
            <span style={{ flex: 1 }}>
              <b className="num" style={{ display: "block", fontSize: 28, lineHeight: 1.15, letterSpacing: "-0.01em" }}>{m.id === "sessions" ? plural(picked.rs.length, "session") : show(picked.v)}</b>
              <span className="cap" style={{ fontSize: 13.5 }}>{picked.tip}{picked.rs.length ? ` · ${plural(picked.rs.length, "record")}` : ""}</span>
            </span>
            {picked.rs.length > 0 && <CaretRight size={20} color="var(--ink)" aria-hidden />}
          </button>
        ) : (
          <>
            <p style={{ fontSize: 15, fontWeight: 650 }}>{headLabel}</p>
            <p style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
              <b className="num" style={{ fontSize: 40, lineHeight: 1.15, letterSpacing: "-0.02em" }}>{m.id === "sessions" ? fmtN(headValue) : fmtM(m.id, headValue, true)}</b>
              {unit && <span style={{ fontSize: 22, fontWeight: 700 }}>{unit}</span>}
            </p>
            <p className="cap" style={{ fontSize: 13.5 }}>{span}</p>
          </>
        )}
      </div>

      <ProgressChart key={`${m.id}-${dates.span}-${acts.join()}`} bks={bks} at={at} onAt={choose} fmt={(v) => `${fmtM(m.id, v, true)}${unit && unit !== "steps" && unit !== "skips" ? ` ${unit}` : ""}`} fromZero={!m.avg} />

      {/* the dates, under the chart */}
      <div role="radiogroup" aria-label="Dates" style={{ display: "flex", justifyContent: "space-between", gap: 2, marginTop: 12 }}>
        {RANGE_CHIPS.map(([v, l]) => {
          const on = dates.span === v;
          return <button key={v} type="button" role="radio" aria-checked={on} aria-label={SPANS.find((x) => x[0] === v)![1]} onClick={() => { setDates({ ...dates, span: v }); choose(null); }}
            style={{ height: 34, minWidth: 40, padding: "0 10px", borderRadius: 999, fontSize: 13.5, fontWeight: 700, background: on ? BLUE : "transparent", color: on ? "#fff" : BLUE }}>{l}</button>;
        })}
      </div>

      <div style={{ marginTop: 18, padding: "16px 16px 18px", borderRadius: "var(--r-card)", background: "#F4F6FA" }}>
        <p style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14.5, fontWeight: 600 }}>
          {acts.length === 1 ? <SportIcon Icon={byId(acts[0]).Icon} size={18} /> : <ChartLine size={18} color={BLUE} aria-hidden />}Your progress at a glance
        </p>
        <p style={{ fontSize: 15.5, lineHeight: 1.45, marginTop: 8 }}>{glance}</p>
      </div>
    </>
  );
}

/* a line through every bucket; touch or drag to read one */
function ProgressChart({ bks, at, onAt, fmt, fromZero }: { bks: { v: number; axis: string }[]; at: number | null; onAt: (i: number | null) => void; fmt: (n: number) => string; fromZero?: boolean }) {
  const W = 320, H = 200, L = 8, R = 46, T = 10, B = 26;
  const ref = useRef<SVGSVGElement>(null);
  if (bks.length < 2) return <p className="meta" style={{ padding: "40px 0", textAlign: "center" }}>One more record will draw a line.</p>;
  const ys = bks.map((b) => b.v), hi = Math.max(...ys, 0), lo = Math.min(...ys);
  const niceStep = (v: number) => { const e = 10 ** Math.floor(Math.log10(Math.max(v, 1e-6))); const f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; };
  // nothing logged: a plain 0, 2, 4, 6 scale, so the flat line still reads as zero
  const step = fromZero ? (hi > 0 ? niceStep(hi / 3) : 2) : niceStep(Math.max((hi - lo) / 3, 0.2));
  const y0 = fromZero ? 0 : Math.floor(lo / step) * step, y1 = fromZero ? step * 3 : Math.max(y0 + step * 3, Math.ceil(hi / step) * step);
  const ticks = Array.from({ length: Math.round((y1 - y0) / step) + 1 }, (_, k) => y0 + k * step);
  const X = (i: number) => L + 6 + ((W - L - R - 12) * i) / (bks.length - 1);
  const Y = (v: number) => T + (H - T - B) * (1 - (v - y0) / (y1 - y0));
  const line = bks.map((b, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(b.v).toFixed(1)}`).join(" ");
  const dots = bks.length <= 16;
  const every = Math.max(1, Math.ceil(bks.filter((b) => b.axis).length / 7));
  let shown = 0;
  const read = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W;
    onAt(Math.max(0, Math.min(bks.length - 1, Math.round(((x - L - 6) / (W - L - R - 12)) * (bks.length - 1)))));
  };
  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Chart: ${bks.map((b) => fmt(b.v)).join(", ")}. Touch the chart to read a point.`}
      onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); read(e); }} onPointerMove={(e) => { if (e.buttons) read(e); }}
      style={{ display: "block", marginTop: 6, overflow: "visible", touchAction: "pan-y", cursor: "pointer" }}>
      <defs><linearGradient id="pc-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0054FB" stopOpacity="0.22" /><stop offset="1" stopColor="#0054FB" stopOpacity="0.02" /></linearGradient></defs>
      {ticks.map((v) => <g key={v}><line x1={L} x2={W - R + 4} y1={Y(v)} y2={Y(v)} stroke="#E8ECF2" /><text x={W - R + 10} y={Y(v) + 4} fontSize="11" fill="#475467">{fmt(v)}</text></g>)}
      <path d={`${line} L${X(bks.length - 1)} ${Y(y0)} L${X(0)} ${Y(y0)} Z`} fill="url(#pc-fill)" />
      <motion.path d={line} fill="none" stroke="#0054FB" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease: "easeOut" }} />
      {at !== null && bks[at] && <line x1={X(at)} x2={X(at)} y1={-8} y2={Y(bks[at].v)} stroke="#0B1220" strokeWidth="1.5" />}
      {bks.map((b, i) => {
        const on = i === at, lab = b.axis && (shown++ % every === 0);
        return (
          <g key={i}>
            {on && <circle cx={X(i)} cy={Y(b.v)} r="11" fill="#0054FB" opacity="0.16" />}
            {(dots || on) && <circle cx={X(i)} cy={Y(b.v)} r={on ? 5 : 3.6} fill={on ? "#0054FB" : "#fff"} stroke="#0054FB" strokeWidth="2" />}
            {lab && <text x={X(i)} y={H - 6} fontSize="11" textAnchor="middle" fill="#475467">{b.axis}</text>}
          </g>
        );
      })}
    </svg>
  );
}

/* one stretch of the chart: its totals and its records */
const hm = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}h ${min % 60}m` : `${min}m`);
function PeriodSheet({ p, onClose, go }: { p: Period; onClose: () => void; go: (r: Route) => void }) {
  const km = p.recs.reduce((n, r) => n + (r.km ?? 0), 0), min = p.recs.reduce((n, r) => n + r.min, 0), elev = p.recs.reduce((n, r) => n + r.elev, 0);
  const kg = p.recs.filter((r) => r.kg);
  const stats: [string, string][] = kg.length === p.recs.length
    ? [["Average", `${fmtN(Math.round((kg.reduce((n, r) => n + (r.kg ?? 0), 0) / kg.length) * 10) / 10)} kg`], ["Weigh-ins", fmtN(kg.length)]]
    : [...(km ? [["Distance", `${fmtN(Math.round(km * 100) / 100)} km`] as [string, string]] : [["Sessions", fmtN(p.recs.length)] as [string, string]]), ["Time", hm(min)], ...(elev ? [["Elev gain", `${fmtN(elev)} m`] as [string, string]] : [])];
  return (
    <Sheet id="period" title={p.title} onClose={onClose} expandable>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${stats.length}, auto)`, justifyContent: "start", columnGap: 26, margin: "6px -20px 0", padding: "16px 20px", background: "#F4F6FA" }}>
        {stats.map(([l, v]) => <span key={l}><span className="cap" style={{ display: "block" }}>{l}</span><b className="num" style={{ fontSize: 19, letterSpacing: 0 }}>{v}</b></span>)}
      </div>
      <RecordList recs={p.recs} onOpen={() => go("summary")} byMonth={false} />
    </Sheet>
  );
}

/* ---------- Records: the list, or the photos and videos ---------- */
type RSort = "new" | "old" | "dist" | "time";
export type Media = { id: string; src: string; video: boolean; r: Rec };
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
  const sorts: [RSort, string][] = [["new", "Newest"], ["old", "Oldest"], ...(shown.some((r) => r.km) ? [["dist", "Farthest"] as [RSort, string]] : []), ["time", "Longest"]];
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
        <DatePick value={dates} onChange={setDates} />
        {cat !== "activities" && options.length > 1 && <ActDrop options={options} sel={pick} onChange={setSel} countOf={(a) => inDates.filter((r) => r.activity === a).length} />}
        {view === "list" && <Picker label="Sort" value={sort} onChange={setSort} options={sorts} Icon={ArrowsDownUp} />}
        <div role="radiogroup" aria-label="View" style={{ display: "flex", gap: 2, padding: 2, borderRadius: 999, background: "#EEF1F6", marginLeft: "auto", order: 2 }}>
          {([["list", ListBullets, "List"], ["gallery", ImageSquare, "Gallery"]] as const).map(([v, I, l]) => (
            <button key={v} type="button" role="radio" aria-checked={view === v} aria-label={l} onClick={() => setView(v)}
              style={{ width: 36, height: 32, borderRadius: 999, display: "grid", placeItems: "center", background: view === v ? "#fff" : "transparent", color: view === v ? BLUE : "var(--gray)", boxShadow: view === v ? "0 1px 3px rgba(11,18,32,0.12)" : "none" }}><I size={19} weight={view === v ? "bold" : "regular"} /></button>
          ))}
        </div>
      </div>
      
      {!shown.length && <NotFound compact title="No records in these dates" body="Pick wider dates to see more." />}

      {view === "list" ? (
        <div style={{ marginTop: 2 }}>
          <RecordList recs={sorted.slice(0, more)} onOpen={() => go("summary")} byMonth={sort === "new" || sort === "old"} />
          {sorted.length > more && <button type="button" className="btn btn-soft" style={{ width: "100%", marginTop: 12 }} onClick={() => setMore(more + 20)}>Show {Math.min(20, sorted.length - more)} more</button>}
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
export function MediaViewer({ m, onClose, go }: { m: Media; onClose: () => void; go: (r: Route) => void }) {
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

