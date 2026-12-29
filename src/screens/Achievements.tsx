import { useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { toPng } from "html-to-image";
import { CaretRight, Trophy, DownloadSimple, ShareNetwork, CalendarBlank, CheckCircle } from "@phosphor-icons/react";
import { SportIcon, Wordmark, type Route } from "../components";
import { Sheet } from "../sheet";
import { byId } from "../data";
import { Page } from "./entryParts";
import { useMe } from "../me";

/* Achievements: every goal the member finished, each with a summary card they can save or share. */

type Done = { id: string; activity: string; title: string; start: string; end: string; stats: [string, string][] };
const DONE: Done[] = [
  { id: "a1", activity: "skipping", title: "Skip 20,000 times", start: "2026-10-01", end: "2026-12-18", stats: [["20,412", "Skips"], ["19", "Sessions"], ["6.5 h", "Time"]] },
  { id: "a2", activity: "cycle", title: "Ride 600 km", start: "2026-07-01", end: "2026-11-12", stats: [["612 km", "Distance"], ["24", "Rides"], ["22 h", "Time"]] },
  { id: "a3", activity: "hike", title: "12 hill hikes", start: "2026-06-15", end: "2026-10-20", stats: [["12", "Hikes"], ["118 km", "Distance"], ["9,840 m", "Climbed"]] },
  { id: "a4", activity: "yoga", title: "40 yoga sessions", start: "2026-06-01", end: "2026-09-30", stats: [["40", "Sessions"], ["31 h", "Time"], ["4", "Months"]] },
  { id: "a5", activity: "run", title: "Half marathon under 2 hours", start: "2026-05-01", end: "2026-09-21", stats: [["1:56:32", "Finish"], ["21.1 km", "Distance"], ["5:31 /km", "Pace"]] },
  { id: "a6", activity: "run", title: "Run 500 km", start: "2026-03-02", end: "2026-08-14", stats: [["512 km", "Distance"], ["64", "Runs"], ["49 h", "Time"]] },
  { id: "a7", activity: "swim", title: "1500 m freestyle", start: "2026-04-01", end: "2026-07-05", stats: [["28:40", "Time"], ["1,500 m", "Distance"], ["1:55 /100m", "Pace"]] },
  { id: "a8", activity: "stairs", title: "Climb 110 floors", start: "2026-04-10", end: "2026-06-03", stats: [["112", "Floors"], ["14", "Sessions"], ["6,720", "Steps"]] },
];
const day = (s: string) => new Date(`${s}T00:00`);
const dmy = (s: string) => day(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const daysTaken = (g: Done) => Math.round((day(g.end).getTime() - day(g.start).getTime()) / 864e5);
export const achievementCount = DONE.length;

/* the goal card, drawn at 280 × 360 and saved at three times that */
function GoalCard({ g, name }: { g: Done; name: string }) {
  const A = byId(g.activity);
  return (
    <div style={{ position: "relative", width: 280, height: 360, overflow: "hidden", borderRadius: 22, color: "#fff", background: "linear-gradient(150deg, #1D5BFF 0%, #0A2FA0 55%, #061657 100%)", fontFamily: "inherit" }}>
      <span aria-hidden style={{ position: "absolute", right: -60, top: -60, width: 220, height: 220, borderRadius: "50%", background: "radial-gradient(circle, rgba(124,170,255,0.55) 0%, rgba(124,170,255,0) 70%)" }} />
      <span aria-hidden style={{ position: "absolute", left: -50, bottom: -80, width: 200, height: 200, borderRadius: "50%", background: "radial-gradient(circle, rgba(47,212,236,0.25) 0%, rgba(47,212,236,0) 70%)" }} />
      <div style={{ position: "absolute", left: 20, right: 20, top: 20, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Wordmark width={70} color="#fff" />
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 9px", borderRadius: 999, background: "rgba(255,255,255,0.16)", fontSize: 10.5, fontWeight: 700 }}><CheckCircle size={12} weight="fill" />Goal completed</span>
      </div>
      <div style={{ position: "absolute", left: 20, right: 20, top: 70 }}>
        <span style={{ width: 54, height: 54, borderRadius: 16, background: "rgba(255,255,255,0.14)", display: "grid", placeItems: "center", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.25)" }}><A.Icon size={30} color="#fff" /></span>
        <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.15, marginTop: 14 }}>{g.title}</div>
        <div style={{ fontSize: 12, opacity: 0.85, marginTop: 6 }}>{dmy(g.start)} – {dmy(g.end)} · {daysTaken(g)} days</div>
      </div>
      <div style={{ position: "absolute", left: 20, right: 20, bottom: 58, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", paddingTop: 14, borderTop: "1px solid rgba(255,255,255,0.22)" }}>
        {g.stats.map(([v, l]) => <div key={l}><div style={{ fontSize: 15, fontWeight: 800, whiteSpace: "nowrap" }}>{v}</div><div style={{ fontSize: 10, opacity: 0.8, marginTop: 2 }}>{l}</div></div>)}
      </div>
      <div style={{ position: "absolute", left: 20, right: 20, bottom: 20, fontSize: 11.5, fontWeight: 600, opacity: 0.9 }}>{name}</div>
    </div>
  );
}

function GoalSheet({ g, onClose }: { g: Done; onClose: () => void }) {
  const me = useMe();
  const ref = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState("");
  const tell = (t: string) => { setNote(t); setTimeout(() => setNote(""), 1800); };
  const png = () => toPng(ref.current!, { pixelRatio: 3, cacheBust: true });
  const save = async () => { const a = document.createElement("a"); a.href = await png(); a.download = `ennoo-goal-${g.id}.png`; a.click(); tell("Card saved"); };
  const share = async () => {
    try {
      const file = new File([await (await fetch(await png())).blob()], `ennoo-goal-${g.id}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: g.title }); return; }
      await save();
    } catch { /* closed the share sheet */ }
  };
  return (
    <Sheet id="goal-card" title={g.title} sub={`Completed ${dmy(g.end)}`} onClose={onClose}>
      <div style={{ display: "grid", justifyItems: "center", marginTop: 14 }}><div ref={ref}><GoalCard g={g} name={me.name} /></div></div>
      <p role="status" style={{ minHeight: 20, textAlign: "center", fontSize: 13, fontWeight: 600, color: "var(--blue)", marginTop: 8 }}>{note}</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, padding: "4px 0 14px" }}>
        <button type="button" className="btn btn-soft" onClick={save}><DownloadSimple size={18} />Save card</button>
        <button type="button" className="btn btn-blue" onClick={share}><ShareNetwork size={18} />Share</button>
      </div>
    </Sheet>
  );
}

export default function Achievements({ go }: { go: (r: Route) => void }) {
  const [open, setOpen] = useState<Done | null>(null);
  const years = [...new Set(DONE.map((g) => day(g.end).getFullYear()))];
  return (
    <>
    <Page title="Achievements" onBack={() => go("profile")}>
      <div style={{ background: "var(--bg)", minHeight: "100%" }}>
        <div className="pad" style={{ paddingTop: 16, paddingBottom: 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: 16, borderRadius: "var(--r-card)", background: "#fff", border: "1px solid var(--line)" }}>
            <span style={{ width: 48, height: 48, borderRadius: 14, background: "#FFF4DB", color: "#B54708", display: "grid", placeItems: "center", flex: "none" }}><Trophy size={26} weight="fill" /></span>
            <span><b className="num" style={{ display: "block", fontSize: 20, letterSpacing: 0 }}>{DONE.length} goals completed</b><span className="cap" style={{ fontSize: 13 }}>Open one to save or share its card.</span></span>
          </div>
          {years.map((y) => (
            <section key={y} aria-label={String(y)}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", margin: "22px 2px 10px" }}><h2 className="h2">{y}</h2><span className="cap">{DONE.filter((g) => day(g.end).getFullYear() === y).length}</span></div>
              <div style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: "var(--r-card)", padding: "0 14px" }}>
                {DONE.filter((g) => day(g.end).getFullYear() === y).map((g, i) => (
                  <button key={g.id} type="button" onClick={() => setOpen(g)} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "12px 0", borderTop: i ? "1px solid var(--line)" : "none", textAlign: "left" }}>
                    <span style={{ position: "relative", width: 44, height: 44, borderRadius: 13, background: "var(--blue-50)", display: "grid", placeItems: "center", flex: "none" }}>
                      <SportIcon Icon={byId(g.activity).Icon} size={22} />
                      <CheckCircle size={16} weight="fill" color="#12B76A" style={{ position: "absolute", right: -4, bottom: -4, background: "#fff", borderRadius: "50%" }} aria-hidden />
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <b style={{ display: "block", fontSize: 15.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{g.title}</b>
                      <span className="cap" style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12.5 }}><CalendarBlank size={12} aria-hidden />{dmy(g.end)} · {daysTaken(g)} days</span>
                    </span>
                    <CaretRight size={16} color="var(--gray-2)" aria-hidden />
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </Page>
    <AnimatePresence>{open && <GoalSheet key={open.id} g={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </>
  );
}
