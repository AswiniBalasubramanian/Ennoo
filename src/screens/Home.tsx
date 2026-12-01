import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Bell, PencilSimple, Plus, MapPin, CaretRight, Flag, Trophy, Quotes, X } from "@phosphor-icons/react";
import { StatusBar, Wordmark, Ring, SportIcon, type Route } from "../components";
import type { SportIconType } from "../sportIcons";
import { athlete, goal as kavyaGoal, otherGoals, entries, week, locations, bests, byId } from "../data";
import { goalPhoto, type Profile } from "./Onboarding";
import { cumulative, fmtN, fmtHours, fmtTime, amount, goalText } from "../metrics";

const fmt = (n: number) => n.toLocaleString("en-IN");

/* Goal route, the same as the onboarding goal card: a dotted climb from today to the deadline,
   with three quarter stops between. Each stop shows its date and where you should be by then. */
const fmtDay = (days: number) => new Date(Date.now() + days * 864e5).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
function GoalPath({ days, vals, started, Icon }: { days: number; vals: string[]; started: boolean; Icon: SportIconType }) {
  const W = 310, H = 96;
  const pts = [0, 1, 2, 3, 4].map((i) => [(W * i) / 4, H - (H * i) / 4] as const);
  const d = "M" + pts.map(([x, y]) => `${x} ${y}`).join(" L");
  return (
    <svg viewBox={`-14 -26 ${W + 28} ${H + 64}`} width="100%" aria-hidden style={{ display: "block", overflow: "visible" }}>
      <defs>
        <mask id="home-route"><motion.path d={d} fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.3, duration: 1.4, ease: [0.65, 0, 0.35, 1] }} /></mask>
        <radialGradient id="home-glow"><stop offset="0" stopColor="#2FD4EC" stopOpacity="0.7" /><stop offset="1" stopColor="#2FD4EC" stopOpacity="0" /></radialGradient>
      </defs>
      <path d={d} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeDasharray="0 7" mask="url(#home-route)" />
      {pts.map(([x, y], i) => {
        const start = i === 0, end = i === 4, date = fmtDay(Math.round((days * i) / 4));
        // labels sit where the climb leaves room: below-right of each stop, and left of the flag for the goal
        const [lx, ly, anchor] = end ? [x - 26, y - 14, "end"] : start ? [x - 4, y + 30, "start"] : [x + 10, y + 18, "start"];
        return (
          <motion.g key={i} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.3, duration: 0.35 }} style={{ transformOrigin: `${x}px ${y}px` }}>
            {end && <circle cx={x} cy={y} r="20" fill="url(#home-glow)" />}
            {start ? (
              <g>
                <motion.circle cx={x} cy={y} r="12" fill="none" stroke="#7FB0FF" strokeWidth="2" animate={{ r: [12, 20], opacity: [0.9, 0] }} transition={{ duration: 1.6, repeat: Infinity }} />
                <circle cx={x} cy={y} r="13" fill="#0054FB" stroke="#fff" strokeWidth="2" />
                <g transform={`translate(${x - 8} ${y - 8})`} style={{ color: "#fff" }}><Icon size={16} weight="duotone" color="#fff" /></g>
              </g>
            ) : end ? (
              <g color="#fff"><circle cx={x} cy={y} r="5" fill="#fff" /><Flag size={20} weight="fill" x={x - 3} y={y - 24} /></g>
            ) : (
              <circle cx={x} cy={y} r="5.5" fill="#fff" />
            )}
            <text x={lx} y={ly} textAnchor={anchor as "start"} fill="#fff" fontSize="12" fontWeight="600" fontFamily="Inter Variable, Inter, system-ui">{start ? `Today, ${date}` : end ? `Goal, ${date}` : date}</text>
            <text x={lx} y={ly + 14} textAnchor={anchor as "start"} fill="rgba(255,255,255,0.72)" fontSize="11" fontFamily="Inter Variable, Inter, system-ui">{start && started && vals[0] ? `${vals[0]} done` : vals[i]}</text>
          </motion.g>
        );
      })}
    </svg>
  );
}

export default function Home({ go, profile }: { go: (r: Route) => void; profile: Profile | null }) {
  const fresh = !!profile;
  const g = fresh
    ? { title: `${byId(profile.activity).name} ${goalText(profile.goal)}`, current: profile.current, target: profile.target, unit: profile.unit, due: profile.due, daysLeft: profile.daysLeft, history: [] as number[] }
    // days left come from the due date, so the route's goal date and the "days left" tile always agree
    : { ...kavyaGoal, daysLeft: Math.max(1, Math.ceil((new Date(kavyaGoal.due).getTime() - Date.now()) / 864e5)) };
  const pct = g.current / g.target;
  const perWeek = (g.target - g.current) / (g.daysLeft / 7);
  /* The hero numbers, in the goal's own terms: a running total for cumulative goals, the latest
     weigh-in for Body weight, the best result so far for Performance */
  const pg = fresh ? profile.goal : null;
  const hero = !pg || cumulative(pg.metric)
    ? { big: pg?.metric === "duration" ? fmtN(g.current) : fmt(g.current), of: ` / ${pg ? amount(pg, pg.target) : `${fmt(g.target)} ${g.unit}`}`,
        chips: [[`${Math.round(pct * 100)}%`, "complete"], [String(g.daysLeft), "days left"], pg ? [amount(pg, g.target - g.current), "to go"] : [fmt(g.target - g.current), `${g.unit} to go`]],
        week: pg ? (pg.metric === "duration" ? fmtHours(Math.round(perWeek * 4) / 4) : `${fmt(Math.ceil(perWeek))} ${g.unit}`) : `${fmt(Math.round(perWeek))} ${g.unit}` }
    : pg.metric === "weight"
      ? { big: fmtN(pg.current), of: ` ${pg.unit} now, target ${fmtN(pg.target)} ${pg.unit}`,
          chips: [[`${fmtN(Math.round(Math.abs(pg.current - pg.target) * 10) / 10)} ${pg.unit}`, "to go"], [String(g.daysLeft), "days left"]],
          week: `${fmtN(Math.round((Math.abs(pg.current - pg.target) / (g.daysLeft / 7)) * 10) / 10)} ${pg.unit}` }
      : { big: pg.best ? fmtTime(pg.best) : "--", of: ` ${pg.best ? "best, " : ""}target ${fmtTime(pg.target)} over ${fmtN(pg.perfDist ?? 0)} ${pg.perfUnit}`,
          chips: [[fmtTime(pg.target), "target time"], [String(g.daysLeft), "days left"]], week: "" };
  const motto = profile ? profile.motto : "Consistency beats intensity.";
  const activity = byId(fresh ? profile.activity : kavyaGoal.activity);
  const photo = goalPhoto(activity.id);
  // the route's stops: what's done is where today starts, and the quarters split what is left (as on the onboarding card)
  const routeVals = [0, 1, 2, 3, 4].map((i) => {
    if (!pg) return `${fmt(Math.round(g.current + ((g.target - g.current) * i) / 4))} ${g.unit}`;
    if (pg.metric === "performance") return i === 4 ? fmtTime(pg.target) : i === 0 && pg.best ? `best ${fmtTime(pg.best)}` : "";
    if (pg.metric === "weight") return `${fmtN(Math.round((pg.current + ((pg.target - pg.current) * i) / 4) * 10) / 10)} ${pg.unit}`;
    const done = Math.min(Math.max(pg.current, 0), pg.target);
    return amount(pg, i === 4 ? pg.target : pg.metric === "duration" ? Math.round((done + ((pg.target - done) * i) / 4) * 2) / 2 : Math.round(done + ((pg.target - done) * i) / 4));
  });
  const started = !pg || (cumulative(pg.metric) && pg.current > 0);
  // Pro is offered here, after they've seen their goal live, never as a gate between the goal card and the app
  const [proOffer, setProOffer] = useState(fresh);

  return (
    <div className="body">
      <StatusBar />
      <header className="pad top" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Wordmark width={98} color="var(--ink)" />
        <button className="icon-btn" aria-label={fresh ? "Notifications" : "Notifications, 2 unread"} style={{ position: "relative" }}>
          <Bell size={20} />
          {!fresh && <span style={{ position: "absolute", top: 10, right: 11, width: 8, height: 8, borderRadius: "50%", background: "var(--blue)", border: "2px solid #fff" }} />}
        </button>
      </header>

      <div className="pad" style={{ marginTop: 18 }}>
        <p style={{ fontSize: 15, color: "var(--gray)" }}>{fresh ? `Welcome, ${profile.name || athlete.first}` : `Morning, ${athlete.first}`}</p>
        <h1 className="title" style={{ fontSize: 24, marginTop: 2 }}>{fresh ? "Here's your goal" : "Keep the line climbing"}</h1>

        {/* Goal card: the sport's photo graded into deep blue, the goal on top, glass stat tiles at the foot */}
        <motion.section aria-label={`Primary goal, ${g.title}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          style={{ position: "relative", marginTop: 16, borderRadius: 28, overflow: "hidden", isolation: "isolate", color: "#fff", background: "#02123F",
            boxShadow: "0 24px 48px -28px rgba(0,40,140,0.7)" }}>
          <img src={photo.src} alt="" aria-hidden style={{ position: "absolute", inset: 0, zIndex: -2, width: "100%", height: "100%", objectFit: "cover", objectPosition: photo.pos, filter: "saturate(1.05) contrast(1.05)" }} />
          <span aria-hidden style={{ position: "absolute", inset: 0, zIndex: -1,
            background: "linear-gradient(180deg, rgba(2,18,63,0.35) 0%, rgba(0,40,140,0.55) 38%, rgba(2,18,63,0.92) 78%, #02123F 100%), radial-gradient(90% 50% at 90% 0%, rgba(47,212,236,0.3), transparent 70%)" }} />

          <div style={{ padding: "18px 18px 0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="chip-glass" style={{ height: 32, padding: "0 12px 0 8px" }}>
                <span style={{ width: 22, height: 22, borderRadius: "50%", background: "#fff", color: "var(--blue)", display: "grid", placeItems: "center" }}><activity.Icon size={14} weight="fill" /></span>
                <strong style={{ fontWeight: 600 }}>Primary goal</strong>
              </span>
              <span style={{ flex: 1 }} />
              <button className="icon-btn on-blue" aria-label="Edit goal" style={{ width: 38, height: 38 }}><PencilSimple size={17} /></button>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 650, letterSpacing: "-0.02em", marginTop: 54 }}>{g.title}</h2>
            <p className="num" style={{ fontSize: 56, fontWeight: 650, lineHeight: 1, marginTop: 10 }}>
              {hero.big}<span style={{ fontSize: 17, fontWeight: 500, color: "rgba(255,255,255,0.72)", letterSpacing: 0 }}>{hero.of}</span>
            </p>
            <div style={{ margin: "34px 4px 0" }}><GoalPath days={g.daysLeft} vals={routeVals} started={started} Icon={activity.Icon} /></div>
          </div>

          {/* stat tiles, frosted over the photo */}
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${hero.chips.length}, 1fr)`, gap: 8, padding: "14px 12px 12px" }}>
            {hero.chips.map(([v, l]) => (
              <div key={l} style={{ padding: "12px 12px 11px", borderRadius: 18, background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.18)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)" }}>
                <p className="num" style={{ fontSize: 19, fontWeight: 650, letterSpacing: "-0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{v}</p>
                <p style={{ fontSize: 12, color: "rgba(255,255,255,0.72)", marginTop: 2 }}>{l}</p>
              </div>
            ))}
          </div>
          <p style={{ fontSize: 13.5, lineHeight: 1.45, padding: "2px 18px 18px", color: "rgba(255,255,255,0.86)" }}>
            {fresh ? `Your first ${activity.name.toLowerCase()} starts the line.` : `On pace for ${g.due}.`} {hero.week ? `About ${hero.week} a week gets you there.` : "Log a timed effort at this distance to set your first mark."}
          </p>
        </motion.section>
      </div>

      <div className="pad" style={{ paddingBottom: 120, marginTop: 18, position: "relative" }}>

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
        <div className="sec"><h2 className="h2">Other goals</h2>{!fresh && <span className="cap">{otherGoals.length} active</span>}</div>
        <div style={{ display: "flex", gap: 10, overflowX: "auto", margin: "0 -20px", padding: "0 20px", scrollbarWidth: "none" }}>
          {!fresh && otherGoals.map((o) => {
            const A = byId(o.activity);
            return (
              <div key={o.title} className="card" style={{ flex: "none", width: 200, padding: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ width: 36, height: 36, borderRadius: 12, background: "var(--blue-50)", color: "var(--blue)", display: "grid", placeItems: "center" }}><SportIcon Icon={A.Icon} size={20} /></span>
                  <div style={{ position: "relative", display: "grid", placeItems: "center" }}>
                    <Ring p={o.current / o.target} size={40} stroke={4} track="var(--line)" id={`r-${o.activity}`} />
                    <span className="num" style={{ position: "absolute", fontSize: 10, fontWeight: 600, letterSpacing: 0 }}>{Math.round((o.current / o.target) * 100)}</span>
                  </div>
                </div>
                <p style={{ fontSize: 15, fontWeight: 600, marginTop: 14 }}>{o.title}</p>
                <p className="cap" style={{ marginTop: 2 }}>{o.current} of {o.target} {o.unit}, by {o.due}</p>
              </div>
            );
          })}
          <button className="card" style={{ flex: "none", width: fresh ? "100%" : 140, padding: 16, display: "grid", placeItems: "center", alignContent: "center", gap: 8, borderStyle: "dashed", color: "var(--blue)" }}>
            <Plus size={22} />
            <span style={{ fontSize: 14, fontWeight: 560 }}>{fresh ? "Add a second goal" : "New goal"}</span>
            {fresh && <span className="cap">Track another sport alongside {activity.name.toLowerCase()}</span>}
          </button>
        </div>

        {/* This week */}
        <div className="sec"><h2 className="h2">This week</h2><button className="link">Calendar</button></div>
        <div className="card" style={{ padding: "12px 8px", display: "grid", gridTemplateColumns: "repeat(7,1fr)" }}>
          {week.map((w) => {
            const done = !fresh && w.done;
            return (
              <button key={w.n} aria-label={`${w.d} ${w.n}${done ? ", activity logged" : w.planned ? ", session planned" : ""}`}
                style={{ display: "grid", justifyItems: "center", gap: 4, padding: "8px 0", borderRadius: 14, background: w.today ? "var(--blue)" : "transparent", color: w.today ? "#fff" : "var(--ink)" }}>
                <span style={{ fontSize: 11, color: w.today ? "rgba(255,255,255,0.75)" : "var(--gray)" }}>{w.d}</span>
                <span className="num" style={{ fontSize: 17, fontWeight: 600, letterSpacing: 0 }}>{w.n}</span>
                <span style={{ width: 5, height: 5, borderRadius: "50%", background: done ? (w.today ? "#fff" : "var(--green)") : "transparent", border: !done && w.planned && !fresh ? "1px solid var(--gray-2)" : "none" }} />
              </button>
            );
          })}
        </div>

        {/* Today's plan */}
        <div className="sec"><h2 className="h2">Today's plan</h2><button className="link"><Plus size={14} weight="bold" />Schedule</button></div>
        <div className="card" style={{ padding: 18, display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ width: 44, height: 44, borderRadius: 14, background: "var(--blue-50)", color: "var(--blue)", display: "grid", placeItems: "center", flex: "none" }}><SportIcon Icon={activity.Icon} size={23} /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 16, fontWeight: 600 }}>{fresh ? `Your first ${activity.name.toLowerCase()}` : "Tempo run, done"}</p>
            <p className="cap" style={{ marginTop: 2 }}>{fresh ? "Start whenever you're ready" : "Next: easy 6 km run, Thursday"}</p>
          </div>
          {fresh
            ? <button className="btn btn-blue" style={{ height: 42, padding: "0 18px", fontSize: 15 }} onClick={() => go("record")}>Start</button>
            : <button className="btn btn-soft" style={{ height: 42, padding: "0 18px", fontSize: 15 }} onClick={() => go("summary")}>View</button>}
        </div>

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
  );
}
