import { ArrowLeft, Plus, MapPin, Target, CalendarBlank } from "@phosphor-icons/react";
import { StatusBar, SportIcon, type Route } from "../components";
import { byId } from "../data";
import { upcomingPlans, usePlans } from "../plans";

/* Scheduled: every planned session from today on, grouped by day, soonest first */
const dayTitle = (d: Date, today: Date) => {
  const n = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 864e5);
  const date = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
  return n === 0 ? `Today, ${date}` : n === 1 ? `Tomorrow, ${date}` : date;
};

export default function PlansPage({ go }: { go: (r: Route) => void }) {
  usePlans();
  const today = new Date();
  const list = upcomingPlans(today);
  const days = list.reduce<{ key: string; date: Date; items: typeof list }[]>((acc, x) => {
    const key = x.date.toDateString(), last = acc[acc.length - 1];
    if (last && last.key === key) last.items.push(x); else acc.push({ key, date: x.date, items: [x] });
    return acc;
  }, []);
  return (
    <div className="body" style={{ background: "#fff" }}>
      <div style={{ position: "sticky", top: 0, zIndex: 5, background: "#fff" }}>
        <StatusBar />
        <header className="pad" style={{ paddingTop: 52, paddingBottom: 10, display: "grid", gridTemplateColumns: "44px 1fr 44px", alignItems: "center" }}>
          <button className="icon-btn" aria-label="Back" onClick={() => go("home")} style={{ border: 0, marginLeft: -10 }}><ArrowLeft size={22} /></button>
          <h1 style={{ textAlign: "center", fontSize: 17, fontWeight: 600 }}>Scheduled</h1>
          <button className="icon-btn" aria-label="Schedule a session" onClick={() => go("schedule")} style={{ border: 0, marginRight: -10, justifySelf: "end", color: "var(--blue)" }}><Plus size={22} weight="bold" /></button>
        </header>
      </div>
      <div className="pad" style={{ paddingTop: 4, paddingBottom: 40 }}>
        <p className="meta" style={{ fontSize: 14.5 }}>{list.length ? `${list.length} planned ${list.length === 1 ? "session" : "sessions"}` : "Nothing planned yet."}</p>
        {!list.length && (
          <div className="card" style={{ marginTop: 14, padding: 20, display: "grid", justifyItems: "center", gap: 10, textAlign: "center" }}>
            <CalendarBlank size={30} color="var(--blue)" />
            <p style={{ fontSize: 15, fontWeight: 600 }}>Plan your next session</p>
            <button type="button" className="btn btn-blue" style={{ height: 44, padding: "0 18px", fontSize: 15 }} onClick={() => go("schedule")}>Schedule</button>
          </div>
        )}
        {days.map((d) => (
          <section key={d.key} style={{ marginTop: 20 }}>
            <h2 style={{ fontSize: 14, fontWeight: 600, color: "var(--gray)", marginBottom: 8 }}>{dayTitle(d.date, today)}</h2>
            <div style={{ display: "grid", gap: 10 }}>
              {d.items.map(({ plan }) => {
                const A = byId(plan.activity);
                return (
                  <div key={plan.id} className="card" style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 16px" }}>
                    <span style={{ width: 44, height: 44, borderRadius: 14, background: "var(--blue-50)", display: "grid", placeItems: "center", flex: "none" }}><SportIcon Icon={A.Icon} size={23} /></span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: "block", fontSize: 15.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{plan.name}</span>
                      <span className="cap" style={{ display: "flex", flexWrap: "wrap", gap: "2px 12px", marginTop: 2 }}>
                        {plan.amount && <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Target size={13} aria-hidden />{plan.amount}</span>}
                        {plan.place && <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><MapPin size={13} aria-hidden />{plan.place}</span>}
                      </span>
                    </span>
                    {!plan.sample && <span style={{ flex: "none", height: 22, padding: "0 8px", borderRadius: 999, background: "var(--blue-50)", color: "var(--blue)", fontSize: 11.5, fontWeight: 650, display: "inline-flex", alignItems: "center" }}>Yours</span>}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
