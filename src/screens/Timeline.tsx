import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { SlidersHorizontal, X, ListBullets, Images, PlayCircle, CalendarBlank, CaretLeft, CaretRight, MapPin, ShareNetwork, ArrowsDownUp, Play } from "@phosphor-icons/react";
import { StatusBar, SportIcon, type Route } from "../components";
import { Sheet } from "../sheet";
import { byId } from "../data";
import { RECORDS, itemsOf, type Rec } from "../browse";
import { planFor } from "../plans";
import { goalPhoto } from "./Onboarding";
import { DatePick, Picker, MediaViewer, bounds, iso, type Dates, type Media } from "./Browse";
import { ShareSheet, clock, whenLong } from "./ShareActivity";
import { NotFound } from "./Empty";

/*
  Timeline: every record, day by day. Filter by activity at the top, then read it as
  Records (a dated timeline), Photos, Videos or a Calendar. Any record can be shared as an image.
*/

type View = "records" | "photos" | "videos" | "calendar";
type Sort = "new" | "old";
const VIEWS: [View, string, typeof ListBullets][] = [["records", "Records", ListBullets], ["photos", "Photos", Images], ["videos", "Videos", PlayCircle], ["calendar", "Calendar", CalendarBlank]];
const fmt = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;
const monthKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;
const monthName = (d: Date) => d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/* a record's three numbers, in its sport's own terms */
function stats(r: Rec): [string, string][] {
  if (r.kg) return [[`${fmt(r.kg)} kg`, "Weight"]];
  const out: [string, string][] = [];
  if (r.km) out.push([`${fmt(r.km)} km`, "Distance"]);
  if (r.skips) out.push([fmt(r.skips), "Skips"]);
  out.push([clock(r.min), "Duration"]);
  if (r.elev > 0) out.push([`${fmt(r.elev)} m`, "Elev. gain"]);
  else if (r.steps) out.push([fmt(r.steps), "Steps"]);
  else if (out.length < 2) out.push(["1", "Session"]);
  return out.slice(0, 3);
}
function Stats({ r, size = 17, max = 3 }: { r: Rec; size?: number; max?: number }) {
  return (
    <div style={{ display: "flex", marginTop: 8 }}>
      {stats(r).slice(0, max).map(([v, l], i) => (
        <div key={l} style={{ paddingLeft: i ? 14 : 0, marginLeft: i ? 14 : 0, borderLeft: i ? "1px solid var(--line)" : "none" }}>
          <b className="num" style={{ display: "block", fontSize: size, letterSpacing: 0, lineHeight: 1.2 }}>{v}</b>
          <span className="cap">{l}</span>
        </div>
      ))}
    </div>
  );
}

/* the rail down the left: the sport, then a line to the next */
function Rail({ r, last }: { r: Rec; last?: boolean }) {
  return (
    <div style={{ position: "relative", display: "grid", justifyItems: "center", alignContent: "start" }}>
      {!last && <span aria-hidden style={{ position: "absolute", top: 18, bottom: -12, width: 2, background: "#E3E8F0" }} />}
      <span style={{ position: "relative", width: 38, height: 38, borderRadius: "50%", background: "#fff", boxShadow: "0 2px 8px rgba(11,18,32,0.1), 0 0 0 1px var(--line)", display: "grid", placeItems: "center" }}><SportIcon Icon={byId(r.activity).Icon} size={20} /></span>
    </div>
  );
}
const shareBtn = (onShare: () => void, label: string) => (
  <button type="button" className="icon-btn" aria-label={`Share ${label}`} onClick={(e) => { e.stopPropagation(); onShare(); }} style={{ width: 40, height: 40, border: 0, flex: "none", color: "var(--ink)" }}><ShareNetwork size={21} /></button>
);

function RecordCard({ r, go, onShare, last }: { r: Rec; go: (r: Route) => void; onShare: () => void; last?: boolean }) {
  // a photo only when one was attached; otherwise the card is text only
  const PH = r.photos[0] ? 126 : 0;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "38px 1fr", gap: 10, paddingBottom: 14 }}>
      <Rail r={r} last={last} />
      <article style={{ position: "relative", background: "#fff", borderRadius: "var(--r-card)", border: "1px solid var(--line)", boxShadow: "0 2px 10px -6px rgba(11,18,32,0.12)", overflow: "hidden" }}>
        <button type="button" onClick={() => go("summary")} aria-label={`${r.title}, ${whenLong(r.date)}`} style={{ display: "block", width: "100%", textAlign: "left" }}>
          {r.photos[0] && <img src={r.photos[0]} alt="" loading="lazy" style={{ display: "block", width: "100%", height: PH, objectFit: "cover" }} />}
          {/* one 14px inset on every side; the share button keeps the top-right corner */}
          <div style={{ padding: 14 }}>
            <h3 style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-0.01em", paddingRight: 40 }}>{r.title}</h3>
            <Stats r={r} />
            <p className="cap num" style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12.5, marginTop: 10, letterSpacing: 0, whiteSpace: "nowrap", overflow: "hidden" }}>
              <span style={{ flex: "none" }}>{r.date.getDate()} {r.date.toLocaleDateString("en-GB", { month: "short" }).slice(0, 3)}, {r.date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
              {r.place !== "Home" && <><span aria-hidden>·</span><MapPin size={12} aria-hidden style={{ flex: "none" }} /><span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{r.place}</span></>}
            </p>
            {r.note && <p style={{ fontSize: 14, lineHeight: 1.45, marginTop: 8, paddingLeft: 10, borderLeft: "2.5px solid var(--blue)" }}>{r.note}</p>}
          </div>
        </button>
        <span style={{ position: "absolute", top: PH + 4, right: 4 }}>{shareBtn(onShare, r.title)}</span>
      </article>
    </div>
  );
}

/* the short card under the calendar: words left, photo right */
function DayCard({ r, go, onShare, last }: { r: Rec; go: (r: Route) => void; onShare: () => void; last?: boolean }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "38px 1fr", gap: 10, paddingBottom: 12 }}>
      <Rail r={r} last={last} />
      <article style={{ position: "relative", background: "#fff", borderRadius: "var(--r-card)", border: "1px solid var(--line)", boxShadow: "0 2px 10px -6px rgba(11,18,32,0.12)" }}>
        <button type="button" onClick={() => go("summary")} style={{ display: "block", width: "100%", padding: 14, textAlign: "left" }}>
          <b style={{ display: "block", fontSize: 16, letterSpacing: "-0.01em", paddingRight: 40 }}>{r.title}</b>
          <Stats r={r} size={16} />
          <span className="cap num" style={{ display: "block", marginTop: 10, fontSize: 12.5, letterSpacing: 0 }}>{r.date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}{r.place !== "Home" ? ` · ${r.place}` : ""}</span>
        </button>
        <span style={{ position: "absolute", top: 4, right: 4 }}>{shareBtn(onShare, r.title)}</span>
      </article>
    </div>
  );
}

function Calendar({ recs, go, onShare }: { recs: Rec[]; go: (r: Route) => void; onShare: (r: Rec) => void }) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [day, setDay] = useState(today);
  const byDay = useMemo(() => {
    const m = new Map<string, Rec[]>();
    for (const r of recs) { const k = r.date.toDateString(); m.set(k, [...(m.get(k) ?? []), r]); }
    return m;
  }, [recs]);
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
  const cells = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const rows = cells[35].getMonth() !== month.getMonth() ? cells.slice(0, 35) : cells;
  const earliest = recs[recs.length - 1]?.date ?? today;
  const canBack = month > new Date(earliest.getFullYear(), earliest.getMonth(), 1), canNext = month < new Date(today.getFullYear(), today.getMonth(), 1);
  const move = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const dayRecs = (byDay.get(day.toDateString()) ?? []).slice().sort((a, b) => a.date.getTime() - b.date.getTime());
  const plan = day >= today ? planFor(day, today) : undefined;
  const nav = (on: boolean, n: number, l: string, I: typeof CaretLeft) => <button type="button" className="icon-btn" aria-label={l} disabled={!on} onClick={() => move(n)} style={{ width: 40, height: 40, opacity: on ? 1 : 0.35 }}><I size={18} weight="bold" /></button>;
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
        {nav(canBack, -1, "Previous month", CaretLeft)}
        <h2 className="h2" style={{ fontSize: 18 }} aria-live="polite">{monthName(month)}</h2>
        {nav(canNext, 1, "Next month", CaretRight)}
      </div>
      <div role="grid" aria-label={monthName(month)} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", rowGap: 8, marginTop: 10 }}>
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="cap" style={{ textAlign: "center", fontWeight: 600, fontSize: 12.5 }}>{d}</span>)}
        {rows.map((d) => {
          const out = d.getMonth() !== month.getMonth(), list = byDay.get(d.toDateString()) ?? [], on = sameDay(d, day);
          const isToday = sameDay(d, today), future = d > today, planned = future && !out && !!planFor(d, today);
          const A = list[0] ? byId(list[0].activity) : null;
          const bg = on ? "var(--blue)" : A ? "#0B1220" : future ? "#fff" : "#F2F4F7";
          return (
            <span key={d.toISOString()} style={{ display: "grid", placeItems: "center" }}>
              <button type="button" onClick={() => !out && setDay(d)} disabled={out} aria-pressed={on}
                aria-label={`${d.toDateString()}${list.length ? `, ${plural(list.length, "record")}` : ""}${planned ? ", planned" : ""}`}
                style={{ position: "relative", width: 38, height: 38, borderRadius: "50%", display: "grid", placeItems: "center", background: out ? "transparent" : bg,
                  color: on || A ? "#fff" : out ? "#B4BBC6" : "var(--ink)", fontSize: 14, fontWeight: isToday ? 750 : 550,
                  border: planned && !on ? "1.5px dashed #8A93A3" : future && !out && !on ? "1px solid var(--line)" : "none",
                  boxShadow: isToday && !on ? "0 0 0 2px #fff, 0 0 0 3.5px var(--blue)" : "none" }}>
                {d.getDate()}
                {list.length > 1 && !out && <span aria-hidden style={{ position: "absolute", top: -1, right: -1, width: 11, height: 11, borderRadius: "50%", background: on ? "#fff" : "var(--blue)", border: "2px solid #fff" }} />}
              </button>
            </span>
          );
        })}
      </div>

      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", margin: "22px 0 10px", paddingTop: 16, borderTop: "1px solid var(--line)" }}>
        <h2 className="h2">{day.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</h2>
        <span className="cap">{plural(dayRecs.length, "record")}</span>
      </div>
      {dayRecs.map((r, i) => <DayCard key={r.id} r={r} go={go} onShare={() => onShare(r)} last={i === dayRecs.length - 1} />)}
      {!dayRecs.length && (
        <div style={{ padding: "18px 16px", borderRadius: "var(--r-tile)", background: "#F4F6FA", textAlign: "center" }}>
          {plan ? <><p style={{ fontWeight: 650 }}>Planned: {plan.name}</p><p className="cap" style={{ marginTop: 2 }}>{byId(plan.activity).name}{plan.amount ? ` · ${plan.amount}` : ""}{plan.place ? ` · ${plan.place}` : ""}</p></>
            : <p className="meta">Nothing logged on this day.</p>}
        </div>
      )}
    </>
  );
}

/* pick one or more activities; plain chips with counts, like the Search filter */
function ActivityFilter({ options, value, onApply, onClose }: { options: string[]; value: string[]; onApply: (v: string[]) => void; onClose: () => void }) {
  const [sel, setSel] = useState(value);
  const n = sel.length ? RECORDS.filter((r) => sel.includes(r.activity)).length : RECORDS.length;
  return (
    <Sheet id="tl-filter" title="Filter" sub="Show records for the activities you pick." onClose={onClose}>
      <div role="group" aria-label="Activities" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
        {options.map((a) => {
          const on = sel.includes(a);
          return <button key={a} type="button" aria-pressed={on} onClick={() => setSel(on ? sel.filter((x) => x !== a) : [...sel, a])}
            style={{ height: 36, padding: "0 13px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13.5, fontWeight: on ? 650 : 500, background: on ? "var(--blue)" : "#fff", color: on ? "#fff" : "var(--ink)", border: `1px solid ${on ? "var(--blue)" : "var(--line)"}` }}>
            {byId(a).name}<span className="num" style={{ fontSize: 12, opacity: 0.7 }}>{RECORDS.filter((r) => r.activity === a).length}</span></button>;
        })}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: sel.length ? "1fr 2fr" : "1fr", gap: 8, padding: "18px 0 14px" }}>
        {sel.length > 0 && <button type="button" className="btn btn-soft" onClick={() => setSel([])}>Clear</button>}
        <button type="button" className="btn btn-blue" onClick={() => { onApply(sel); onClose(); }}>Show {plural(n, "record")}</button>
      </div>
    </Sheet>
  );
}

export default function Timeline({ go }: { go: (r: Route) => void }) {
  const [view, setView] = useState<View>("records");
  const [sel, setSel] = useState<string[]>([]);
  const [filter, setFilter] = useState(false);
  const [dates, setDates] = useState<Dates>(() => ({ span: "all", from: iso(new Date(Date.now() - 30 * 864e5)), to: iso(new Date()) }));
  const [sort, setSort] = useState<Sort>("new");
  const [more, setMore] = useState(15);
  const [share, setShare] = useState<Rec | null>(null);
  const [media, setMedia] = useState<Media | null>(null);
  const sports = useMemo(() => itemsOf("activities").map((x) => x.key), []);
  const mine = RECORDS.filter((r) => !sel.length || sel.includes(r.activity));
  const { start, end } = bounds(dates, RECORDS);
  const inDates = mine.filter((r) => r.date >= start && r.date <= end);
  const sorted = [...inDates].sort((a, b) => (sort === "old" ? a.date.getTime() - b.date.getTime() : b.date.getTime() - a.date.getTime()));
  const shown = sorted.slice(0, more);
  const byMonth = true;
  const groups = byMonth
    ? shown.reduce<{ key: string; label: string; items: Rec[] }[]>((acc, r) => { const k = monthKey(r.date), l = acc[acc.length - 1]; if (l && l.key === k) l.items.push(r); else acc.push({ key: k, label: monthName(r.date), items: [r] }); return acc; }, [])
    : [{ key: "all", label: "", items: shown }];
  const monthCount = (k: string) => sorted.filter((r) => monthKey(r.date) === k).length;
  const media_ = mine.flatMap((r) => view === "videos"
    ? Array.from({ length: r.videos }, (_, i) => ({ id: `${r.id}-v${i}`, src: r.photos[0] ?? goalPhoto(r.activity).src, video: true, r }))
    : r.photos.map((src, i) => ({ id: `${r.id}-p${i}`, src, video: false, r })));
  const mGroups = media_.reduce<{ key: string; label: string; items: Media[] }[]>((acc, m) => { const k = monthKey(m.r.date), l = acc[acc.length - 1]; if (l && l.key === k) l.items.push(m); else acc.push({ key: k, label: monthName(m.r.date), items: [m] }); return acc; }, []);

  return (
    <>
    <div className="body">
      <div style={{ position: "sticky", top: 0, zIndex: 6, background: "var(--bg)" }}>
        <StatusBar />
        <header className="pad top" style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <div>
            <h1 className="title">Timeline</h1>
            <p className="meta" style={{ marginTop: 4 }}>Your journey, day by day.</p>
          </div>
          <button type="button" className="icon-btn" onClick={() => setFilter(true)} aria-label={sel.length ? `Filter, ${sel.length} activities` : "Filter by activity"}
            style={{ width: 44, height: 44, color: sel.length ? "#fff" : "var(--blue)", background: sel.length ? "var(--blue)" : undefined, position: "relative", flex: "none" }}>
            <SlidersHorizontal size={21} />
            {sel.length > 0 && <span className="num" style={{ position: "absolute", top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 999, background: "var(--ink)", color: "#fff", fontSize: 11, fontWeight: 700, display: "grid", placeItems: "center", padding: "0 5px", border: "2px solid #fff" }}>{sel.length}</span>}
          </button>
        </header>
        {/* one line, one track: the blue pill slides to the view you pick */}
        <div className="pad" style={{ paddingTop: 14, paddingBottom: 12 }}>
          <div role="tablist" aria-label="Timeline views" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", padding: 3, borderRadius: 999, background: "#E9EDF4" }}>
            {VIEWS.map(([v, l, I]) => {
              const on = v === view;
              return (
                <button key={v} type="button" role="tab" aria-selected={on} onClick={() => setView(v)}
                  style={{ position: "relative", height: 38, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", gap: 4, fontSize: 12.5, fontWeight: on ? 650 : 550, letterSpacing: "-0.01em", color: on ? "#fff" : "var(--gray)", whiteSpace: "nowrap", transition: "color .2s" }}>
                  {on && <motion.span layoutId="tl-tab" aria-hidden transition={{ type: "spring", stiffness: 420, damping: 36 }} style={{ position: "absolute", inset: 0, borderRadius: 999, background: "var(--blue)", boxShadow: "0 2px 8px -2px rgba(0,84,251,0.45)" }} />}
                  <span style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 4 }}><I size={15} weight={on ? "fill" : "regular"} aria-hidden />{l}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="pad" style={{ paddingBottom: 120 }}>
        {sel.length > 0 && (
          <div role="group" aria-label="Filtered activities" style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none", margin: "0 -20px 12px", padding: "0 20px" }}>
            {sel.map((a) => <button key={a} type="button" onClick={() => setSel(sel.filter((x) => x !== a))} aria-label={`Remove ${byId(a).name}`} style={{ flex: "none", height: 32, padding: "0 10px 0 12px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, background: "var(--blue-50)", color: "var(--blue)" }}>{byId(a).name}<X size={11} weight="bold" aria-hidden /></button>)}
            <button type="button" onClick={() => setSel([])} style={{ flex: "none", height: 32, padding: "0 8px", fontSize: 13, fontWeight: 600, color: "var(--gray)" }}>Clear</button>
          </div>
        )}
        {view === "records" && (
          <>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
              <DatePick value={dates} onChange={(d) => { setDates(d); setMore(15); }} />
              <span style={{ marginLeft: "auto" }}><Picker label="Sort" value={sort} onChange={setSort} options={[["new", "Newest"], ["old", "Oldest"]]} Icon={ArrowsDownUp} /></span>
            </div>
            {!sorted.length && <NotFound title="No records here" body="Nothing was logged in these dates. Pick wider dates or another activity." action={<button type="button" className="btn btn-soft" style={{ marginTop: 16, padding: "0 22px" }} onClick={() => { setDates({ ...dates, span: "all" }); setSel([]); }}>Show everything</button>} />}
            {groups.map((g) => (
              <section key={g.key} aria-label={g.label || "Records"}>
                {g.label && <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", margin: "20px 0 12px" }}><h2 className="h2">{g.label}</h2><span className="cap">{plural(monthCount(g.key), "record")}</span></div>}
                {!g.label && <div style={{ height: 16 }} />}
                {g.items.map((r, i) => <RecordCard key={r.id} r={r} go={go} onShare={() => setShare(r)} last={i === g.items.length - 1} />)}
              </section>
            ))}
            {sorted.length > more && <button type="button" className="btn btn-soft" style={{ width: "100%", marginTop: 6 }} onClick={() => setMore(more + 15)}>Show {Math.min(15, sorted.length - more)} more</button>}
          </>
        )}

        {(view === "photos" || view === "videos") && (
          <>
            {!media_.length && <NotFound title={`No ${view} yet`} body={`Add ${view} to a record and they gather here, month by month.`} />}
            {mGroups.slice(0, 8).map((g) => (
              <section key={g.key} style={{ marginTop: 6, marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}><h2 className="h2">{g.label}</h2><span className="cap">{plural(g.items.length, view === "videos" ? "video" : "photo")}</span></div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4 }}>
                  {g.items.map((m) => (
                    <button key={m.id} type="button" onClick={() => setMedia(m)} aria-label={`${m.video ? "Video" : "Photo"} from ${m.r.title}, ${m.r.date.toDateString()}`} style={{ position: "relative", aspectRatio: "1", borderRadius: 10, overflow: "hidden" }}>
                      <img src={m.src} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                      {m.video && <span style={{ position: "absolute", right: 6, bottom: 6, display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 7px", borderRadius: 999, background: "rgba(11,18,32,0.7)", color: "#fff", fontSize: 11, fontWeight: 650 }}><Play size={10} weight="fill" />0:{String(12 + (m.r.min % 40)).padStart(2, "0")}</span>}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </>
        )}

        {view === "calendar" && <Calendar recs={mine} go={go} onShare={setShare} />}
      </div>
    </div>
    <AnimatePresence>{filter && <ActivityFilter key="filter" options={sports} value={sel} onApply={(v) => { setSel(v); setMore(15); }} onClose={() => setFilter(false)} />}</AnimatePresence>
    <AnimatePresence>{share && <ShareSheet key="share" r={share} onClose={() => setShare(null)} />}</AnimatePresence>
    <AnimatePresence>{media && <MediaViewer key="viewer" m={media} onClose={() => setMedia(null)} go={go} />}</AnimatePresence>
    </>
  );
}
