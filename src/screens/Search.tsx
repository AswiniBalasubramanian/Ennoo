import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MagnifyingGlass, X, ClockCounterClockwise, CaretRight, CaretDown, SlidersHorizontal, CalendarBlank, Check } from "@phosphor-icons/react";
import { StatusBar, SportIcon, type Route } from "../components";
import { Sheet } from "../sheet";
import { byId } from "../data";
import { takeSearch } from "../searchIntent";
import { RECORDS, CATS, itemsOf, openCategory, openItem, recentSearches, clearRecent, itemFor, catOf, matches, fitsPicks, pickCount, type CatId, type Picks, type Item, type Rec } from "../browse";
import { ItemVisual, RecordList, UNITS_OF } from "./Browse";

/*
  Three ways in:
  - type words: Explore (items whose name matches, in the category order) and Records whose title matches
  - pick in the filter: only the records that match every group picked from (any pick within a group)
  - Browse by: a category, then an item's Overview, Analytics and Records
*/

const PER_CAT = 3;
const SHOW = 20;
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

/* the filter's date range */
type Span = "all" | "7d" | "1m" | "3m" | "6m" | "1y";
const SPANS: [Span, string][] = [["all", "All time"], ["7d", "Last 7 days"], ["1m", "Last month"], ["3m", "Last 3 months"], ["6m", "Last 6 months"], ["1y", "Last year"]];
function inSpan(r: Rec, span: Span) {
  if (span === "all") return true;
  const now = new Date(), d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const from = span === "7d" ? new Date(d.getTime() - 6 * 864e5) : new Date(d.getFullYear(), d.getMonth() - { "1m": 1, "3m": 3, "6m": 6, "1y": 12 }[span], d.getDate() + 1);
  return r.date >= from;
}
type Filter = { picks: Picks; span: Span };
const fits = (r: Rec, f: Filter, skip?: CatId) => inSpan(r, f.span) && fitsPicks(r, f.picks, skip);
const filterCount = (f: Filter) => pickCount(f.picks) + (f.span === "all" ? 0 : 1);

/* nothing found: a magnifier over an empty route */
function NotFound({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div style={{ display: "grid", justifyItems: "center", textAlign: "center", padding: "44px 16px 20px" }}>
      <svg width="168" height="128" viewBox="0 0 168 128" aria-hidden>
        <ellipse cx="84" cy="70" rx="76" ry="52" fill="#EEF3FF" />
        <path d="M22 96 C 44 70, 60 104, 82 78 S 120 52, 146 70" fill="none" stroke="#B9CCFF" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 9" />
        <circle cx="22" cy="96" r="5" fill="#fff" stroke="#B9CCFF" strokeWidth="3" />
        <path d="M146 58 c-6 0 -10 4.4 -10 9.6 c0 7 10 15.4 10 15.4 s10 -8.4 10 -15.4 c0 -5.2 -4 -9.6 -10 -9.6z" fill="#fff" stroke="#B9CCFF" strokeWidth="3" />
        <rect x="96" y="80" width="12" height="34" rx="6" transform="rotate(-42 102 97)" fill="#0040C1" />
        <circle cx="76" cy="56" r="30" fill="#fff" stroke="#0054FB" strokeWidth="7" />
        <path d="M66 46 l20 20 M86 46 l-20 20" stroke="#9DB6F5" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <p className="h2" style={{ marginTop: 18 }}>{title}</p>
      <p className="meta" style={{ marginTop: 6, lineHeight: 1.5, maxWidth: 270 }}>{body}</p>
      {action}
    </div>
  );
}

/* one group of the filter: tap to open its choices */
function Row({ Icon, title, picked, isOpen, onToggle, children }: { Icon: React.ReactNode; title: string; picked: string[]; isOpen: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <div style={{ borderTop: "1px solid var(--line)" }}>
      <button type="button" aria-expanded={isOpen} onClick={onToggle}
        style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 62, padding: "10px 2px", textAlign: "left" }}>
        <span style={{ width: 38, height: 38, borderRadius: 12, flex: "none", background: picked.length ? "var(--blue)" : "var(--blue-50)", color: picked.length ? "#fff" : "var(--blue)", display: "grid", placeItems: "center", transition: "background .2s" }}>{Icon}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 15.5, fontWeight: 650 }}>{title}</span>
          {picked.length ? (
            <span style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 5 }}>
              {picked.map((l) => <span key={l} style={{ height: 24, padding: "0 9px", borderRadius: 999, background: "var(--blue)", color: "#fff", fontSize: 12.5, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}>{l}<Check size={11} weight="bold" aria-hidden /></span>)}
            </span>
          ) : <span className="cap" style={{ display: "block", marginTop: 1 }}>Any</span>}
        </span>
        <CaretDown size={16} weight="bold" color="var(--gray)" aria-hidden style={{ transform: isOpen ? "rotate(180deg)" : "rotate(-90deg)", transition: "transform .22s var(--ease)" }} />
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }} style={{ overflow: "hidden" }}>
            <div style={{ padding: "2px 2px 16px 52px" }}>{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterSheet({ value, onApply, onClose }: { value: Filter; onApply: (f: Filter) => void; onClose: () => void }) {
  const [sel, setSel] = useState<Filter>(value);
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState<Partial<Record<CatId, boolean>>>({});
  const toggle = (c: CatId, k: string) => setSel((s) => { const cur = s.picks[c] ?? []; return { ...s, picks: { ...s.picks, [c]: cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k] } }; });
  const shown = RECORDS.filter((r) => fits(r, sel)).length;
  const n = filterCount(sel);
  const names = [...(sel.span === "all" ? [] : [SPANS.find((x) => x[0] === sel.span)![1]]), ...CATS.flatMap((c) => (sel.picks[c.id] ?? []).map((k) => itemFor(c.id, k).label))];

  // chips: words and counts only, no icons
  const chip = (on: boolean, off = false) => ({ height: 36, padding: "0 13px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13.5, fontWeight: on ? 650 : 500,
    background: on ? "var(--blue)" : "#fff", color: on ? "#fff" : "var(--ink)", border: `1px solid ${on ? "var(--blue)" : "var(--line)"}`, opacity: off ? 0.45 : 1 } as const);

  return (
    <Sheet id="search-filter" title="Filter" sub="Pick in any group. Results match every group you pick from." onClose={onClose} expandable
      head={n > 0 ? (
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12, padding: "10px 14px", borderRadius: 14, background: "var(--blue-50)" }}>
          <b style={{ fontSize: 14, whiteSpace: "nowrap" }}>{plural(n, "filter")} selected</b>
          <span style={{ flex: 1, minWidth: 0, textAlign: "right", fontSize: 13, fontWeight: 550, color: "var(--blue)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{names.join(" · ")}</span>
        </div>
      ) : undefined}>
      <div style={{ marginTop: 6, borderBottom: "1px solid var(--line)" }}>
        <Row isOpen={open === "dates"} onToggle={() => setOpen(open === "dates" ? null : "dates")} Icon={<CalendarBlank size={20} />} title="Date range" picked={sel.span === "all" ? [] : [SPANS.find((x) => x[0] === sel.span)![1]]}>
          <div role="radiogroup" aria-label="Date range" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {SPANS.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={sel.span === v} onClick={() => setSel((s) => ({ ...s, span: v }))} style={chip(sel.span === v)}>{l}</button>)}
          </div>
        </Row>
        {CATS.map((c) => {
          // how many records each choice would give, with everything else picked
          const pool = RECORDS.filter((r) => fits(r, sel, c.id));
          const picked = sel.picks[c.id] ?? [];
          const list = itemsOf(c.id).map((it) => ({ it, n: pool.filter((r) => matches(r, c.id, it.key)).length })).filter(({ it, n }) => n > 0 || picked.includes(it.key));
          const lim = 10, full = all[c.id] || list.length <= lim + 2;
          return (
            <Row key={c.id} isOpen={open === c.id} onToggle={() => setOpen(open === c.id ? null : c.id)} title={c.label} picked={picked.map((k) => itemFor(c.id, k).label)}
              Icon={c.sport ? <SportIcon Icon={byId(c.sport).Icon} size={20} selected={picked.length > 0} /> : <c.Icon size={20} weight="duotone" />}>
              {!list.length ? <p className="cap">Nothing here with the other picks.</p> : (
                <>
                  <div role="group" aria-label={c.label} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {(full ? list : list.slice(0, lim)).map(({ it, n }) => {
                      const on = picked.includes(it.key), off = !on && n === 0;
                      return (
                        <button key={it.key} type="button" aria-pressed={on} disabled={off} onClick={() => toggle(c.id, it.key)} aria-label={`${it.label}, ${plural(n, "record")}`} style={chip(on, off)}>
                          {it.label}<span className="num" style={{ fontSize: 12, opacity: 0.7 }}>{n}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ display: "flex", gap: 16, marginTop: 10 }}>
                    {!full && <button type="button" className="link" style={{ fontSize: 13.5 }} onClick={() => setAll((o) => ({ ...o, [c.id]: true }))}>Show all {list.length}</button>}
                    {picked.length > 0 && <button type="button" className="link" style={{ fontSize: 13.5, color: "var(--gray)" }} onClick={() => setSel((s) => ({ ...s, picks: { ...s.picks, [c.id]: [] } }))}>Clear {c.label.toLowerCase()}</button>}
                  </div>
                </>
              )}
            </Row>
          );
        })}
      </div>
      {/* the button sits a little above the edge */}
      <div style={{ position: "sticky", bottom: -28, display: "grid", gridTemplateColumns: n ? "1fr 2fr" : "1fr", gap: 8, padding: "16px 0 26px", marginTop: 10, background: "linear-gradient(180deg, rgba(255,255,255,0) 0%, #fff 24%)" }}>
        {n > 0 && <button type="button" className="btn btn-soft" onClick={() => setSel({ picks: {}, span: "all" })}>Clear all</button>}
        <button type="button" className="btn btn-blue" disabled={n > 0 && !shown} onClick={() => { onApply(sel); onClose(); }}>{n ? (shown ? `View ${plural(shown, "result")}` : "No results") : "Done"}</button>
      </div>
    </Sheet>
  );
}

export default function Search({ go }: { go: (r: Route) => void }) {
  // opened from a place on Home or Your locations: start with that place searched
  const [q, setQ] = useState(takeSearch);
  const [filter, setFilter] = useState<Filter>({ picks: {}, span: "all" });
  const [sheet, setSheet] = useState(false);
  const [recent, setRecent] = useState(recentSearches);
  const [more, setMore] = useState(SHOW);
  const sizes = useMemo(() => Object.fromEntries(CATS.map((c) => [c.id, UNITS_OF(c.id, itemsOf(c.id).filter((x) => x.count > 0).length)])) as Record<CatId, string>, []);
  const t = q.trim().toLowerCase();
  const nPicks = filterCount(filter);
  const filtered = nPicks > 0;

  // Explore: names that match, category by category in the shared order, busiest first in each
  const explore = useMemo(() => (t && !filtered ? CATS.flatMap((c) => itemsOf(c.id).filter((x) => x.count && x.label.toLowerCase().includes(t)).slice(0, PER_CAT).map((it) => ({ cat: c.id, it }))) : []), [t, filtered]);
  // Records: by title when typing; by every picked condition when filtering (and the title too, if typed)
  const recs = useMemo(() => (!t && !filtered ? [] : RECORDS.filter((r) => (!t || r.title.toLowerCase().includes(t)) && fits(r, filter))), [t, filtered, filter]);
  const openIt = (cat: CatId, key: string) => { openItem(cat, key, "search"); go("browseitem"); };
  const unpick = (c: CatId, k: string) => { setFilter((f) => ({ ...f, picks: { ...f.picks, [c]: (f.picks[c] ?? []).filter((x) => x !== k) } })); setMore(SHOW); };
  const pickedList = (Object.entries(filter.picks) as [CatId, string[]][]).flatMap(([c, ks]) => ks.map((k) => ({ c, it: itemFor(c, k) as Item })));
  const clear = () => { setFilter({ picks: {}, span: "all" }); setMore(SHOW); };

  return (
    <>
    <div className="body">
      <StatusBar />
      <header className="pad top">
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <div>
            <h1 className="title">Search</h1>
            <p className="meta" style={{ marginTop: 4 }}>Find your activities, places, gear and more</p>
          </div>
          <button type="button" className="icon-btn" onClick={() => setSheet(true)} aria-label={filtered ? `Filter, ${nPicks} selected` : "Filter"}
            style={{ width: 44, height: 44, color: filtered ? "#fff" : "var(--blue)", background: filtered ? "var(--blue)" : undefined, position: "relative", flex: "none" }}>
            <SlidersHorizontal size={21} />
            {filtered && <span className="num" style={{ position: "absolute", top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 999, background: "var(--ink)", color: "#fff", fontSize: 11, fontWeight: 700, display: "grid", placeItems: "center", padding: "0 5px", border: "2px solid #fff" }}>{nPicks}</span>}
          </button>
        </div>
        <div style={{ position: "relative", marginTop: 16 }}>
          <MagnifyingGlass size={18} color="var(--gray)" style={{ position: "absolute", left: 16, top: 18 }} />
          <input className="input" value={q} onChange={(e) => { setQ(e.target.value); setMore(SHOW); }} placeholder="Activities, places, gear, people" aria-label="Search" style={{ paddingLeft: 44, paddingRight: 44 }} />
          {q && <button aria-label="Clear search" onClick={() => setQ("")} style={{ position: "absolute", right: 8, top: 7, width: 40, height: 40, display: "grid", placeItems: "center", color: "var(--gray)" }}><X size={18} /></button>}
        </div>
      </header>

      {/* the filter's result: how many were found, and what it holds (tap a chip to drop it) */}
      {filtered && (
        <div className="pad" style={{ paddingTop: 14 }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
            <p role="status" style={{ fontSize: 16, fontWeight: 700 }}><span className="num">{recs.length.toLocaleString("en-IN")}</span> {recs.length === 1 ? "record" : "records"} found</p>
            <button type="button" className="link" style={{ fontSize: 14, color: "var(--gray)" }} onClick={clear}>Clear all</button>
          </div>
          <div role="group" aria-label="Filter picks" style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none", margin: "10px -20px 0", padding: "0 20px 2px" }}>
            {filter.span !== "all" && (
              <button type="button" onClick={() => setFilter((f) => ({ ...f, span: "all" }))} aria-label={`Remove ${SPANS.find((x) => x[0] === filter.span)![1]}`}
                style={{ flex: "none", height: 34, padding: "0 10px 0 12px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 600, background: "var(--blue-50)", color: "var(--blue)" }}>
                {SPANS.find((x) => x[0] === filter.span)![1]}<X size={12} weight="bold" aria-hidden />
              </button>
            )}
            {pickedList.map(({ c, it }) => (
              <button key={c + it.key} type="button" onClick={() => unpick(c, it.key)} aria-label={`Remove ${it.label}`}
                style={{ flex: "none", height: 34, padding: "0 10px 0 12px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 600, background: "var(--blue-50)", color: "var(--blue)" }}>
                {it.label}<X size={12} weight="bold" aria-hidden />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="pad" style={{ paddingBottom: 120 }}>
        {!t && !filtered ? (
          <>
            {recent.length > 0 && (
              <>
                <div className="sec"><h2 className="h2">Recent searches</h2><button type="button" className="link" style={{ color: "var(--gray)" }} onClick={() => { clearRecent(); setRecent([]); }}>Clear</button></div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {recent.map((r) => {
                    const it = itemFor(r.cat, r.key);
                    return <button key={r.cat + r.key} type="button" className="chip" onClick={() => openIt(r.cat, r.key)} aria-label={`${it.label}, ${catOf(r.cat).one}`}><ClockCounterClockwise size={15} aria-hidden />{it.label}</button>;
                  })}
                </div>
              </>
            )}
            <div className="sec"><h2 className="h2">Browse by</h2></div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
              {CATS.map(({ id, label, Icon, sport }) => (
                <button key={id} type="button" onClick={() => { openCategory(id); go("browse"); }} aria-label={`${label}, ${sizes[id]}`}
                  style={{ display: "grid", justifyItems: "center", alignContent: "center", gap: 10, minHeight: 104, padding: "14px 6px 12px", borderRadius: 18, background: "#fff", border: "1px solid var(--line)", textAlign: "center" }}>
                  <span style={{ width: 40, height: 40, borderRadius: 13, background: "var(--blue-50)", color: "var(--blue)", display: "grid", placeItems: "center" }}>
                    {sport ? <SportIcon Icon={byId(sport).Icon} size={22} /> : <Icon size={22} weight="duotone" />}
                  </span>
                  <span>
                    <span style={{ display: "block", fontSize: 13.5, fontWeight: 620, lineHeight: 1.2, whiteSpace: "nowrap", letterSpacing: "-0.01em" }}>{label}</span>
                    <span className="cap num" style={{ display: "block", marginTop: 2, letterSpacing: 0 }}>{sizes[id]}</span>
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : explore.length + recs.length === 0 ? (
          filtered
            ? <NotFound title="No records match" body="Nothing matches every pick at once. Remove one to widen the search." action={<button type="button" className="btn btn-soft" style={{ marginTop: 16, padding: "0 22px" }} onClick={() => setSheet(true)}>Edit filter</button>} />
            : <NotFound title={`Nothing found for “${q.trim()}”`} body="Try a sport, a place, a piece of gear or a word from a record's title." action={<button type="button" className="btn btn-soft" style={{ marginTop: 16, padding: "0 22px" }} onClick={() => setQ("")}>Clear search</button>} />
        ) : (
          <>
            {explore.length > 0 && (
              <>
                <div className="sec"><h2 className="h2">Explore</h2></div>
                <div className="card" style={{ padding: "4px 16px" }}>
                  {explore.map(({ cat, it }, i) => (
                    <button key={cat + it.key} type="button" onClick={() => openIt(cat, it.key)} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", textAlign: "left", padding: "10px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
                      <ItemVisual it={it} size={38} round={cat === "people"} />
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: "block", fontSize: 15, fontWeight: 560, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.label}</span>
                        <span className="cap">{catOf(cat).one} · {plural(it.count, "record")}</span>
                      </span>
                      <CaretRight size={16} color="var(--gray-2)" aria-hidden />
                    </button>
                  ))}
                </div>
              </>
            )}
            {recs.length > 0 && (
              <>
                {!filtered && <div className="sec" style={{ marginBottom: -4 }}><h2 className="h2">Records</h2><span className="cap num">{plural(recs.length, "record")}</span></div>}
                <RecordList recs={recs.slice(0, more)} onOpen={() => go("summary")} />
                {recs.length > more && <button type="button" className="btn btn-soft" style={{ width: "100%", marginTop: 12 }} onClick={() => setMore(more + SHOW)}>Show {Math.min(SHOW, recs.length - more)} more</button>}
              </>
            )}
          </>
        )}
      </div>
    </div>
    <AnimatePresence>
      {sheet && <FilterSheet key="filter" value={filter} onApply={(f) => { setFilter(f); setMore(SHOW); }} onClose={() => setSheet(false)} />}
    </AnimatePresence>
    </>
  );
}
