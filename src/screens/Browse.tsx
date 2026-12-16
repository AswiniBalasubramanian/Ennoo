import { useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import { ArrowLeft, MagnifyingGlass, CaretRight, CaretDown, CaretUp, SlidersHorizontal, MapPin, CalendarBlank, Images, VideoCamera, Check } from "@phosphor-icons/react";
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
        {tab === "overview" && <Overview it={it} cat={cur.cat} recs={shown} all={mine} onOpen={open} />}
        {/* Analytics and Records are left empty for now */}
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
function Overview({ it, cat, recs, all, onOpen }: { it: Item; cat: CatId; recs: Rec[]; all: Rec[]; onOpen: (c: CatId, key: string) => void }) {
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
            <div key={l} style={{ ...tile, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, textAlign: "left" }}>
              <span style={{ width: 44, height: 44, borderRadius: 12, background: "var(--blue-50)", color: BLUE, display: "grid", placeItems: "center" }}><I size={22} /></span>
              <span><b className="num" style={{ display: "block", fontSize: 19, letterSpacing: 0 }}>{n}</b><span className="cap">{n === 1 ? l : `${l}s`}</span></span>
            </div>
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

/* categories for the Search page's Browse by grid */
export const BROWSE_CATS = CATS;
