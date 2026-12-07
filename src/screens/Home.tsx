import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Bell, PencilSimple, Plus, MapPin, CaretRight, Flag, Trophy, Quotes, X } from "@phosphor-icons/react";
import { StatusBar, Wordmark, SportIcon, type Route } from "../components";
import type { SportIconType } from "../sportIcons";
import { athlete, goal as kavyaGoal, otherGoals, entries, locations, bests, byId } from "../data";
import { goalPhoto, type Profile } from "./Onboarding";
import { DisciplineSheet, DisciplineWeek } from "./Discipline";
import { cardSkin, grainUrl, onWhitePage, type HomeStyle } from "../homeStyle";
import { planFor, usePlans } from "../plans";
import { cumulative, fmtN, fmtHours, fmtTime, amount, goalText } from "../metrics";

const fmt = (n: number) => n.toLocaleString("en-IN");
/* Count goals (steps, skips, floors...) run to big numbers: 175000 reads "175K" where space is tight */
const MEASURES = ["km", "mi", "m", "h", "kg", "lb"];
const isCount = (unit: string) => !MEASURES.includes(unit);
const compact = (n: number) => (Math.abs(n) >= 10000 ? new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n) : fmt(n));
// route labels: big counts drop the unit (the headline carries it), so every stop reads the same way
const tight = (n: number, unit: string, big: boolean) => (big ? compact(n) : `${fmt(n)} ${unit}`);

/* Goal route, as on the onboarding goal card: a dotted climb from today to the flag, with three quarter
   stops between. Each stop drops a faint grid line to one row along the foot, where its date and the
   amount you should be at by then line up. */
const fmtDay = (days: number) => new Date(Date.now() + days * 864e5).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
/* The route draws itself once, the first time Home opens after the app starts; coming back to Home
   later (another tab, a style change) shows it already drawn. */
let routeDrawn = false;
function GoalPath({ days, vals, started, Icon }: { days: number; vals: string[]; started: boolean; Icon: SportIconType }) {
  const [play] = useState(() => !routeDrawn);
  useEffect(() => { routeDrawn = true; }, []);
  const W = 300, H = 92, foot = H + 22;
  // stops sit on an easing curve (gentle start, steeper finish), joined by a smooth Catmull-Rom spline
  const pts = [0, 1, 2, 3, 4].map((i) => [(W * i) / 4, H - H * Math.pow(i / 4, 1.55)] as const);
  const d = pts.reduce((acc, [x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const p0 = pts[Math.max(0, i - 2)], p1 = pts[i - 1], p3 = pts[Math.min(pts.length - 1, i + 1)];
    const c1 = [p1[0] + (x - p0[0]) / 6, p1[1] + (y - p0[1]) / 6], c2 = [x - (p3[0] - p1[0]) / 6, y - (p3[1] - p1[1]) / 6];
    return `${acc} C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${x} ${y}`;
  }, "");
  const font = "Inter Variable, Inter, system-ui";
  return (
    <svg viewBox={`-16 -26 ${W + 32} ${foot + 66}`} width="100%" aria-hidden style={{ display: "block", overflow: "visible" }}>
      <defs>
        <mask id="home-route"><motion.path d={d} fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round"
          initial={play ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ delay: 0.3, duration: 1.4, ease: [0.65, 0, 0.35, 1] }} /></mask>
        <radialGradient id="home-glow"><stop offset="0" stopColor="#9CC0FF" stopOpacity="0.75" /><stop offset="1" stopColor="#9CC0FF" stopOpacity="0" /></radialGradient>
      </defs>
      {/* mild vertical grid from each stop down to its label row, and a hairline the labels sit under */}
      {pts.map(([x, y], i) => <line key={i} x1={x} x2={x} y1={y + (i ? 7 : 15)} y2={foot} stroke="rgba(255,255,255,0.14)" strokeWidth="1" />)}
      <line x1={0} x2={W} y1={foot} y2={foot} stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      <path d={d} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeDasharray="0 7" mask="url(#home-route)" />
      {pts.map(([x, y], i) => {
        const start = i === 0, end = i === 4, date = fmtDay(Math.round((days * i) / 4));
        // first label hangs right of its line, the goal's hangs left, the rest centre on theirs
        const anchor = start ? "start" : end ? "end" : "middle", lx = start ? x - 12 : end ? x + 12 : x;
        return (
          <motion.g key={i} initial={play ? { opacity: 0, scale: 0.4 } : false} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.3, duration: 0.35 }} style={{ transformOrigin: `${x}px ${y}px` }}>
            {end && <circle cx={x} cy={y} r="20" fill="url(#home-glow)" />}
            {start ? (
              <g>
                {/* soft pulse: a gentle ring that swells and fades, slow and eased, never a sharp blink */}
                <motion.circle cx={x} cy={y} r="13" fill="none" stroke="#9CC0FF" strokeWidth="1.5" initial={{ r: 13, opacity: 0 }}
                  animate={{ r: [13, 19, 13], opacity: [0, 0.55, 0] }} transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }} />
                <circle cx={x} cy={y} r="13" fill="#0054FB" stroke="#fff" strokeWidth="2" />
                <g transform={`translate(${x - 8} ${y - 8})`} style={{ color: "#fff" }}><Icon size={16} weight="duotone" color="#fff" /></g>
              </g>
            ) : end ? (
              <g color="#fff"><circle cx={x} cy={y} r="5" fill="#fff" /><Flag size={20} weight="fill" x={x - 3} y={y - 24} /></g>
            ) : (
              <circle cx={x} cy={y} r="5.5" fill="#fff" />
            )}
            <text x={lx} y={foot + 18} textAnchor={anchor} fill="#fff" fontSize="12" fontWeight="600" fontFamily={font}>{start ? "Today" : date}</text>
            <text x={lx} y={foot + 33} textAnchor={anchor} fill="rgba(255,255,255,0.88)" fontSize="11" fontFamily={font}>{start && started && vals[0] ? `${vals[0]}` : vals[i]}</text>
          </motion.g>
        );
      })}
    </svg>
  );
}

export default function Home({ go, profile, edited = null, look = "blue" }: { go: (r: Route) => void; profile: Profile | null; edited?: Profile | null; look?: HomeStyle }) {
  const skin = cardSkin[look];
  const white = onWhitePage(look);
  const fresh = !!profile;
  // the goal on show: one changed on Edit goal, else the new member's own, else the sample member's
  const src = edited ?? profile;
  const g = src
    ? { title: `${byId(src.activity).name} ${goalText(src.goal)}`, current: src.current, target: src.target, unit: src.unit, due: src.due, daysLeft: src.daysLeft, history: [] as number[] }
    // days left come from the due date, so the route's goal date and the "days left" tile always agree
    : { ...kavyaGoal, daysLeft: Math.max(1, Math.ceil((new Date(kavyaGoal.due).getTime() - Date.now()) / 864e5)) };
  const pct = g.current / g.target;
  const perWeek = (g.target - g.current) / (g.daysLeft / 7);
  /* The hero numbers, in the goal's own terms: a running total for cumulative goals, the latest
     weigh-in for Body weight, the best result so far for Performance */
  const pg = src ? src.goal : null;
  const hero = !pg || cumulative(pg.metric)
    ? { big: pg?.metric === "duration" ? fmtN(g.current) : fmt(g.current), of: ` / ${pg ? amount(pg, pg.target) : `${fmt(g.target)} ${g.unit}`}`,
        chips: [[`${Math.round(pct * 100)}%`, "complete"], [String(g.daysLeft), "days left"],
          isCount(g.unit) && g.target - g.current >= 10000 ? [compact(g.target - g.current), "to go"] : pg ? [amount(pg, g.target - g.current), "to go"] : [fmt(g.target - g.current), `${g.unit} to go`]],
        week: pg ? (pg.metric === "duration" ? fmtHours(Math.round(perWeek * 4) / 4) : `${fmt(Math.ceil(perWeek))} ${g.unit}`) : `${fmt(Math.round(perWeek))} ${g.unit}` }
    : pg.metric === "weight"
      ? { big: fmtN(pg.current), of: ` ${pg.unit} now, target ${fmtN(pg.target)} ${pg.unit}`,
          chips: [[`${fmtN(Math.round(Math.abs(pg.current - pg.target) * 10) / 10)} ${pg.unit}`, "to go"], [String(g.daysLeft), "days left"]],
          week: `${fmtN(Math.round((Math.abs(pg.current - pg.target) / (g.daysLeft / 7)) * 10) / 10)} ${pg.unit}` }
      // no best yet: a zero in the goal's own time format, not a dash
      : { big: pg.best ? fmtTime(pg.best) : pg.timeFmt === "sec" ? "0:00.00" : "0:00", of: ` ${pg.best ? "best, " : ""}target ${fmtTime(pg.target)} over ${fmtN(pg.perfDist ?? 0)} ${pg.perfUnit}`,
          chips: [[fmtTime(pg.target), "target time"], [String(g.daysLeft), "days left"]], week: "" };
  const motto = src ? src.motto : "Consistency beats intensity.";
  const activity = byId(src ? src.activity : kavyaGoal.activity);
  const photo = goalPhoto(activity.id);
  // the route's stops: what's done is where today starts, and the quarters split what is left (as on the onboarding card)
  const routeVals = [0, 1, 2, 3, 4].map((i) => {
    if (!pg) return tight(Math.round(g.current + ((g.target - g.current) * i) / 4), g.unit, isCount(g.unit) && g.target >= 10000);
    if (pg.metric === "performance") return i === 4 ? fmtTime(pg.target) : i === 0 && pg.best ? `best ${fmtTime(pg.best)}` : "";
    if (pg.metric === "weight") return `${fmtN(Math.round((pg.current + ((pg.target - pg.current) * i) / 4) * 10) / 10)} ${pg.unit}`;
    const done = Math.min(Math.max(pg.current, 0), pg.target);
    const v = i === 4 ? pg.target : pg.metric === "duration" ? Math.round((done + ((pg.target - done) * i) / 4) * 2) / 2 : Math.round(done + ((pg.target - done) * i) / 4);
    return isCount(pg.unit) && pg.metric !== "duration" ? tight(v, pg.unit, pg.target >= 10000) : amount(pg, v);
  });
  const started = !pg || (cumulative(pg.metric) && pg.current > 0);
  // the nudge speaks to the athlete by name and follows where the goal stands
  const name = fresh ? profile.name || athlete.first : athlete.first;
  const nudge = fresh ? `Here's your goal, ${name}. Let's start the line.`
    : pct >= 1 ? `Goal reached, ${name}. Take the win.`
    : g.daysLeft <= 7 ? `Last week, ${name}. Every session counts.`
    : pct >= 0.9 ? `Almost there, ${name}. Finish strong.`
    : pct >= 0.7 ? `Final stretch, ${name}. Keep climbing.`
    : pct >= 0.5 ? `Past halfway, ${name}. Stay steady.`
    : pct >= 0.25 ? `Momentum is building, ${name}.`
    : `Every session moves the line, ${name}.`;
  const pace = `${fresh ? `Your first ${activity.name.toLowerCase()} starts the line.` : `On pace for ${g.due}.`} ${hero.week ? `About ${hero.week} a week gets you there.` : "Log a timed effort at this distance to set your first mark."}`;
  // Pro is offered here, after they've seen their goal live, never as a gate between the goal card and the app
  const [proOffer, setProOffer] = useState(fresh);
  const [discipline, setDiscipline] = useState(false);
  usePlans(); // Today's plan follows what's scheduled
  // header tone follows what is under it: clear over the blue, frosted blue while the card passes, white once the page turns white
  const [tone, setTone] = useState<"clear" | "blue" | "light">("clear");

  return (
    <>
    <div className="body" style={{ background: white ? "#fff" : "linear-gradient(180deg, #0A47EC 0px, #1A5BFF 240px, #4F86FF 430px, #A9C6FF 560px, #E6EFFF 650px, #fff 720px) no-repeat, #fff", backgroundAttachment: "local" }}
      onScroll={(e) => { const t = e.currentTarget.scrollTop; const n = white ? (t < 4 ? "clear" : "light") : t < 4 ? "clear" : t < 420 ? "blue" : "light"; if (n !== tone) setTone(n); }}>
      {/* status bar and header stay pinned while the page scrolls; a frosted fill and hairline appear once content passes under */}
      <header className="pad top" style={{ position: "sticky", top: 0, zIndex: 20, display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 10,
        background: tone === "light" ? "rgba(255,255,255,0.88)" : tone === "blue" ? "rgba(10,71,236,0.84)" : "transparent",
        backdropFilter: tone === "clear" ? "none" : "blur(18px) saturate(1.4)", WebkitBackdropFilter: tone === "clear" ? "none" : "blur(18px) saturate(1.4)",
        borderBottom: `1px solid ${tone === "light" ? "var(--line)" : tone === "blue" ? "rgba(255,255,255,0.14)" : "transparent"}`, transition: "border-color .25s, background .25s" }}>
        <StatusBar onBlue={!white && tone !== "light"} />
        <Wordmark width={98} color={white || tone === "light" ? "#000" : "#fff"} />
        <button className={`icon-btn${white || tone === "light" ? "" : " on-blue"}`} aria-label={fresh ? "Notifications" : "Notifications, 2 unread"} style={{ position: "relative" }}>
          <Bell size={20} />
          {!fresh && <span style={{ position: "absolute", top: 10, right: 11, width: 8, height: 8, borderRadius: "50%", background: "#2FD4EC", border: `2px solid ${white || tone === "light" ? "#fff" : "#1A5BFF"}` }} />}
        </button>
      </header>

      <div className="pad" style={{ marginTop: 14 }}>

        {/* Goal card: dark in every style (photo graded into deep blue, or blended gradient), the goal on top, glass stat tiles at the foot */}
        <motion.section aria-label={`Primary goal, ${g.title}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          style={{ position: "relative", marginTop: 0, borderRadius: 20, overflow: "hidden", isolation: "isolate", color: "#fff", background: skin.base, border: skin.border, boxShadow: skin.shadow }}>
          {/* a blended photo sits above the colour as texture; otherwise the colour is a scrim over the photo */}
          {skin.photo && <img src={photo.src} alt="" aria-hidden style={{ position: "absolute", inset: 0, zIndex: skin.photoBlend ? -1 : -2, width: "100%", height: "100%", objectFit: "cover", objectPosition: photo.pos, filter: skin.photoFilter,
            mixBlendMode: skin.photoBlend?.mode, opacity: skin.photoBlend?.opacity ?? 1 }} />}
          <span aria-hidden style={{ position: "absolute", inset: 0, zIndex: skin.photoBlend ? -2 : -1, background: skin.overlay }} />
          {skin.grain && <span aria-hidden style={{ position: "absolute", inset: 0, zIndex: -1, backgroundImage: grainUrl, opacity: 0.05, mixBlendMode: "overlay" }} />}
          {skin.blobs?.map((b, i) => (
            <span key={i} aria-hidden style={{ position: "absolute", zIndex: -1, width: b.w, height: b.h, left: b.left, right: b.right, top: b.top, bottom: b.bottom,
              borderRadius: "50%", background: b.color, opacity: b.opacity, filter: "blur(46px)" }} />
          ))}

          <div style={{ padding: "18px 18px 0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span aria-hidden style={{ flex: "none", display: "grid" }}><activity.Icon size={22} weight="fill" color="#fff" /></span>
              {/* every style: one line, the sport and that it is the primary goal */}
              <span style={{ flex: 1, minWidth: 0 }}>
                <h2 style={{ fontSize: 15, fontWeight: 500, lineHeight: 1.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{activity.name} <span style={{ color: "rgba(255,255,255,0.9)", fontWeight: 400 }}>as primary goal</span></h2>
              </span>
              <button className="icon-btn on-blue" aria-label="Edit goal" onClick={() => go("editgoal")} style={{ width: 36, height: 36, flex: "none" }}><PencilSimple size={16} /></button>
            </div>
            <p className="num" style={{ fontSize: hero.big.length <= 4 ? 46 : hero.big.length <= 6 ? 40 : 34, fontWeight: 650, lineHeight: 1.05, marginTop: 20 }}>
              {hero.big}<span style={{ fontSize: 15, fontWeight: 500, color: "rgba(255,255,255,0.92)", letterSpacing: 0 }}>{hero.of}</span>
            </p>
            <p style={{ fontSize: 12.5, fontWeight: 500, color: "rgba(255,255,255,0.88)", marginTop: 6 }}>{nudge}</p>
            <div style={{ margin: "14px 4px 0" }}><GoalPath days={g.daysLeft} vals={routeVals} started={started} Icon={activity.Icon} /></div>
          </div>

          {white ? (
          /* White: one frosted strip split by hairlines, with the pace note closing it */
          <div style={{ margin: "26px 14px 14px", borderRadius: 16, overflow: "hidden", background: "rgba(2,18,63,0.38)", border: "1px solid rgba(255,255,255,0.12)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08)", backdropFilter: "blur(20px) saturate(1.2)", WebkitBackdropFilter: "blur(20px) saturate(1.2)" }}>
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${hero.chips.length}, 1fr)` }}>
              {hero.chips.map(([v, l], i) => (
                <div key={l} style={{ padding: "16px 16px 15px", borderLeft: i ? "1px solid rgba(255,255,255,0.1)" : "none", minWidth: 0 }}>
                  <p className="num" style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{v}</p>
                  <p style={{ fontSize: 11.5, lineHeight: 1.3, marginTop: 4, color: "rgba(255,255,255,0.72)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l}</p>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 12.5, lineHeight: 1.5, padding: "14px 16px 15px", borderTop: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.82)" }}>{pace}</p>
          </div>
          ) : (<>
          {/* supporting stats as glass chips in one row, then the pace note */}
          <div style={{ display: "flex", flexWrap: "nowrap", gap: 6, padding: "28px 12px 0" }}>
            {hero.chips.map(([v, l]) => (
              <span key={l} style={{ flex: "1 1 auto", minWidth: 0, display: "inline-flex", justifyContent: "center", alignItems: "baseline", gap: 4, height: 36, padding: "0 12px", borderRadius: 999, lineHeight: "36px", whiteSpace: "nowrap",
                /* liquid glass: nearly clear, lit along the top edge, frosting what sits behind it */
                background: "linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.05) 60%, rgba(255,255,255,0.1) 100%)",
                border: "1px solid rgba(255,255,255,0.3)",
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.5), inset 0 -1px 0 rgba(255,255,255,0.08), 0 6px 16px -10px rgba(0,20,90,0.55)",
                backdropFilter: "blur(20px) saturate(1.6)", WebkitBackdropFilter: "blur(20px) saturate(1.6)",
                fontSize: 12 }}>
                <strong className="num" style={{ fontWeight: 600, letterSpacing: 0 }}>{v}</strong>
                <span style={{ color: "rgba(255,255,255,0.9)" }}>{l}</span>
              </span>
            ))}
          </div>
          <p style={{ fontSize: 13, lineHeight: 1.5, padding: "18px 18px 22px", color: "rgba(255,255,255,0.92)" }}>{pace}</p>
          </>)}
        </motion.section>
      </div>


      <div className="pad" style={{ paddingBottom: 120, position: "relative" }}>

        <AnimatePresence>
          {proOffer && (
            <motion.div key="pro" className="card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
              style={{ position: "relative", padding: "16px 16px 16px 18px", marginBottom: 8, overflow: "hidden" }}>
              <p style={{ fontSize: 15, fontWeight: 600, paddingRight: 36 }}>Pace every week to {pg ? goalText(pg) : `${fmt(g.target)} ${g.unit}`}</p>
              <p className="meta" style={{ fontSize: 14, marginTop: 4, lineHeight: 1.45, paddingRight: 8 }}>Pro adds deadline projections, all-time bests and every sport. Free for 15 days.</p>
              <button className="btn btn-blue" onClick={() => go("pro")} style={{ height: 44, marginTop: 12, padding: "0 18px", fontSize: 15 }}>See Pro plans</button>
              <button className="icon-btn" aria-label="Dismiss Pro offer" onClick={() => setProOffer(false)}
                style={{ position: "absolute", top: 6, right: 6, border: 0, background: "transparent", color: "var(--gray)" }}><X size={18} /></button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Other goals */}
        <div className="sec"><h2 className="h2">Other goals</h2>
          {!fresh && <span style={{ display: "flex", gap: 16 }}><button className="link">View all</button><button className="link"><Plus size={14} weight="bold" />Add goal</button></span>}
        </div>
        {fresh ? (
          <button className="card" style={{ width: "100%", padding: 16, display: "grid", placeItems: "center", alignContent: "center", gap: 8, borderStyle: "dashed", color: "var(--blue)" }}>
            <Plus size={22} />
            <span style={{ fontSize: 14, fontWeight: 560 }}>Add a second goal</span>
            <span className="cap">Track another sport alongside {activity.name.toLowerCase()}</span>
          </button>
        ) : (
          /* photo cards: the sport's picture with its icon, the goal, where it stands and a progress bar */
          <div style={{ display: "flex", gap: 12, overflowX: "auto", scrollSnapType: "x mandatory", margin: "0 -20px", padding: "0 20px 4px", scrollbarWidth: "none" }}>
            {otherGoals.map((o) => {
              const A = byId(o.activity), p = Math.min(1, o.current / o.target);
              return (
                <button key={o.title} type="button" className="card" aria-label={`${o.title}, ${A.name}. ${fmtN(o.current)} of ${fmtN(o.target)} ${o.unit}, by ${o.due}`}
                  style={{ flex: "none", width: 232, padding: 0, overflow: "hidden", textAlign: "left", scrollSnapAlign: "start" }}>
                  <span style={{ position: "relative", display: "block", height: 124 }}>
                    <img src={o.img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                    <span aria-hidden style={{ position: "absolute", left: 10, top: 10, width: 40, height: 40, borderRadius: "50%", background: "#fff", display: "grid", placeItems: "center", boxShadow: "0 4px 12px -6px rgba(11,18,32,0.5)" }}>
                      <SportIcon Icon={A.Icon} size={22} />
                    </span>
                  </span>
                  <span style={{ display: "block", padding: "12px 14px 14px" }}>
                    <span style={{ display: "block", fontSize: 16, fontWeight: 700, letterSpacing: "-0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{o.title}</span>
                    <span className="cap" style={{ display: "block", marginTop: 2 }}>{A.name} · Other goal</span>
                    <span className="num" style={{ display: "block", marginTop: 10, fontSize: 15, fontWeight: 600, letterSpacing: 0 }}>{fmtN(o.current)} / {fmtN(o.target)} {o.unit}</span>
                    <span aria-hidden style={{ display: "block", height: 5, borderRadius: 3, background: "var(--line)", marginTop: 8, overflow: "hidden" }}>
                      <span style={{ display: "block", width: `${Math.max(p * 100, 3)}%`, height: "100%", borderRadius: 3, background: "var(--blue)" }} />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Discipline: this week's streak, opens the month calendar */}
        <DisciplineWeek fresh={fresh} onOpen={() => setDiscipline(true)} />

        {/* Today's plan */}
        <div className="sec"><h2 className="h2">Today's plan</h2><button className="link" onClick={() => go("schedule")}><Plus size={14} weight="bold" />Schedule</button></div>
        {(() => {
          // a session planned for today leads; otherwise today's done session (or a new member's first), with the next plan below it
          const today = new Date(), mine = planFor(today, today, fresh);
          const next = [1, 2, 3, 4, 5, 6, 7].map((n) => { const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + n); const p = planFor(d, today, fresh); return p && { p, d }; }).find(Boolean);
          const nextText = next ? `Next: ${next.p.name}${next.p.amount ? `, ${next.p.amount}` : ""}, ${next.d.toLocaleDateString("en-GB", { weekday: "long" })}` : "Nothing else planned this week";
          const PA = mine ? byId(mine.activity) : activity;
          return (
            <div className="card" style={{ padding: 18, display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ width: 44, height: 44, borderRadius: 14, background: "var(--blue-50)", color: "var(--blue)", display: "grid", placeItems: "center", flex: "none" }}><SportIcon Icon={PA.Icon} size={23} /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 16, fontWeight: 600 }}>{mine ? mine.name : fresh ? `Your first ${activity.name.toLowerCase()}` : "Tempo run, done"}</p>
                <p className="cap" style={{ marginTop: 2 }}>{mine ? [mine.amount, mine.place].filter(Boolean).join(" · ") || "Planned for today" : fresh ? "Start whenever you're ready" : nextText}</p>
              </div>
              {mine || fresh
                ? <button className="btn btn-blue" style={{ height: 42, padding: "0 18px", fontSize: 15 }} onClick={() => go("record")}>Start</button>
                : <button className="btn btn-soft" style={{ height: 42, padding: "0 18px", fontSize: 15 }} onClick={() => go("summary")}>View</button>}
            </div>
          );
        })()}

        {/* Recent activity */}
        <div className="sec"><h2 className="h2">Recent activity</h2>{!fresh && <button className="link" onClick={() => go("timeline")}>See all</button>}</div>
        {fresh ? (
          <p className="card meta" style={{ padding: 18, lineHeight: 1.5 }}>Nothing yet. Every activity you record lands here, with its route, stats and your notes.</p>
        ) : (
          <div className="card" style={{ padding: "4px 18px" }}>
            {entries.slice(0, 3).map((e, i) => {
              const A = byId(e.activity);
              return (
                <button key={e.id} onClick={() => go("summary")} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", textAlign: "left", padding: "14px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
                  <span style={{ width: 40, height: 40, borderRadius: 12, background: "var(--blue-50)", color: "var(--blue)", display: "grid", placeItems: "center", flex: "none" }}><SportIcon Icon={A.Icon} size={21} /></span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 15, fontWeight: 560 }}>{e.title}</span>
                    <span className="cap">{e.when}</span>
                  </span>
                  <span className="num" style={{ fontSize: 15, fontWeight: 600, letterSpacing: 0 }}>{e.distance ?? e.duration}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Top locations */}
        <div className="sec"><h2 className="h2">Top locations</h2>{!fresh && <button className="link">View all</button>}</div>
        {fresh ? (
          <p className="card meta" style={{ padding: 18, lineHeight: 1.5 }}>The places you return to most will show up here after a few activities.</p>
        ) : (
          <div className="card" style={{ padding: "4px 18px" }}>
            {locations.map((l, i) => (
              <div key={l.name} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
                <span style={{ width: 40, height: 40, borderRadius: 12, background: "var(--bg)", color: "var(--ink)", display: "grid", placeItems: "center", flex: "none" }}><MapPin size={19} weight="duotone" /></span>
                <span style={{ flex: 1 }}>
                  <span style={{ display: "block", fontSize: 15, fontWeight: 560 }}>{l.name}</span>
                  <span className="cap">{l.count} {l.kind}, last {l.last}</span>
                </span>
                <CaretRight size={16} color="var(--gray-2)" />
              </div>
            ))}
          </div>
        )}

        {/* Personal bests */}
        <div className="sec"><h2 className="h2">Personal bests</h2><button className="link"><Plus size={14} weight="bold" />Add</button></div>
        {fresh ? (
          <p className="card meta" style={{ padding: 18, lineHeight: 1.5 }}>Add up to four times, distances or lifts you're proud of. We'll flag it when you beat one.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {bests.map((b) => (
              <div key={b.label} className="card" style={{ padding: 16, position: "relative", overflow: "hidden" }}>
                {b.fresh && <span style={{ position: "absolute", inset: "0 0 auto 0", height: 3, background: "var(--splash)" }} />}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="cap">{b.label}</span>
                  {b.fresh && <Trophy size={15} weight="fill" color="var(--ink)" />}
                </div>
                <p className="num" style={{ fontSize: 24, fontWeight: 600, marginTop: 10 }}>{b.value}</p>
                <p className="cap" style={{ color: b.fresh ? "var(--blue)" : "var(--gray)" }}>{b.fresh ? "New, today" : b.when}</p>
              </div>
            ))}
          </div>
        )}

        {/* Motto */}
        {motto && <figure style={{ marginTop: 32, padding: "24px 4px 0", borderTop: "1px solid var(--line)" }}>
          <Quotes size={22} weight="fill" color="var(--gray-2)" />
          <blockquote style={{ fontSize: 24, fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1.2, marginTop: 10 }}>{motto}</blockquote>
          <figcaption className="cap" style={{ marginTop: 8 }}>Your motto</figcaption>
        </figure>}
      </div>
    </div>
    <AnimatePresence>{discipline && <DisciplineSheet fresh={fresh} onClose={() => setDiscipline(false)} />}</AnimatePresence>
    </>
  );
}
