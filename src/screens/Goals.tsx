import { ArrowLeft, Plus, CaretRight, Flag, CalendarBlank, Star } from "@phosphor-icons/react";
import { StatusBar, SportIcon, type Route } from "../components";
import { byId, locations, type OtherGoal } from "../data";
import { fmtN } from "../metrics";
import { useGoals, editGoalId } from "../goals";
import { searchFor } from "../searchIntent";

/* Goals besides the primary one, and the places the member returns to: a card for Home,
   and the full lists behind each section's View all. */

// "31 Dec 2026" reads "31 Dec" this year; later years keep the year
const shortDue = (d: string) => (d.endsWith(String(new Date().getFullYear())) ? d.replace(/ \d{4}$/, "") : d);
const pctOf = (g: OtherGoal) => Math.min(1, Math.max(0, g.current / g.target));

function Bar({ p }: { p: number }) {
  return (
    <span aria-hidden style={{ display: "block", height: 6, borderRadius: 3, background: "var(--line)", overflow: "hidden" }}>
      <span style={{ display: "block", width: `${Math.max(p * 100, 3)}%`, height: "100%", borderRadius: 3, background: "var(--blue)" }} />
    </span>
  );
}

/* Home card: the sport's photo with its badge, then title, sport, target and date, and the progress bar */
export function GoalCard({ g, onOpen }: { g: OtherGoal; onOpen?: () => void }) {
  const A = byId(g.activity), p = pctOf(g);
  return (
    <button type="button" className="card" onClick={onOpen} aria-label={`${g.title}, ${A.name}. Target ${fmtN(g.target)} ${g.unit} by ${g.due}. ${Math.round(p * 100)}% done. Edit`}
      style={{ flex: "none", width: 236, padding: 0, overflow: "hidden", textAlign: "left", scrollSnapAlign: "start", borderColor: "#D5DBE5" }}>
      <span style={{ position: "relative", display: "block", height: 120 }}>
        <img src={g.img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        <span aria-hidden style={{ position: "absolute", left: 10, top: 10, width: 38, height: 38, borderRadius: "50%", background: "#fff", display: "grid", placeItems: "center", boxShadow: "0 4px 12px -6px rgba(11,18,32,0.5)" }}>
          <SportIcon Icon={A.Icon} size={21} />
        </span>
      </span>
      <span style={{ display: "block", padding: "12px 14px 14px" }}>
        <span style={{ display: "block", fontSize: 16, fontWeight: 700, letterSpacing: "-0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{g.title}</span>
        <span className="cap" style={{ display: "block", marginTop: 1 }}>{A.name}</span>
        <span style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
          <span><span className="cap" style={{ display: "flex", alignItems: "center", gap: 4 }}><Flag size={12} weight="fill" aria-hidden />Target</span><span className="num" style={{ display: "block", fontSize: 14, fontWeight: 600, letterSpacing: 0, whiteSpace: "nowrap" }}>{fmtN(g.target)} {g.unit}</span></span>
          <span><span className="cap" style={{ display: "flex", alignItems: "center", gap: 4 }}><CalendarBlank size={12} weight="fill" aria-hidden />By</span><span className="num" style={{ display: "block", fontSize: 14, fontWeight: 600, letterSpacing: 0, whiteSpace: "nowrap" }}>{shortDue(g.due)}</span></span>
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12 }}>
          <span style={{ flex: 1 }}><Bar p={p} /></span>
          <span className="num" style={{ fontSize: 12.5, fontWeight: 650, letterSpacing: 0, color: "var(--blue)" }}>{Math.round(p * 100)}%</span>
        </span>
      </span>
    </button>
  );
}

const header = (title: string, go: (r: Route) => void, action?: React.ReactNode) => (
  <div style={{ position: "sticky", top: 0, zIndex: 5, background: "#fff" }}>
    <StatusBar />
    <header className="pad" style={{ paddingTop: 52, paddingBottom: 10, display: "grid", gridTemplateColumns: "44px 1fr 44px", alignItems: "center" }}>
      <button className="icon-btn" aria-label="Back" onClick={() => go("home")} style={{ border: 0, marginLeft: -10 }}><ArrowLeft size={22} /></button>
      <h1 style={{ textAlign: "center", fontSize: 17, fontWeight: 600 }}>{title}</h1>
      {action}
    </header>
  </div>
);

/* Every goal: the primary one first, then the rest, each a row with photo, sport, target, date and progress */
export function GoalsPage({ go, primary }: { go: (r: Route) => void; primary: OtherGoal }) {
  const goals = useGoals();
  const rows = [{ ...primary, primary: true }, ...goals.map((g) => ({ ...g, primary: false }))];
  return (
    <div className="body" style={{ background: "#fff" }}>
      {header("Your goals", go, <button className="icon-btn" aria-label="Add goal" onClick={() => go("newgoal")} style={{ border: 0, marginRight: -10, justifySelf: "end", color: "var(--blue)" }}><Plus size={22} weight="bold" /></button>)}
      <div className="pad" style={{ paddingTop: 4, paddingBottom: 40 }}>
        <p className="meta" style={{ fontSize: 14.5 }}>{rows.length} active goals</p>
        <div style={{ display: "grid", gap: 12, marginTop: 14 }}>
          {rows.map((g) => {
            const A = byId(g.activity), p = pctOf(g);
            return (
              <button key={g.id} type="button" className="card" onClick={g.primary ? () => go("editgoal") : () => { editGoalId(g.id); go("goaledit"); }}
                aria-label={`${g.title}${g.primary ? ", primary goal" : ""}. ${A.name}. Target ${fmtN(g.target)} ${g.unit} by ${g.due}. ${Math.round(p * 100)}% done`}
                style={{ display: "flex", gap: 14, padding: 10, textAlign: "left", alignItems: "stretch" }}>
                <span style={{ position: "relative", width: 86, flex: "none", borderRadius: 12, overflow: "hidden" }}>
                  <img src={g.img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", position: "absolute", inset: 0 }} />
                  <span aria-hidden style={{ position: "absolute", left: 6, top: 6, width: 28, height: 28, borderRadius: "50%", background: "#fff", display: "grid", placeItems: "center" }}><SportIcon Icon={A.Icon} size={16} /></span>
                </span>
                <span style={{ flex: 1, minWidth: 0, padding: "4px 4px 4px 0" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 15.5, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{g.title}</span>
                    {g.primary && <span style={{ flex: "none", display: "inline-flex", alignItems: "center", gap: 3, height: 20, padding: "0 7px", borderRadius: 999, background: "var(--blue-50)", color: "var(--blue)", fontSize: 11, fontWeight: 650 }}><Star size={10} weight="fill" aria-hidden />Primary</span>}
                  </span>
                  <span className="cap" style={{ display: "block" }}>{A.name}</span>
                  <span className="num" style={{ display: "block", fontSize: 13, marginTop: 8, letterSpacing: 0, color: "var(--ink)" }}>
                    <b style={{ fontWeight: 600 }}>{fmtN(g.current)} / {fmtN(g.target)} {g.unit}</b><span className="cap" style={{ whiteSpace: "nowrap" }}> · by {shortDue(g.due)}</span>
                  </span>
                  <span style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
                    <span style={{ flex: 1 }}><Bar p={p} /></span>
                    <span className="num" style={{ fontSize: 12, fontWeight: 650, letterSpacing: 0, color: "var(--blue)" }}>{Math.round(p * 100)}%</span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <button type="button" className="btn btn-soft" style={{ width: "100%", marginTop: 16, gap: 8 }} onClick={() => go("newgoal")}><Plus size={18} weight="bold" />Add goal</button>
      </div>
    </div>
  );
}

/* Every place, busiest first. Tapping one searches the member's activities there. */
export function LocationsPage({ go }: { go: (r: Route) => void }) {
  return (
    <div className="body" style={{ background: "#fff" }}>
      {header("Your locations", go)}
      <div className="pad" style={{ paddingTop: 4, paddingBottom: 40 }}>
        <p className="meta" style={{ fontSize: 14.5 }}>Tap a place to see everything you've done there.</p>
        <div className="card" style={{ padding: "4px 14px", marginTop: 14 }}>
          {locations.map((l, i) => (
            <button key={l.name} type="button" onClick={() => { searchFor(l.name); go("search"); }} aria-label={`${l.name}, ${l.count} ${l.kind}. Search activities here`}
              style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", textAlign: "left", padding: "12px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
              <img src={l.img} alt="" style={{ width: 52, height: 52, borderRadius: 12, objectFit: "cover", flex: "none" }} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l.name}</span>
                <span className="cap">{l.area} · {l.count} {l.kind}, last {l.last}</span>
              </span>
              <CaretRight size={16} color="var(--gray-2)" aria-hidden />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
