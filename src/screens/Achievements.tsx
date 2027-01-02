import { useState } from "react";
import { motion } from "motion/react";
import { Flag, CalendarBlank, CheckCircle } from "@phosphor-icons/react";
import { SportIcon, type Route } from "../components";
import { byId } from "../data";
import { Page } from "./entryParts";
import { goalPhoto } from "./Onboarding";
import { openCelebrate, primaryJourney, reached, valueAt, type Journey } from "./Celebrate";

/* Achievements: goals finished and milestones reached; each opens the share page with its journey card. */

type Done = { id: string; activity: string; title: string; start: string; end: string; stats: [string, string][]; target?: number; unit: string; label: string };
const DONE: Done[] = [
  { id: "a1", activity: "skipping", title: "Skip 20,000 times", start: "2026-10-01", end: "2026-12-18", stats: [["20,412", "Skips"], ["19", "Sessions"], ["6.5 h", "Time"]] , target: 20000, unit: "skips", label: "My 20,000 skips goal" },
  { id: "a2", activity: "cycle", title: "Ride 600 km", start: "2026-07-01", end: "2026-11-12", stats: [["612 km", "Distance"], ["24", "Rides"], ["22 h", "Time"]] , target: 600, unit: "km", label: "My 600 km riding journey" },
  { id: "a3", activity: "hike", title: "12 hill hikes", start: "2026-06-15", end: "2026-10-20", stats: [["12", "Hikes"], ["118 km", "Distance"], ["9,840 m", "Climbed"]] , target: 12, unit: "hikes", label: "My 12 hill hikes goal" },
  { id: "a4", activity: "yoga", title: "40 yoga sessions", start: "2026-06-01", end: "2026-09-30", stats: [["40", "Sessions"], ["31 h", "Time"], ["4", "Months"]] , target: 40, unit: "sessions", label: "My 40 yoga sessions goal" },
  { id: "a5", activity: "run", title: "Half marathon under 2 hours", start: "2026-05-01", end: "2026-09-21", stats: [["1:56:32", "Finish"], ["21.1 km", "Distance"], ["5:31 /km", "Pace"]] , unit: "", label: "My half marathon goal" },
  { id: "a6", activity: "run", title: "Run 500 km", start: "2026-03-02", end: "2026-08-14", stats: [["512 km", "Distance"], ["64", "Runs"], ["49 h", "Time"]] , target: 500, unit: "km", label: "My 500 km running journey" },
  { id: "a7", activity: "swim", title: "1500 m freestyle", start: "2026-04-01", end: "2026-07-05", stats: [["28:40", "Time"], ["1,500 m", "Distance"], ["1:55 /100m", "Pace"]] , unit: "", label: "My 1500 m freestyle goal" },
  { id: "a8", activity: "stairs", title: "Climb 110 floors", start: "2026-04-10", end: "2026-06-03", stats: [["112", "Floors"], ["14", "Sessions"], ["6,720", "Steps"]] , target: 110, unit: "floors", label: "My 110 floors climb" },
];
const day = (s: string) => new Date(`${s}T00:00`);
const dmy = (s: string) => day(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const daysTaken = (g: Done) => Math.round((day(g.end).getTime() - day(g.start).getTime()) / 864e5);
export const achievementCount = DONE.length;

/* a finished goal as a journey: each quarter dated evenly between start and finish */
export function journeyOf(g: Done): Journey {
  const t0 = day(g.start).getTime(), t1 = day(g.end).getTime();
  const at = (f: number) => { const d = new Date(t0 + (t1 - t0) * f); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  return { id: g.id, activity: g.activity, title: g.title, label: g.label, unit: g.unit, target: g.target, current: g.target ?? 1, stats: g.stats,
    points: [0, 25, 50, 75, 100].map((p) => ({ at: p, date: at(p / 100) })) };
}
/* milestones: the goal in progress first, then the halfway mark of each finished one */
function milestones() {
  const j = primaryJourney();
  const mine = reached(j).filter((p) => p < 100).reverse().map((p) => ({ j, pct: p, date: j.points.find((x) => x.at === p)?.date ?? "" }));
  const done = DONE.filter((g) => g.target).flatMap((g) => { const jj = journeyOf(g); return [75, 50, 25].map((p) => ({ j: jj, pct: p, date: jj.points.find((x) => x.at === p)!.date })); });
  return [...mine, ...done].slice(0, 12);
}
export const milestoneCount = () => milestones().length;

export default function Achievements({ go }: { go: (r: Route) => void }) {
  const [tab, setTab] = useState<"done" | "miles">("done");
  const years = [...new Set(DONE.map((g) => day(g.end).getFullYear()))];
  const miles = milestones();
  const share = (j: Journey, pct: number) => { openCelebrate(j, pct, "achievements"); go("celebrate"); };
  const tabs: ["done" | "miles", string][] = [["done", `Completed (${DONE.length})`], ["miles", `Milestones (${miles.length})`]];
  return (
    <Page title="Achievements" onBack={() => go("profile")}>
      <div style={{ background: "var(--bg)", minHeight: "100%" }}>
        <div className="pad" style={{ paddingTop: 14, paddingBottom: 40 }}>
          <div role="tablist" aria-label="Achievements" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", padding: 3, borderRadius: 999, background: "#E9EDF4" }}>
            {tabs.map(([k, l]) => {
              const on = k === tab;
              return (
                <button key={k} type="button" role="tab" aria-selected={on} onClick={() => setTab(k)} style={{ position: "relative", height: 38, borderRadius: 999, fontSize: 13.5, fontWeight: on ? 650 : 550, color: on ? "#fff" : "var(--gray)" }}>
                  {on && <motion.span layoutId="ach-tab" aria-hidden transition={{ type: "spring", stiffness: 420, damping: 36 }} style={{ position: "absolute", inset: 0, borderRadius: 999, background: "var(--blue)", boxShadow: "0 2px 8px -2px rgba(0,84,251,0.45)" }} />}
                  <span style={{ position: "relative" }}>{l}</span>
                </button>
              );
            })}
          </div>

          {tab === "done" && years.map((y) => (
            <section key={y} aria-label={String(y)}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", margin: "20px 2px 10px" }}><h2 className="h2">{y}</h2><span className="cap">{DONE.filter((g) => day(g.end).getFullYear() === y).length}</span></div>
              <div style={{ display: "grid", gap: 10 }}>
                {DONE.filter((g) => day(g.end).getFullYear() === y).map((g) => {
                  const A = byId(g.activity), ph = goalPhoto(g.activity);
                  return (
                    <button key={g.id} type="button" className="card" onClick={() => share(journeyOf(g), 100)} aria-label={`${g.title}, completed ${dmy(g.end)}. Share the card`} style={{ display: "block", width: "100%", padding: 0, overflow: "hidden", textAlign: "left" }}>
                      <span style={{ position: "relative", display: "block", height: 96 }}>
                        <img src={ph.src} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: ph.pos, display: "block" }} />
                        <span aria-hidden style={{ position: "absolute", left: 10, top: 10, width: 36, height: 36, borderRadius: "50%", background: "#fff", display: "grid", placeItems: "center", boxShadow: "0 4px 12px -6px rgba(11,18,32,0.5)" }}><SportIcon Icon={A.Icon} size={20} /></span>
                        <span style={{ position: "absolute", right: 10, top: 10, display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 9px", borderRadius: 999, background: "rgba(255,255,255,0.95)", color: "#067647", fontSize: 11.5, fontWeight: 700 }}><CheckCircle size={13} weight="fill" aria-hidden />Done</span>
                      </span>
                      <span style={{ display: "block", padding: "12px 14px 14px" }}>
                        <span style={{ display: "block", fontSize: 16, fontWeight: 700, letterSpacing: "-0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{g.title}</span>
                        <span className="cap" style={{ display: "block", marginTop: 1 }}>{A.name}</span>
                        <span style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
                          <span><span className="cap" style={{ display: "flex", alignItems: "center", gap: 4 }}><Flag size={12} weight="fill" aria-hidden />Result</span><span className="num" style={{ display: "block", fontSize: 14, fontWeight: 600, letterSpacing: 0, whiteSpace: "nowrap" }}>{g.stats[0][0]}</span></span>
                          <span><span className="cap" style={{ display: "flex", alignItems: "center", gap: 4 }}><CalendarBlank size={12} weight="fill" aria-hidden />Completed</span><span className="num" style={{ display: "block", fontSize: 14, fontWeight: 600, letterSpacing: 0, whiteSpace: "nowrap" }}>{dmy(g.end)}</span></span>
                        </span>
                        <span style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12 }}>
                          <span aria-hidden style={{ flex: 1, height: 6, borderRadius: 3, background: "#12B76A" }} />
                          <span className="num" style={{ fontSize: 12.5, fontWeight: 650, letterSpacing: 0, color: "#067647" }}>{daysTaken(g)} days</span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}

          {tab === "miles" && (
            <div style={{ marginTop: 16, background: "#fff", border: "1px solid var(--line)", borderRadius: "var(--r-card)", padding: "0 14px" }}>
              {miles.map((m, i) => (
                <button key={`${m.j.id}-${m.pct}`} type="button" onClick={() => share(m.j, m.pct)} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "12px 0", borderTop: i ? "1px solid var(--line)" : "none", textAlign: "left" }}>
                  <span style={{ width: 44, height: 44, borderRadius: 13, background: "var(--blue-50)", display: "grid", placeItems: "center", flex: "none" }}><SportIcon Icon={byId(m.j.activity).Icon} size={22} /></span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <b className="num" style={{ display: "block", fontSize: 15.5, letterSpacing: 0 }}>{valueAt(m.j, m.pct)}</b>
                    <span className="cap" style={{ display: "block", fontSize: 12.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.j.title} · reached {dmy(m.date)}</span>
                  </span>
                  <span className="num" style={{ flex: "none", padding: "3px 9px", borderRadius: 999, background: "var(--blue-50)", color: "var(--blue)", fontSize: 12, fontWeight: 700 }}>{m.pct}%</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Page>
  );
}
