import { useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import { MagnifyingGlass, X, ClockCounterClockwise, MapPin, CaretRight, Check, SlidersHorizontal } from "@phosphor-icons/react";
import { StatusBar, SportIcon, type Route } from "../components";
import { Sheet } from "../sheet";
import { entries, locations, byId, type Entry } from "../data";
import { CATS, itemsOf, openCategory, openItem, recentSearches, clearRecent, itemFor, catOf, type CatId } from "../browse";
import { ItemVisual } from "./Browse";
import { takeSearch } from "../searchIntent";

const TOP_TAGS = 6;

const textHit = (e: Entry, t: string) => !t || e.title.toLowerCase().includes(t) || e.place.toLowerCase().includes(t) || byId(e.activity).name.toLowerCase().includes(t) || e.note.toLowerCase().includes(t);
const tagHit = (e: Entry, tags: string[]) => tags.every((x) => e.tags?.includes(x));
const allTags = [...new Set(entries.flatMap((e) => e.tags ?? []))];

/* How many activities each tag would show, given the words typed and the tags already picked */
function tagCounts(t: string, picked: string[]) {
  const pool = entries.filter((e) => textHit(e, t) && tagHit(e, picked));
  const n: Record<string, number> = {};
  for (const tag of allTags) n[tag] = pool.filter((e) => e.tags?.includes(tag)).length;
  return n;
}

function TagChip({ tag, count, on, onClick }: { tag: string; count: number; on: boolean; onClick: () => void }) {
  const off = !on && count === 0;
  return (
    <button type="button" aria-pressed={on} disabled={off} onClick={onClick} aria-label={`${tag}, ${count} ${count === 1 ? "activity" : "activities"}${on ? ", selected" : ""}`}
      style={{ flex: "none", height: 36, padding: on ? "0 10px 0 14px" : "0 12px 0 14px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6, fontSize: 14, fontWeight: on ? 600 : 500,
        background: on ? "var(--blue)" : "#fff", color: on ? "#fff" : "var(--ink)", border: `1px solid ${on ? "var(--blue)" : "var(--line)"}`, opacity: off ? 0.45 : 1, transition: "all .18s" }}>
      {tag}
      <span className="num" style={{ minWidth: 20, height: 20, padding: "0 6px", borderRadius: 999, display: "grid", placeItems: "center", fontSize: 12, fontWeight: 650,
        background: on ? "rgba(255,255,255,0.22)" : "var(--bg)", color: on ? "#fff" : "var(--gray)" }}>{count}</span>
      {on && <X size={13} weight="bold" aria-hidden />}
    </button>
  );
}

function TagSheet({ t, value, onApply, onClose }: { t: string; value: string[]; onApply: (tags: string[]) => void; onClose: () => void }) {
  const [sel, setSel] = useState(value);
  const [q, setQ] = useState("");
  const counts = tagCounts(t, sel);
  const term = q.trim().toLowerCase();
  const list = allTags.filter((x) => !term || x.toLowerCase().includes(term)).sort((a, b) => Number(sel.includes(b)) - Number(sel.includes(a)) || counts[b] - counts[a] || a.localeCompare(b));
  const toggle = (x: string) => setSel((s) => (s.includes(x) ? s.filter((y) => y !== x) : [...s, x]));
  const shown = entries.filter((e) => textHit(e, t) && tagHit(e, sel)).length;
  return (
    <Sheet id="search-tags" title="Filter by tags" sub="Show activities that have every tag you pick." onClose={onClose} expandable
      head={
        <div style={{ position: "relative", marginTop: 12 }}>
          <MagnifyingGlass size={17} color="var(--gray)" aria-hidden style={{ position: "absolute", left: 14, top: 15 }} />
          <input type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tags" aria-label="Search tags" style={{ height: 46, paddingLeft: 40, background: "var(--bg)", borderColor: "transparent" }} />
        </div>
      }>
      <div role="group" aria-label="Tags" style={{ marginTop: 8 }}>
        {list.map((x) => {
          const on = sel.includes(x), off = !on && counts[x] === 0;
          return (
            <button key={x} type="button" role="checkbox" aria-checked={on} disabled={off} onClick={() => toggle(x)}
              style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 52, padding: "6px 2px", borderBottom: "1px solid var(--line)", textAlign: "left", opacity: off ? 0.45 : 1 }}>
              <span style={{ flex: 1, fontSize: 15, fontWeight: on ? 600 : 500 }}>{x}</span>
              <span className="num cap">{counts[x]}</span>
              <span aria-hidden style={{ width: 22, height: 22, borderRadius: 6, flex: "none", display: "grid", placeItems: "center", border: on ? "none" : "1.5px solid #C3C9D4", background: on ? "var(--blue)" : "#fff", color: "#fff" }}>
                {on && <Check size={13} weight="bold" />}
              </span>
            </button>
          );
        })}
        {!list.length && <p className="meta" style={{ padding: "14px 0", fontSize: 14 }}>No tag called “{q}”.</p>}
      </div>
      <div style={{ position: "sticky", bottom: -28, display: "grid", gridTemplateColumns: sel.length ? "1fr 2fr" : "1fr", gap: 8, padding: "12px 0 0", marginTop: 8, background: "linear-gradient(180deg, rgba(255,255,255,0) 0%, #fff 30%)" }}>
        {sel.length > 0 && <button type="button" className="btn btn-soft" onClick={() => setSel([])}>Clear</button>}
        <button type="button" className="btn btn-blue" onClick={() => { onApply(sel); onClose(); }}>Show {shown} {shown === 1 ? "activity" : "activities"}</button>
      </div>
    </Sheet>
  );
}

export default function Search({ go }: { go: (r: Route) => void }) {
  // opened from a place on Home or Your locations: start with that place searched
  const [q, setQ] = useState(takeSearch);
  const [tags, setTags] = useState<string[]>([]);
  const [sheet, setSheet] = useState(false);
  const t = q.trim().toLowerCase();
  const filtering = !!t || tags.length > 0;
  const hits = useMemo(() => ({
    acts: entries.filter((e) => filtering && textHit(e, t) && tagHit(e, tags)),
    places: tags.length ? [] : locations.filter((l) => t && l.name.toLowerCase().includes(t)),
  }), [t, tags, filtering]);
  const counts = useMemo(() => tagCounts(t, tags), [t, tags]);
  // picked tags first, then the busiest
  const row = [...tags, ...allTags.filter((x) => !tags.includes(x) && counts[x] > 0).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b))].slice(0, Math.max(TOP_TAGS, tags.length));
  const toggle = (x: string) => setTags((s) => (s.includes(x) ? s.filter((y) => y !== x) : [...s, x]));
  const [recent, setRecent] = useState(recentSearches);
  // typed words also find gear, people, places, tags and goals by name
  const items = useMemo(() => (t && !tags.length ? CATS.flatMap((c) => itemsOf(c.id).filter((x) => x.count && x.label.toLowerCase().includes(t)).map((x) => ({ cat: c.id, it: x }))).slice(0, 8) : []), [t, tags]);
  const openIt = (cat: CatId, key: string) => { openItem(cat, key, "search"); go("browseitem"); };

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
          <button type="button" className="icon-btn" onClick={() => setSheet(true)} aria-label={tags.length ? `Filter by tags, ${tags.length} selected` : "Filter by tags"}
            style={{ width: 44, height: 44, color: "var(--blue)", position: "relative", flex: "none" }}>
            <SlidersHorizontal size={21} />
            {tags.length > 0 && <span className="num" style={{ position: "absolute", top: 4, right: 2, minWidth: 18, height: 18, borderRadius: 999, background: "var(--blue)", color: "#fff", fontSize: 11, fontWeight: 700, display: "grid", placeItems: "center", padding: "0 4px" }}>{tags.length}</span>}
          </button>
        </div>
        <div style={{ position: "relative", marginTop: 16 }}>
          <MagnifyingGlass size={18} color="var(--gray)" style={{ position: "absolute", left: 16, top: 18 }} />
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Activities, places, gear, people" aria-label="Search" style={{ paddingLeft: 44, paddingRight: 44 }} />
          {q && <button aria-label="Clear search" onClick={() => setQ("")} style={{ position: "absolute", right: 8, top: 7, width: 40, height: 40, display: "grid", placeItems: "center", color: "var(--gray)" }}><X size={18} /></button>}
        </div>
      </header>

      {/* tag filters while searching: tap to narrow, the count says how many activities each would show */}
      {filtering && (
      <div role="group" aria-label="Filter by tag" style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none", padding: "12px 20px 2px" }}>
        {row.map((x) => <TagChip key={x} tag={x} count={counts[x]} on={tags.includes(x)} onClick={() => toggle(x)} />)}
      </div>
      )}

      <div className="pad" style={{ paddingBottom: 120 }}>
        {!filtering ? (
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
                <button key={id} type="button" onClick={() => { openCategory(id); go("browse"); }}
                  style={{ display: "grid", justifyItems: "center", alignContent: "center", gap: 8, minHeight: 92, padding: "14px 4px", borderRadius: 18, background: "#fff", border: "1px solid var(--line)", fontSize: 13.5, fontWeight: 560 }}>
                  {sport ? <SportIcon Icon={byId(sport).Icon} size={28} /> : <span style={{ color: "var(--blue)", display: "grid" }}><Icon size={28} weight="duotone" /></span>}{label}
                </button>
              ))}
            </div>
          </>
        ) : hits.acts.length + hits.places.length + items.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 12px" }}>
            <p className="h2">{t ? `No matches for "${q}"` : "No activities have all these tags"}</p>
            <p className="meta" style={{ marginTop: 6, lineHeight: 1.5 }}>{tags.length ? "Remove a tag to see more." : "Try a sport, a place, or a word from one of your notes."}</p>
            {tags.length > 0 && <button type="button" className="link" style={{ marginTop: 12 }} onClick={() => setTags([])}>Clear tags</button>}
          </div>
        ) : (
          <>
            {items.length > 0 && (
              <>
                <div className="sec"><h2 className="h2">Matches</h2></div>
                <div className="card" style={{ padding: "4px 16px" }}>
                  {items.map(({ cat, it }, i) => (
                    <button key={cat + it.key} type="button" onClick={() => openIt(cat, it.key)} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", textAlign: "left", padding: "10px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
                      <ItemVisual it={it} size={38} round={cat === "people"} />
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: "block", fontSize: 15, fontWeight: 560, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.label}</span>
                        <span className="cap">{catOf(cat).one} · {it.count} {it.count === 1 ? "activity" : "activities"}</span>
                      </span>
                      <CaretRight size={16} color="var(--gray-2)" aria-hidden />
                    </button>
                  ))}
                </div>
              </>
            )}
            {hits.acts.length > 0 && (
              <>
                <div className="sec">
                  <h2 className="h2">Activities</h2>
                  {tags.length ? <button type="button" className="link" style={{ fontSize: 14 }} onClick={() => setTags([])}>Clear tags</button> : <span className="cap">{hits.acts.length}</span>}
                </div>
                <div className="card" style={{ padding: "4px 16px" }}>
                  {hits.acts.map((e, i) => {
                    const A = byId(e.activity);
                    return (
                      <button key={e.id} onClick={() => go("summary")} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", textAlign: "left", padding: "13px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
                        <SportIcon Icon={A.Icon} size={20} />
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ display: "block", fontSize: 15, fontWeight: 560 }}>{e.title}</span>
                          <span className="cap" style={{ display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.when}{e.tags?.length ? ` · ${e.tags.join(", ")}` : ""}</span>
                        </span>
                        <CaretRight size={16} color="var(--gray-2)" />
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            {hits.places.length > 0 && (
              <>
                <div className="sec"><h2 className="h2">Places</h2></div>
                <div className="card" style={{ padding: "4px 16px" }}>
                  {hits.places.map((l, i) => (
                    <div key={l.name} style={{ display: "flex", alignItems: "center", gap: 12, padding: "13px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
                      <MapPin size={20} weight="duotone" color="var(--ink)" />
                      <span style={{ flex: 1 }}><span style={{ display: "block", fontSize: 15, fontWeight: 560 }}>{l.name}</span><span className="cap">{l.count} {l.kind}</span></span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
    <AnimatePresence>
      {sheet && <TagSheet key="tags" t={t} value={tags} onApply={setTags} onClose={() => setSheet(false)} />}
    </AnimatePresence>
    </>
  );
}
