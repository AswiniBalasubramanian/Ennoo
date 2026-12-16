import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, MagnifyingGlass, CaretRight, CaretDown, CaretUp, SlidersHorizontal, MapPin, CalendarBlank, ListBullets, ImageSquare, Images, VideoCamera, Clock, Mountains, ChartLineUp, ChartBar, ArrowsDownUp, Play, Check } from "@phosphor-icons/react";
import { StatusBar, SportIcon, type Route } from "../components";
import { Sheet } from "../sheet";
import { byId } from "../data";
import { goalPhoto } from "./Onboarding";
import { RECORDS, CATS, catOf, itemsOf, itemFor, matches, openItem, browseAt, type CatId, type Item, type Rec } from "../browse";

/* ---------- shared bits ---------- */
const BLUE = "var(--blue)";
const fmtN = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 1 });
const plural = (n: number, one: string, many = `${one}s`) => `${fmtN(n)} ${n === 1 ? one : many}`;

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

function TopBar({ title, sub, onBack, right }: { title: React.ReactNode; sub?: React.ReactNode; onBack: () => void; right?: React.ReactNode }) {
  return (
    <header className="pad" style={{ paddingTop: 52, paddingBottom: 6, display: "grid", gridTemplateColumns: "44px 1fr 44px", alignItems: "center", gap: 8 }}>
      <button className="icon-btn" aria-label="Back" onClick={onBack} style={{ width: 44, height: 44 }}><ArrowLeft size={20} /></button>
      <div style={{ textAlign: "center", minWidth: 0 }}>
        <h1 style={{ fontSize: 19, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</h1>
        {sub && <p className="cap" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 4, marginTop: 1 }}>{sub}</p>}
      </div>
      {right ?? <span />}
    </header>
  );
}

/* a native select dressed as a pill, so it works with keyboards and screen readers */
function Picker<T extends string>({ value, options, onChange, label, Icon, wide }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string; Icon?: typeof CaretDown; wide?: boolean }) {
  return (
    <label style={{ position: "relative", display: "flex", alignItems: "center", height: wide ? 48 : 36, flex: wide ? 1 : "none", minWidth: 0,
      borderRadius: wide ? 14 : 999, border: "1px solid var(--line)", background: wide ? "#F7F9FC" : "var(--blue-50)", color: wide ? "var(--ink)" : BLUE }}>
      {Icon && <Icon size={wide ? 19 : 15} style={{ position: "absolute", left: wide ? 14 : 12, pointerEvents: "none" }} aria-hidden />}
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}
        style={{ appearance: "none", WebkitAppearance: "none", border: 0, background: "transparent", color: "inherit", font: "inherit", fontSize: wide ? 15.5 : 13, fontWeight: wide ? 600 : 600,
          height: "100%", width: "100%", padding: `0 ${wide ? 40 : 30}px 0 ${Icon ? (wide ? 44 : 32) : 14}px`, cursor: "pointer" }}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <CaretDown size={14} weight="bold" style={{ position: "absolute", right: wide ? 16 : 11, pointerEvents: "none" }} aria-hidden />
    </label>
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
  const noun = cat.id === "people" ? (all.length === 1 ? "person" : "people") : cat.id === "feel" ? "moods" : cat.id === "time" ? "times" : cat.id === "marks" ? "types" : cat.label.toLowerCase();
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
          <button key={it.key} type="button" onClick={() => { openItem(cat.id, it.key); go("browseitem"); }} aria-label={`${it.label}, ${plural(it.count, "activity", "activities")}`}
            style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", textAlign: "left", padding: "12px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
            <ItemVisual it={it} size={cat.id === "locations" || cat.id === "gear" ? 52 : 44} round={cat.id === "people"} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 15.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.label}</span>
              {it.sub === "Primary goal" && <span style={{ display: "inline-block", marginTop: 3, padding: "1px 8px", borderRadius: 999, background: "var(--blue-50)", color: BLUE, fontSize: 11, fontWeight: 650 }}>Primary goal</span>}
              <span className="cap" style={{ display: "block", marginTop: 1 }}>{plural(it.count, "activity", "activities")}</span>
            </span>
            <CaretRight size={16} color="var(--gray-2)" aria-hidden />
          </button>
        ))}
        {!list.length && <p className="meta" style={{ padding: "24px 0", textAlign: "center" }}>Nothing called “{q}”.</p>}
      </div>
    </div>
  );
}

/* ---------- time ranges ---------- */
type Range = "all" | "month" | "3m" | "year";
const RANGES: [Range, string][] = [["all", "All time"], ["month", "This month"], ["3m", "Last 3 months"], ["year", "This year"]];
function inRange(r: Rec, range: Range) {
  const now = new Date();
  if (range === "all") return true;
  if (range === "month") return r.date.getFullYear() === now.getFullYear() && r.date.getMonth() === now.getMonth();
  if (range === "year") return r.date.getFullYear() === now.getFullYear();
  return r.date.getTime() >= new Date(now.getFullYear(), now.getMonth() - 3, now.getDate()).getTime();
}
const monthYear = (d: Date) => d.toLocaleDateString("en-GB", { month: "short", year: "numeric" });

/* ---------- an item: Overview, Analytics, Records ---------- */
type Tab = "overview" | "analytics" | "records";
export function BrowseItem({ go }: { go: (r: Route) => void }) {
  const start = browseAt();
  // items opened from inside an item stack up, so Back steps out one at a time
  const [stack, setStack] = useState<{ cat: CatId; key: string }[]>([{ cat: start.cat, key: start.key ?? "" }]);
  const cur = stack[stack.length - 1];
  const [tab, setTab] = useState<Tab>("overview");
  const [range, setRange] = useState<Range>("all");
  const [view, setView] = useState<"list" | "gallery">("list");
  const [filter, setFilter] = useState(false);
  const cat = catOf(cur.cat), it = itemFor(cur.cat, cur.key);
  const mine = useMemo(() => RECORDS.filter((r) => matches(r, cur.cat, cur.key)), [cur.cat, cur.key]);
  const shown = mine.filter((r) => inRange(r, range));
  const open = (c: CatId, key: string) => { openItem(c, key); setStack((s) => [...s, { cat: c, key }]); setTab("overview"); setRange("all"); };
  const back = () => { if (stack.length > 1) { setStack((s) => s.slice(0, -1)); setTab("overview"); } else go(start.from === "search" ? "search" : "browse"); };
  const sub = cur.cat === "locations" ? <><MapPin size={13} weight="fill" aria-hidden />{it.sub ? `${it.sub} · ` : ""}Location</> : cat.one;
  const tabs: [Tab, string][] = [["overview", "Overview"], ["analytics", "Analytics"], ["records", `Records (${shown.length})`]];
  return (
    <>
    <div className="body" style={{ background: "#fff" }}>
      <div style={{ position: "sticky", top: 0, zIndex: 5, background: "#fff" }}>
        <StatusBar />
        <TopBar title={it.label} sub={sub} onBack={back}
          right={<button className="icon-btn" aria-label={`Filter, ${RANGES.find((x) => x[0] === range)![1]}`} onClick={() => setFilter(true)} style={{ width: 44, height: 44, color: BLUE, position: "relative" }}>
            <SlidersHorizontal size={20} />{range !== "all" && <span style={{ position: "absolute", top: 9, right: 9, width: 8, height: 8, borderRadius: "50%", background: BLUE, border: "2px solid #fff" }} />}
          </button>} />
        <div role="tablist" aria-label={`${it.label} views`} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", borderBottom: "1px solid var(--line)", margin: "4px 0 0" }}>
          {tabs.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              style={{ height: 46, fontSize: 15, fontWeight: tab === id ? 650 : 500, color: tab === id ? BLUE : "var(--gray)", borderBottom: `3px solid ${tab === id ? BLUE : "transparent"}`, marginBottom: -1 }}>{label}</button>
          ))}
        </div>
      </div>
      <div className="pad" style={{ paddingTop: 14, paddingBottom: 48 }}>
        {tab === "overview" && <Overview it={it} cat={cur.cat} recs={shown} all={mine} onOpen={open} onMemories={() => { setTab("records"); setView("gallery"); }} />}
        {tab === "analytics" && <Analytics recs={mine} range={range} setRange={setRange} />}
        {tab === "records" && <Records recs={shown} range={range} setRange={setRange} view={view} setView={setView} go={go} />}
      </div>
    </div>
    <AnimatePresence>
      {filter && (
        <Sheet id="browse-filter" title="Filter" sub="Choose the time to look at. It applies to every tab." onClose={() => setFilter(false)}>
          <div role="radiogroup" aria-label="Time range" style={{ marginTop: 10 }}>
            {RANGES.map(([v, l]) => (
              <button key={v} type="button" role="radio" aria-checked={range === v} onClick={() => { setRange(v); setFilter(false); }}
                style={{ display: "flex", alignItems: "center", width: "100%", height: 52, borderBottom: "1px solid var(--line)", fontSize: 15.5, fontWeight: range === v ? 650 : 500, color: range === v ? BLUE : "var(--ink)" }}>
                <span style={{ flex: 1, textAlign: "left" }}>{l}</span>{range === v && <Check size={18} weight="bold" />}
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </AnimatePresence>
    </>
  );
}

/* ---------- Overview ---------- */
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

const tile = { border: "1px solid var(--line)", borderRadius: 16, background: "#fff" } as const;
function Overview({ it, cat, recs, all, onOpen, onMemories }: { it: Item; cat: CatId; recs: Rec[]; all: Rec[]; onOpen: (c: CatId, key: string) => void; onMemories: () => void }) {
  const [openSec, setOpenSec] = useState<Record<string, boolean>>({});
  const tog = (k: string) => setOpenSec((s) => ({ ...s, [k]: !s[k] }));
  const first = recs[recs.length - 1]?.date, last = recs[0]?.date;
  const hero = it.img ?? (it.sport ? goalPhoto(it.sport).src : undefined);
  const list = (c: CatId) => itemsOf(c, recs);
  const photos = recs.reduce((n, r) => n + r.photos.length, 0), videos = recs.reduce((n, r) => n + r.videos, 0);
  const show = (c: CatId) => c !== cat;
  const cut = (c: string, arr: Item[], n: number) => (openSec[c] ? arr : arr.slice(0, n));
  if (!recs.length) return <p className="meta" style={{ textAlign: "center", padding: "40px 0" }}>No activities in this time range. {all.length ? "Try All time." : ""}</p>;
  return (
    <>
      {/* hero: the picture of the item, how many activities and since when */}
      <div style={{ position: "relative", height: 156, borderRadius: 20, overflow: "hidden", background: "linear-gradient(135deg, #1747E6, #061657)" }}>
        {hero && <img src={hero} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
        <span aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(11,18,32,0) 30%, rgba(11,18,32,0.7) 100%)" }} />
        <div style={{ position: "absolute", left: 16, right: 16, bottom: 14, display: "flex", alignItems: "center", gap: 12, color: "#fff" }}>
          <span style={{ width: 48, height: 48, borderRadius: "50%", background: BLUE, border: "2px solid rgba(255,255,255,0.85)", display: "grid", placeItems: "center", flex: "none" }}>
            {it.sport ? <SportIcon Icon={byId(it.sport).Icon} size={24} selected /> : it.feelImg ? <img src={it.feelImg} alt="" style={{ width: 30, height: 30 }} /> : it.initial ? <b style={{ fontSize: 20 }}>{it.initial}</b> : (() => { const I = it.Icon ?? MapPin; return <I size={24} />; })()}
          </span>
          <span>
            <span style={{ display: "block", fontSize: 21, fontWeight: 700 }}>{plural(recs.length, "activity", "activities")}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13.5, opacity: 0.92 }}><CalendarBlank size={14} aria-hidden />{first && last ? `${monthYear(first)} – ${monthYear(last)}` : ""}</span>
          </span>
        </div>
      </div>

      {show("activities") && (() => { const a = list("activities"); return (
        <Section title="Activities" count={a.length} unit={a.length === 1 ? "type" : "types"} more={a.length > 4} open={openSec.a} onToggle={() => tog("a")}>
          <div style={{ display: "grid", gridTemplateColumns: openSec.a ? "repeat(3, 1fr)" : `repeat(${Math.min(4, a.length)}, 1fr)`, gap: 8 }}>
            {cut("a", a, 4).map((x) => (
              <button key={x.key} type="button" onClick={() => onOpen("activities", x.key)} style={{ ...tile, padding: "12px 4px", display: "grid", justifyItems: "center", gap: 2 }} aria-label={`${x.label}, ${x.count}`}>
                <SportIcon Icon={byId(x.key).Icon} size={24} /><b className="num" style={{ fontSize: 18, letterSpacing: 0, marginTop: 4 }}>{x.count}</b>
                <span className="cap" style={{ fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>{x.label}</span>
              </button>
            ))}
          </div>
        </Section>); })()}

      {show("locations") && (() => { const a = list("locations"); return a.length > 0 && (
        <Section title="Locations" count={a.length} unit={a.length === 1 ? "place" : "places"} more={a.length > 3} open={openSec.l} onToggle={() => tog("l")}>
          <Rows items={cut("l", a, 3)} onOpen={(k) => onOpen("locations", k)} />
        </Section>); })()}

      {show("gear") && (() => { const a = list("gear"); return a.length > 0 && (
        <Section title="Gear used" count={a.length} unit={a.length === 1 ? "item" : "items"} more={a.length > 3} open={openSec.g} onToggle={() => tog("g")}>
          <Rows items={cut("g", a, 3)} onOpen={(k) => onOpen("gear", k)} />
        </Section>); })()}

      {show("people") && (() => { const a = list("people"); return a.length > 0 && (
        <Section title="People" count={a.length} unit={a.length === 1 ? "person" : "people"} more={a.length > 3} open={openSec.p} onToggle={() => tog("p")}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
            {cut("p", a, 3).map((x) => (
              <button key={x.key} type="button" onClick={() => onOpen("people", x.key)} style={{ ...tile, padding: "12px 6px", display: "grid", justifyItems: "center", gap: 4 }} aria-label={`${x.label}, ${x.count}`}>
                <ItemVisual it={x} size={38} round /><span style={{ fontSize: 14, fontWeight: 600 }}>{x.label}</span><span className="num cap" style={{ letterSpacing: 0 }}>{x.count}</span>
              </button>
            ))}
          </div>
        </Section>); })()}

      {show("tags") && (() => { const a = list("tags"); return a.length > 0 && (
        <Section title="Tags" count={a.length} unit={a.length === 1 ? "tag" : "tags"} more={a.length > 6} open={openSec.t} onToggle={() => tog("t")}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {cut("t", a, 6).map((x) => (
              <button key={x.key} type="button" onClick={() => onOpen("tags", x.key)} style={{ height: 36, padding: "0 13px", borderRadius: 999, border: "1px solid var(--line)", background: "#fff", display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 500 }}>
                {x.Icon && <x.Icon size={14} color={BLUE} aria-hidden />}{x.label} · <span className="num" style={{ letterSpacing: 0 }}>{x.count}</span>
              </button>
            ))}
          </div>
        </Section>); })()}

      {show("feel") && <Section title="How you felt" count={5} unit="moods"><Tiles items={list("feel")} cols={5} onOpen={(k) => onOpen("feel", k)} /></Section>}
      {show("marks") && <Section title="Marked days" count={4} unit="types"><Tiles items={list("marks")} cols={4} onOpen={(k) => onOpen("marks", k)} /></Section>}
      {show("time") && <Section title="Time of day" count={4} unit="times"><Tiles items={list("time")} cols={4} onOpen={(k) => onOpen("time", k)} /></Section>}

      {show("goals") && (() => { const a = list("goals"); return a.length > 0 && (
        <Section title="Linked goals" count={a.length} unit={a.length === 1 ? "goal" : "goals"} more={a.length > 3} open={openSec.o} onToggle={() => tog("o")}>
          <Rows items={cut("o", a, 3)} onOpen={(k) => onOpen("goals", k)} />
        </Section>); })()}

      <Section title="Memories">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {([[Images, photos, "Photo"], [VideoCamera, videos, "Video"]] as const).map(([I, n, l]) => (
            <button key={l} type="button" onClick={onMemories} style={{ ...tile, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, textAlign: "left" }}>
              <span style={{ width: 44, height: 44, borderRadius: 12, background: "var(--blue-50)", color: BLUE, display: "grid", placeItems: "center" }}><I size={22} /></span>
              <span><b className="num" style={{ display: "block", fontSize: 19, letterSpacing: 0 }}>{n}</b><span className="cap">{n === 1 ? l : `${l}s`}</span></span>
            </button>
          ))}
        </div>
      </Section>
    </>
  );
}

function Rows({ items, onOpen }: { items: Item[]; onOpen: (key: string) => void }) {
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {items.map((x) => (
        <button key={x.key} type="button" onClick={() => onOpen(x.key)} style={{ ...tile, display: "flex", alignItems: "center", gap: 12, padding: "8px 14px 8px 8px", textAlign: "left" }}>
          <ItemVisual it={x} size={40} />
          <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.label}</span>
          <span className="cap" style={{ fontSize: 13.5 }}>{plural(x.count, "activity", "activities")}</span>
        </button>
      ))}
    </div>
  );
}

function Tiles({ items, cols, onOpen }: { items: Item[]; cols: number; onOpen: (key: string) => void }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 6 }}>
      {items.map((x) => (
        <button key={x.key} type="button" onClick={() => onOpen(x.key)} disabled={!x.count} aria-label={`${x.label}, ${x.count}`}
          style={{ ...tile, padding: "10px 2px", display: "grid", justifyItems: "center", gap: 3, opacity: x.count ? 1 : 0.55 }}>
          {x.feelImg ? <img src={x.feelImg} alt="" style={{ width: 28, height: 28 }} /> : x.Icon && <x.Icon size={24} color={BLUE} />}
          <b className="num" style={{ fontSize: 16, letterSpacing: 0 }}>{x.count}</b>
          <span className="cap" style={{ fontSize: 11.5, textAlign: "center", lineHeight: 1.2 }}>{x.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- Analytics ---------- */
type Trend = "pace" | "distance" | "duration" | "elevation";
type Vol = "distance" | "duration" | "count";
const paceText = (m: number) => `${Math.floor(m)}:${String(Math.round((m % 1) * 60)).padStart(2, "0")}`;
function Analytics({ recs, range, setRange }: { recs: Rec[]; range: Range; setRange: (r: Range) => void }) {
  const inR = recs.filter((r) => inRange(r, range));
  const hasKm = inR.some((r) => r.km);
  const [trend, setTrend] = useState<Trend>("pace");
  const [vol, setVol] = useState<Vol>("distance");
  const t: Trend = !hasKm && (trend === "pace" || trend === "distance") ? "duration" : trend;
  const v: Vol = !hasKm && vol === "distance" ? "duration" : vol;
  // the last six activities, oldest first
  // pace and distance only compare like with like: the sport done most here
  const kmSports = inR.filter((r) => r.km).reduce<Record<string, number>>((m, r) => ({ ...m, [r.activity]: (m[r.activity] ?? 0) + 1 }), {});
  const main = Object.entries(kmSports).sort((a, b) => b[1] - a[1])[0]?.[0];
  const pts = inR.filter((r) => (t === "pace" || t === "distance" ? r.km && r.activity === main : true)).slice(0, 6).reverse();
  const val = (r: Rec) => (t === "pace" ? r.min / (r.km ?? 1) : t === "distance" ? r.km ?? 0 : t === "duration" ? r.min : r.elev);
  const fmtV = (n: number) => (t === "pace" ? paceText(n) : t === "distance" ? `${fmtN(n)}` : t === "duration" ? `${Math.round(n)}` : `${Math.round(n)}`);
  const of = main && Object.keys(kmSports).length > 1 ? ` · ${byId(main).name}` : "";
  const trendSub = { pace: `Pace per activity (min/km)${of}`, distance: `Distance per activity (km)${of}`, duration: "Time per activity (min)", elevation: "Elevation gain per activity (m)" }[t];
  // volume: weeks for a month, months otherwise
  const byWeek = range === "month";
  const buckets = new Map<string, { label: string; v: number; at: number }>();
  for (const r of inR) {
    const d = new Date(r.date);
    let key: string, label: string, at: number;
    if (byWeek) { const s = new Date(d); s.setDate(d.getDate() - ((d.getDay() + 6) % 7)); s.setHours(0, 0, 0, 0); const e = new Date(s.getTime() + 6 * 864e5); key = s.toDateString(); at = s.getTime(); label = `${s.getDate()}–${e.getDate()} ${e.toLocaleDateString("en-GB", { month: "short" })}`; }
    else { key = `${d.getFullYear()}-${d.getMonth()}`; at = new Date(d.getFullYear(), d.getMonth(), 1).getTime(); label = d.toLocaleDateString("en-GB", { month: "short" }); }
    const b = buckets.get(key) ?? { label, v: 0, at };
    b.v += v === "distance" ? r.km ?? 0 : v === "duration" ? r.min / 60 : 1;
    buckets.set(key, b);
  }
  const bars = [...buckets.values()].sort((a, b) => a.at - b.at).slice(-6);
  const volSub = `${{ distance: "Total distance", duration: "Total time", count: "Activities" }[v]} (${byWeek ? "weekly" : "monthly"})`;
  const volFmt = (n: number) => (v === "distance" ? `${Math.round(n)} km` : v === "duration" ? `${fmtN(Math.round(n * 10) / 10)} h` : `${n}`);
  return (
    <>
      <Picker wide label="Time range" value={range} onChange={setRange} options={RANGES} Icon={CalendarBlank} />
      {!inR.length ? <p className="meta" style={{ textAlign: "center", padding: "40px 0" }}>No activities in this time range.</p> : (<>
        <div style={{ ...tile, marginTop: 14, padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 36, height: 36, borderRadius: 10, background: "var(--blue-50)", color: BLUE, display: "grid", placeItems: "center" }}><ChartLineUp size={20} /></span>
            <h2 style={{ flex: 1, fontSize: 17, fontWeight: 700 }}>Metric trends</h2>
            <Picker label="Trend metric" value={t} onChange={setTrend} options={(hasKm ? [["pace", "Pace"], ["distance", "Distance"], ["duration", "Duration"], ["elevation", "Elevation"]] : [["duration", "Duration"], ["elevation", "Elevation"]]) as [Trend, string][]} />
          </div>
          <p className="cap" style={{ marginTop: 8 }}>{trendSub}</p>
          <LineChart pts={pts.map((r) => ({ x: r.date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), y: val(r) }))} fmt={fmtV} invert={t === "pace"} />
        </div>
        <div style={{ ...tile, marginTop: 12, padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 36, height: 36, borderRadius: 10, background: "var(--blue-50)", color: BLUE, display: "grid", placeItems: "center" }}><ChartBar size={20} /></span>
            <h2 style={{ flex: 1, fontSize: 17, fontWeight: 700 }}>Volume</h2>
            <Picker label="Volume metric" value={v} onChange={setVol} options={(hasKm ? [["distance", "Distance"], ["duration", "Duration"], ["count", "Activities"]] : [["duration", "Duration"], ["count", "Activities"]]) as [Vol, string][]} />
          </div>
          <p className="cap" style={{ marginTop: 8 }}>{volSub}</p>
          <BarChart bars={bars} fmt={volFmt} />
        </div>
      </>)}
    </>
  );
}

/* a line through the last few activities, each point labelled; the y axis shows four steps */
function LineChart({ pts, fmt, invert }: { pts: { x: string; y: number }[]; fmt: (n: number) => string; invert?: boolean }) {
  const W = 300, H = 170, L = 48, T = 24, B = 26;
  if (pts.length < 2) return <p className="meta" style={{ padding: "26px 0", textAlign: "center" }}>Log one more activity to see a trend.</p>;
  const ys = pts.map((p) => p.y), lo = Math.min(...ys), hi = Math.max(...ys), pad = (hi - lo || hi || 1) * 0.15;
  const y0 = lo - pad, y1 = hi + pad;
  const X = (i: number) => L + 10 + ((W - L - 26) * i) / (pts.length - 1);
  const Y = (v: number) => T + (H - T - B) * (invert ? (v - y0) / (y1 - y0) : 1 - (v - y0) / (y1 - y0));
  const line = pts.map((p, i) => `${i ? "L" : "M"}${X(i)} ${Y(p.y)}`).join(" ");
  const ticks = [0, 1, 2, 3].map((k) => y0 + ((y1 - y0) * k) / 3);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Trend: ${pts.map((p) => `${p.x} ${fmt(p.y)}`).join(", ")}`} style={{ display: "block", marginTop: 8, overflow: "visible" }}>
      <defs><linearGradient id="lc-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0054FB" stopOpacity="0.16" /><stop offset="1" stopColor="#0054FB" stopOpacity="0" /></linearGradient></defs>
      {ticks.map((v, k) => <g key={k}><line x1={L} x2={W} y1={Y(v)} y2={Y(v)} stroke="#EEF1F5" /><text x={L - 6} y={Y(v) + 4} fontSize="10" textAnchor="end" fill="#667085">{fmt(v)}</text></g>)}
      <path d={`${line} L${X(pts.length - 1)} ${H - B} L${X(0)} ${H - B} Z`} fill="url(#lc-fill)" />
      <motion.path d={line} fill="none" stroke="#0054FB" strokeWidth="2.5" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: "easeOut" }} />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={X(i)} cy={Y(p.y)} r="4.5" fill="#0054FB" stroke="#fff" strokeWidth="2" />
          <text x={X(i)} y={Y(p.y) - 10} fontSize="11.5" fontWeight="700" textAnchor="middle" fill="#0B1220">{fmt(p.y)}</text>
          <text x={X(i)} y={H - 6} fontSize="10.5" textAnchor="middle" fill="#667085">{p.x}</text>
        </g>
      ))}
    </svg>
  );
}

function BarChart({ bars, fmt }: { bars: { label: string; v: number }[]; fmt: (n: number) => string }) {
  const W = 300, H = 170, T = 24, B = 24;
  if (!bars.length) return null;
  const max = Math.max(...bars.map((b) => b.v)) || 1, slot = W / bars.length, bw = Math.min(64, slot * 0.66);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Volume: ${bars.map((b) => `${b.label} ${fmt(b.v)}`).join(", ")}`} style={{ display: "block", marginTop: 8, overflow: "visible" }}>
      <defs><linearGradient id="bc-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0054FB" /><stop offset="1" stopColor="#6C9BFF" /></linearGradient></defs>
      <line x1="0" x2={W} y1={H - B} y2={H - B} stroke="#E4E7EC" />
      {bars.map((b, i) => {
        const h = ((H - T - B) * b.v) / max, x = slot * i + (slot - bw) / 2, y = H - B - h;
        return (
          <g key={i}>
            <motion.rect x={x} width={bw} rx="8" fill="url(#bc-fill)" initial={{ y: H - B, height: 0 }} animate={{ y, height: Math.max(h, 2) }} transition={{ duration: 0.5, delay: i * 0.05, ease: "easeOut" }} />
            <text x={x + bw / 2} y={y - 7} fontSize="11.5" fontWeight="700" textAnchor="middle" fill="#0B1220">{fmt(b.v)}</text>
            <text x={x + bw / 2} y={H - 6} fontSize="10.5" textAnchor="middle" fill="#667085">{b.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- Records ---------- */
type RSort = "new" | "old" | "long";
function Records({ recs, range, setRange, view, setView, go }: { recs: Rec[]; range: Range; setRange: (r: Range) => void; view: "list" | "gallery"; setView: (v: "list" | "gallery") => void; go: (r: Route) => void }) {
  const [sort, setSort] = useState<RSort>("new");
  const [kind, setKind] = useState<"all" | "photos" | "videos">("all");
  const [more, setMore] = useState(20);
  const sorted = [...recs].sort((a, b) => (sort === "old" ? a.date.getTime() - b.date.getTime() : sort === "long" ? (b.km ?? b.min / 10) - (a.km ?? a.min / 10) : b.date.getTime() - a.date.getTime()));
  const media = sorted.flatMap((r) => [...r.photos.map((src, i) => ({ id: `${r.id}-p${i}`, src, video: false, r })), ...Array.from({ length: r.videos }, (_, i) => ({ id: `${r.id}-v${i}`, src: r.photos[0] ?? goalPhoto(r.activity).src, video: true, r }))]);
  const nP = media.filter((m) => !m.video).length, nV = media.length - nP;
  const pick = media.filter((m) => kind === "all" || (kind === "videos") === m.video);
  const months = pick.reduce<{ key: string; label: string; items: typeof pick }[]>((acc, m) => {
    const key = `${m.r.date.getFullYear()}-${m.r.date.getMonth()}`, last = acc[acc.length - 1];
    if (last && last.key === key) last.items.push(m); else acc.push({ key, label: m.r.date.toLocaleDateString("en-GB", { month: "long", year: "numeric" }), items: [m] });
    return acc;
  }, []);
  return (
    <>
      <Picker wide label="Time range" value={range} onChange={setRange} options={RANGES} Icon={CalendarBlank} />
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <Picker wide label="Sort" value={sort} onChange={setSort} options={[["new", "Newest first"], ["old", "Oldest first"], ["long", "Longest first"]]} Icon={ArrowsDownUp} />
        <div role="radiogroup" aria-label="View" style={{ display: "flex", border: "1px solid var(--line)", borderRadius: 14, overflow: "hidden", flex: "none" }}>
          {([["list", ListBullets, "List"], ["gallery", ImageSquare, "Gallery"]] as const).map(([v, I, l]) => (
            <button key={v} type="button" role="radio" aria-checked={view === v} aria-label={l} onClick={() => setView(v)}
              style={{ width: 54, height: 46, display: "grid", placeItems: "center", background: view === v ? BLUE : "#fff", color: view === v ? "#fff" : "var(--ink)" }}><I size={21} /></button>
          ))}
        </div>
      </div>
      {!recs.length && <p className="meta" style={{ textAlign: "center", padding: "40px 0" }}>No activities in this time range.</p>}

      {view === "list" ? (
        <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
          {sorted.slice(0, more).map((r) => {
            const A = byId(r.activity);
            return (
              <button key={r.id} type="button" onClick={() => go("summary")} aria-label={`${A.name} on ${r.date.toDateString()}`}
                style={{ ...tile, display: "flex", alignItems: "center", gap: 12, padding: 12, textAlign: "left" }}>
                <span style={{ width: 78, flex: "none", paddingRight: 10, borderRight: "1px solid var(--line)" }}>
                  <b style={{ display: "block", fontSize: 13.5 }}>{r.date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</b>
                  <span className="cap" style={{ display: "block" }}>{r.date.toLocaleDateString("en-GB", { weekday: "long" })}</span>
                  <span className="cap num" style={{ display: "block", letterSpacing: 0 }}>{r.date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 600 }}><SportIcon Icon={A.Icon} size={16} />{A.name}</span>
                  <b className="num" style={{ display: "block", fontSize: 20, letterSpacing: 0, marginTop: 2 }}>{r.km ? `${fmtN(r.km)} km` : `${r.min} min`}</b>
                  <span className="cap num" style={{ display: "flex", gap: 10, letterSpacing: 0 }}>
                    {r.km && <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><Clock size={12} aria-hidden />{r.min} min</span>}
                    {r.elev > 0 && <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><Mountains size={12} aria-hidden />{fmtN(r.elev)} m</span>}
                  </span>
                </span>
                <img src={r.photos[0] ?? goalPhoto(r.activity).src} alt="" style={{ width: 62, height: 62, borderRadius: 12, objectFit: "cover", flex: "none" }} />
                <CaretRight size={16} color="var(--gray-2)" aria-hidden />
              </button>
            );
          })}
          {sorted.length > more && <button type="button" className="btn btn-soft" style={{ width: "100%" }} onClick={() => setMore(more + 20)}>Show more ({sorted.length - more} left)</button>}
        </div>
      ) : (
        <>
          <div role="radiogroup" aria-label="Media" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 12 }}>
            {([["all", `All (${media.length})`], ["photos", `Photos (${nP})`], ["videos", `Videos (${nV})`]] as const).map(([k, l]) => (
              <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
                style={{ height: 40, borderRadius: 12, fontSize: 13.5, fontWeight: 600, background: kind === k ? BLUE : "#fff", color: kind === k ? "#fff" : "var(--ink)", border: `1px solid ${kind === k ? BLUE : "var(--line)"}` }}>{l}</button>
            ))}
          </div>
          {!pick.length && recs.length > 0 && <p className="meta" style={{ textAlign: "center", padding: "30px 0" }}>No {kind === "videos" ? "videos" : "photos"} here yet.</p>}
          {months.slice(0, 6).map((mo) => (
            <section key={mo.key} style={{ marginTop: 18 }}>
              <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>{mo.label} <span style={{ fontWeight: 400, color: "var(--gray)", fontSize: 14 }}>({mo.items.length})</span></h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4 }}>
                {mo.items.slice(0, 12).map((m) => (
                  <button key={m.id} type="button" onClick={() => go("summary")} aria-label={`${m.video ? "Video" : "Photo"} from ${byId(m.r.activity).name}, ${m.r.date.toDateString()}`}
                    style={{ position: "relative", aspectRatio: "1", borderRadius: 10, overflow: "hidden", padding: 0 }}>
                    <img src={m.src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                    {m.video && <span style={{ position: "absolute", right: 6, bottom: 6, display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 7px", borderRadius: 999, background: "rgba(11,18,32,0.7)", color: "#fff", fontSize: 11, fontWeight: 650 }}><Play size={10} weight="fill" />0:{String(12 + (m.r.min % 40)).padStart(2, "0")}</span>}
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

/* categories for the Search page's Browse by grid */
export const BROWSE_CATS = CATS;
