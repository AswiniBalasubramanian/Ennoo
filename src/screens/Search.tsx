import { useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import { MagnifyingGlass, X, ClockCounterClockwise, CaretRight, CaretDown, CaretUp, SlidersHorizontal } from "@phosphor-icons/react";
import { StatusBar, SportIcon, type Route } from "../components";
import { Sheet } from "../sheet";
import { byId } from "../data";
import { takeSearch } from "../searchIntent";
import { RECORDS, CATS, itemsOf, openCategory, openItem, recentSearches, clearRecent, itemFor, catOf, matches, fitsPicks, pickCount, type CatId, type Picks, type Item } from "../browse";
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

function FilterSheet({ value, onApply, onClose }: { value: Picks; onApply: (p: Picks) => void; onClose: () => void }) {
  const [sel, setSel] = useState<Picks>(value);
  const [open, setOpen] = useState<Partial<Record<CatId, boolean>>>({});
  const toggle = (c: CatId, k: string) => setSel((s) => { const cur = s[c] ?? []; return { ...s, [c]: cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k] }; });
  const shown = RECORDS.filter((r) => fitsPicks(r, sel)).length;
  const n = pickCount(sel);
  return (
    <Sheet id="search-filter" title="Filter" sub="Pick one or more in any group. You'll see the records that match every group you pick from." onClose={onClose} expandable>
      {CATS.map((c) => {
        // how many records each choice would give, with the picks in the other groups
        const pool = RECORDS.filter((r) => fitsPicks(r, sel, c.id));
        const picked = sel[c.id] ?? [];
        const list = itemsOf(c.id).map((it) => ({ it, n: pool.filter((r) => matches(r, c.id, it.key)).length }))
          .filter(({ it, n }) => n > 0 || picked.includes(it.key));
        const lim = c.id === "activities" || c.id === "tags" || c.id === "people" ? 8 : 12;
        const more = list.length > lim, all = open[c.id] || picked.some((k) => list.findIndex((x) => x.it.key === k) >= lim);
        if (!list.length) return null;
        return (
          <section key={c.id} style={{ marginTop: 18 }} aria-label={c.label}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 8 }}>
              <h3 style={{ fontSize: 15.5, fontWeight: 700 }}>{c.label}{picked.length > 0 && <span style={{ color: "var(--blue)", fontWeight: 600 }}> · {picked.length}</span>}</h3>
              {picked.length > 0 && <button type="button" className="link" style={{ fontSize: 13.5 }} onClick={() => setSel((s) => ({ ...s, [c.id]: [] }))}>Clear</button>}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {(all ? list : list.slice(0, lim)).map(({ it, n }) => {
                const on = picked.includes(it.key), off = !on && n === 0;
                return (
                  <button key={it.key} type="button" aria-pressed={on} disabled={off} onClick={() => toggle(c.id, it.key)} aria-label={`${it.label}, ${plural(n, "record")}`}
                    style={{ height: 36, padding: "0 12px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: on ? 650 : 500,
                      background: on ? "var(--blue)" : "#fff", color: on ? "#fff" : "var(--ink)", border: `1px solid ${on ? "var(--blue)" : "var(--line)"}`, opacity: off ? 0.45 : 1 }}>
                    {it.sport && <SportIcon Icon={byId(it.sport).Icon} size={16} selected={on} />}
                    {it.feelImg && <img src={it.feelImg} alt="" style={{ width: 18, height: 18 }} />}
                    {it.Icon && !it.sport && c.id !== "tags" && c.id !== "goals" && <it.Icon size={15} color={on ? "#fff" : "var(--blue)"} aria-hidden />}
                    {it.label}<span className="num" style={{ fontSize: 12, opacity: 0.75 }}>{n}</span>
                  </button>
                );
              })}
            </div>
            {more && !picked.some((k) => list.findIndex((x) => x.it.key === k) >= lim) && (
              <button type="button" className="link" style={{ fontSize: 13.5, marginTop: 8 }} onClick={() => setOpen((o) => ({ ...o, [c.id]: !o[c.id] }))}>
                {all ? "Show less" : `Show all ${list.length}`}{all ? <CaretUp size={12} weight="bold" /> : <CaretDown size={12} weight="bold" />}
              </button>
            )}
          </section>
        );
      })}
      <div style={{ position: "sticky", bottom: -28, display: "grid", gridTemplateColumns: n ? "1fr 2fr" : "1fr", gap: 8, padding: "14px 0 0", marginTop: 14, background: "linear-gradient(180deg, rgba(255,255,255,0) 0%, #fff 30%)" }}>
        {n > 0 && <button type="button" className="btn btn-soft" onClick={() => setSel({})}>Clear all</button>}
        <button type="button" className="btn btn-blue" disabled={n > 0 && !shown} onClick={() => { onApply(sel); onClose(); }}>{n ? `Show ${plural(shown, "record")}` : "Done"}</button>
      </div>
    </Sheet>
  );
}

export default function Search({ go }: { go: (r: Route) => void }) {
  // opened from a place on Home or Your locations: start with that place searched
  const [q, setQ] = useState(takeSearch);
  const [picks, setPicks] = useState<Picks>({});
  const [sheet, setSheet] = useState(false);
  const [recent, setRecent] = useState(recentSearches);
  const [more, setMore] = useState(SHOW);
  const sizes = useMemo(() => Object.fromEntries(CATS.map((c) => [c.id, UNITS_OF(c.id, itemsOf(c.id).filter((x) => x.count > 0).length)])) as Record<CatId, string>, []);
  const t = q.trim().toLowerCase();
  const nPicks = pickCount(picks);
  const filtered = nPicks > 0;

  // Explore: names that match, category by category in the shared order, busiest first in each
  const explore = useMemo(() => (t && !filtered ? CATS.flatMap((c) => itemsOf(c.id).filter((x) => x.count && x.label.toLowerCase().includes(t)).slice(0, PER_CAT).map((it) => ({ cat: c.id, it }))) : []), [t, filtered]);
  // Records: by title when typing; by every picked condition when filtering (and the title too, if typed)
  const recs = useMemo(() => (!t && !filtered ? [] : RECORDS.filter((r) => (!t || r.title.toLowerCase().includes(t)) && fitsPicks(r, picks))), [t, filtered, picks]);
  const openIt = (cat: CatId, key: string) => { openItem(cat, key, "search"); go("browseitem"); };
  const unpick = (c: CatId, k: string) => { setPicks((p) => ({ ...p, [c]: (p[c] ?? []).filter((x) => x !== k) })); setMore(SHOW); };
  const pickedList = (Object.entries(picks) as [CatId, string[]][]).flatMap(([c, ks]) => ks.map((k) => ({ c, it: itemFor(c, k) as Item })));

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
          <button type="button" className="icon-btn" onClick={() => setSheet(true)} aria-label={filtered ? `Filter, ${nPicks} picked` : "Filter"}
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

      {/* what the filter holds: tap a chip to drop it */}
      {filtered && (
        <div role="group" aria-label="Filter picks" style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none", padding: "12px 20px 2px" }}>
          {pickedList.map(({ c, it }) => (
            <button key={c + it.key} type="button" onClick={() => unpick(c, it.key)} aria-label={`Remove ${it.label}`}
              style={{ flex: "none", height: 34, padding: "0 10px 0 12px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 600, background: "var(--blue-50)", color: "var(--blue)" }}>
              {it.sport && <SportIcon Icon={byId(it.sport).Icon} size={15} />}{it.label}<X size={12} weight="bold" aria-hidden />
            </button>
          ))}
          <button type="button" onClick={() => setPicks({})} style={{ flex: "none", height: 34, padding: "0 12px", fontSize: 13.5, fontWeight: 600, color: "var(--gray)" }}>Clear all</button>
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
                  style={{ display: "grid", alignContent: "space-between", justifyItems: "start", gap: 12, minHeight: 100, padding: "12px 9px 11px 11px", borderRadius: 18, background: "#fff", border: "1px solid var(--line)", textAlign: "left" }}>
                  <span style={{ width: 38, height: 38, borderRadius: 12, background: "var(--blue-50)", color: "var(--blue)", display: "grid", placeItems: "center" }}>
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
          <div style={{ textAlign: "center", padding: "60px 12px" }}>
            <p className="h2">{filtered ? "No records match all of these" : `No matches for "${q}"`}</p>
            <p className="meta" style={{ marginTop: 6, lineHeight: 1.5 }}>{filtered ? "Remove a pick to see more." : "Try a sport, a place, gear or a word from a record's title."}</p>
            {filtered && <button type="button" className="link" style={{ marginTop: 12 }} onClick={() => setPicks({})}>Clear filter</button>}
          </div>
        ) : (
          <>
            {explore.length > 0 && (
              <>
                <div className="sec"><h2 className="h2">Explore</h2><span className="cap">Open for overview, analytics and records</span></div>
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
                <div className="sec" style={{ marginBottom: -4 }}><h2 className="h2">Records</h2><span className="cap num">{filtered ? `${plural(recs.length, "record")} match` : plural(recs.length, "record")}</span></div>
                <RecordList recs={recs.slice(0, more)} onOpen={() => go("summary")} />
                {recs.length > more && <button type="button" className="btn btn-soft" style={{ width: "100%", marginTop: 12 }} onClick={() => setMore(more + SHOW)}>Show {Math.min(SHOW, recs.length - more)} more</button>}
              </>
            )}
          </>
        )}
      </div>
    </div>
    <AnimatePresence>
      {sheet && <FilterSheet key="filter" value={picks} onApply={(p) => { setPicks(p); setMore(SHOW); }} onClose={() => setSheet(false)} />}
    </AnimatePresence>
    </>
  );
}
