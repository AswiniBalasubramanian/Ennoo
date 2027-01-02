import { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, CheckCircle, Check, Gift, Stack, Target, ChartBar, PencilSimple, MagnifyingGlass, Images, ChartLineUp, CalendarCheck, CalendarBlank, Trophy, Sneaker, MapPin, Sparkle, Database, DownloadSimple, ShieldCheck, CreditCard, ArrowsClockwise, Info, ArrowRight, CaretDown, UserCircle } from "@phosphor-icons/react";
import { StatusBar, Wordmark, type Route } from "../components";
import { activities, byId } from "../data";

/*
  Ennoo Pro: one screen that answers three questions in order.
  What is it (the hero), what does it cost (the plans), and what do I get (everything included).
  The button stays at the bottom the whole way down.
*/

// where Back goes: Home opens Pro from its upsell, Profile from the membership card
let back: Route = "home";
export const openPro = (from: Route) => { back = from; };

const TRIAL = 7;
const PLANS = [
  { id: "annual", name: "Annual", price: 799, per: "year", months: 12, save: 55 },
  { id: "quarter", name: "3 months", price: 299, per: "3 months", months: 3, save: 33 },
  { id: "monthly", name: "Monthly", price: 149, per: "month", months: 1, save: 0 },
] as const;
type PlanId = (typeof PLANS)[number]["id"];
const rupees = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2, minimumFractionDigits: n % 1 ? 2 : 0 })}`;

const FEATURES: [typeof Stack, string, string][] = [
  [Stack, `${activities.length}+ activities`, "Running, cycling, swimming, strength, yoga and more, in one place."],
  [Target, "Goals for each activity", "Set goals with the metrics that fit each sport."],
  [ChartBar, "Goal tracking", "Follow progress, milestones and the days left."],
  [PencilSimple, "Detailed recording", "Distance, duration, sessions, sets, reps and your own notes."],
  [MagnifyingGlass, "Search and filters", "Find any past record by activity, place, people, gear or tags."],
  [Images, "Memories", "Keep the photos, videos and feelings from every session."],
  [ChartLineUp, "Progress and analytics", "See how you are growing over weeks and months."],
  [CalendarCheck, "Consistency tracker", "Your active days and streaks at a glance."],
  [CalendarBlank, "Calendar and plans", "Look back at past days and plan the ones ahead."],
  [Trophy, "Achievements", "Celebrate goals you finished with a card to share."],
  [Sneaker, "Gear tracking", "Shoe and bike mileage, with a reminder to replace."],
  [MapPin, "GPS recording", "Record your route, distance and time as you go."],
  [Sparkle, "AI companion", "Talk through your training and your progress."],
  [Database, "Your full history", "Every record you ever logged, kept in one place."],
  [DownloadSimple, "Data export", "Download your activity data whenever you like."],
];
const FIRST = 6;
const BENEFITS = ["Every feature in every plan", "No ads", "Secure storage for your data", "Your data stays yours", "Export your data any time"];

export default function Pro({ go }: { go: (r: Route) => void }) {
  const [plan, setPlan] = useState<PlanId>("annual");
  const [all, setAll] = useState(false);
  const p = PLANS.find((x) => x.id === plan)!;
  const hero = ["run", "cycle", "weights", "swim", "yoga"];
  const sec = { fontSize: 20, fontWeight: 750, letterSpacing: "-0.02em" } as const;

  return (
    <div className="body" style={{ background: "#fff", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ flex: 1, overflowY: "auto", scrollbarWidth: "none" }}>
        {/* hero: the promise, on a photo, with the sports underneath */}
        <div style={{ position: "relative", height: 330, color: "#fff", overflow: "hidden" }}>
          {/* runners caught mid-stride with motion blur; a slow drift keeps them moving (still when motion is reduced) */}
          <motion.img src="/img/welcome-runners.webp" alt="" animate={{ x: [0, -16, 0] }} transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
            style={{ position: "absolute", top: 0, bottom: 0, left: -12, width: "calc(100% + 32px)", height: "100%", objectFit: "cover", objectPosition: "50% 62%" }} />
          <span aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,34,140,0.78) 0%, rgba(0,44,180,0.35) 38%, rgba(6,18,60,0) 62%, rgba(4,12,40,0.6) 100%)" }} />
          <div style={{ position: "relative" }}>
            <StatusBar onBlue />
            <header className="pad" style={{ display: "grid", gridTemplateColumns: "44px 1fr 44px", alignItems: "center", paddingTop: 52 }}>
              <button type="button" className="icon-btn on-blue" aria-label="Back" onClick={() => go(back)}><ArrowLeft size={20} /></button>
              <span style={{ justifySelf: "center" }}><Wordmark width={96} color="#fff" /></span>
            </header>
            <div className="pad" style={{ marginTop: 22 }}>
              <h1 style={{ fontSize: 30, fontWeight: 800, fontStyle: "italic", letterSpacing: "-0.03em", lineHeight: 1.08 }}>Your journey.<br />Your progress.</h1>
              <p style={{ fontSize: 14.5, lineHeight: 1.5, marginTop: 10, maxWidth: 250, opacity: 0.92 }}>Record what you do, see how far you've come, and keep every moment that matters.</p>
            </div>
          </div>
          <div className="pad" style={{ position: "absolute", left: 0, right: 0, bottom: 40, display: "flex", alignItems: "center", gap: 14 }} aria-label={`${activities.length} activities, including running, cycling, strength, swimming and yoga`}>
            {hero.map((a) => { const A = byId(a); return <A.Icon key={a} size={24} color="#fff" />; })}
            <span style={{ fontSize: 13, fontWeight: 650, opacity: 0.9 }}>+{activities.length - hero.length} more</span>
          </div>
        </div>

        {/* the plans, on a sheet that rises over the photo */}
        <div style={{ position: "relative", marginTop: -24, borderRadius: "24px 24px 0 0", background: "#fff", padding: "24px 20px 24px" }}>
          <h2 style={sec}>Choose your plan</h2>
          <p className="meta" style={{ marginTop: 2 }}>Every feature is in every plan.</p>
          <div role="radiogroup" aria-label="Plan" style={{ display: "grid", gap: 10, marginTop: 16 }}>
            {PLANS.map((x) => {
              const on = x.id === plan;
              return (
                <button key={x.id} type="button" role="radio" aria-checked={on} onClick={() => setPlan(x.id)}
                  style={{ position: "relative", padding: "14px 16px", borderRadius: "var(--r-card)", textAlign: "left", background: on ? "var(--blue-50)" : "#fff", boxShadow: on ? "inset 0 0 0 2px var(--blue)" : "inset 0 0 0 1px var(--line)", transition: "background .2s, box-shadow .2s" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <b style={{ fontSize: 16 }}>{x.name}</b>
                    {x.save > 0 && <span style={{ padding: "2px 8px", borderRadius: 999, background: "var(--blue)", color: "#fff", fontSize: 11.5, fontWeight: 700 }}>Save {x.save}%</span>}
                    <span aria-hidden style={{ marginLeft: "auto", width: 22, height: 22, borderRadius: "50%", display: "grid", placeItems: "center", background: on ? "var(--blue)" : "#fff", boxShadow: on ? "none" : "inset 0 0 0 1.5px #C3C9D4", color: "#fff" }}>{on && <Check size={13} weight="bold" />}</span>
                  </span>
                  <span style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 6 }}>
                    <b className="num" style={{ fontSize: 26, letterSpacing: "-0.02em" }}>{rupees(x.price)}</b>
                    <span className="meta">/ {x.per}</span>
                  </span>
                  {x.months > 1 && <span className="cap num" style={{ display: "block", marginTop: 2, fontSize: 13, letterSpacing: 0 }}>Just {rupees(Math.round((x.price / x.months) * 100) / 100)} a month</span>}
                </button>
              );
            })}
          </div>
          <p style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 12, padding: "12px", borderRadius: "var(--r-tile)", background: "var(--blue-50)", color: "var(--blue)", fontSize: 14.5, fontWeight: 650 }}>
            <Gift size={20} weight="fill" aria-hidden />{TRIAL}-day free trial with every plan
          </p>

          {/* what you get: six first, the rest one tap away */}
          <h2 style={{ ...sec, marginTop: 32 }}>Everything included</h2>
          <ul style={{ listStyle: "none", padding: 0, margin: "12px 0 0" }}>
            {(all ? FEATURES : FEATURES.slice(0, FIRST)).map(([I, t, d], i) => (
              <motion.li key={t} initial={i >= FIRST ? { opacity: 0, y: 6 } : false} animate={{ opacity: 1, y: 0 }} style={{ display: "flex", gap: 14, padding: "12px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
                <span style={{ width: 42, height: 42, borderRadius: 12, background: "var(--blue-50)", color: "var(--blue)", display: "grid", placeItems: "center", flex: "none" }}><I size={21} /></span>
                <span style={{ minWidth: 0 }}><b style={{ display: "block", fontSize: 15 }}>{t}</b><span className="cap" style={{ display: "block", fontSize: 13, lineHeight: 1.4, marginTop: 1 }}>{d}</span></span>
              </motion.li>
            ))}
          </ul>
          <button type="button" className="link" aria-expanded={all} onClick={() => setAll((v) => !v)} style={{ marginTop: 6 }}>{all ? "Show less" : `See all ${FEATURES.length} features`}<CaretDown size={13} weight="bold" style={{ transform: all ? "rotate(180deg)" : "none" }} /></button>

          {/* membership benefits */}
          <div style={{ marginTop: 20, padding: 16, borderRadius: "var(--r-card)", background: "linear-gradient(135deg, #EEF3FF, #F7F9FF)" }}>
            <b style={{ display: "block", fontSize: 15.5, color: "var(--blue-deep)" }}>With every membership</b>
            <ul style={{ listStyle: "none", padding: 0, margin: "10px 0 0", display: "grid", gap: 8 }}>
              {BENEFITS.map((b) => <li key={b} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14.5 }}><CheckCircle size={20} color="var(--blue)" aria-hidden style={{ flex: "none" }} />{b}</li>)}
            </ul>
          </div>

          {/* share the journey */}
          <div style={{ marginTop: 12, padding: 16, borderRadius: "var(--r-card)", border: "1px solid var(--line)" }}>
            <b style={{ display: "block", fontSize: 17, letterSpacing: "-0.01em" }}>Share the journey</b>
            <p className="meta" style={{ marginTop: 2, fontSize: 13.5 }}>Good journeys are worth sharing.</p>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 14 }} aria-hidden>
              {[1, 2, 3].map((n) => <span key={n} style={{ display: "grid", justifyItems: "center", gap: 4 }}><UserCircle size={36} color="var(--blue)" weight="light" /><span className="cap" style={{ fontSize: 11.5 }}>Friend {n}</span></span>)}
              <ArrowRight size={18} color="var(--gray)" />
              <span style={{ display: "grid", justifyItems: "center", gap: 4 }}><Gift size={32} color="var(--blue)" weight="duotone" /><span style={{ padding: "2px 9px", borderRadius: 999, background: "var(--blue)", color: "#fff", fontSize: 11.5, fontWeight: 700 }}>30 days free</span></span>
            </div>
            <p style={{ fontSize: 14, lineHeight: 1.45, marginTop: 14 }}>Invite 3 friends who become paying members and get 30 extra days of Ennoo.</p>
            <p className="cap" style={{ marginTop: 4, fontSize: 12.5 }}>No deadline. Works with every plan.</p>
          </div>

          {/* reassurance, then the exact terms */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", marginTop: 20, padding: "14px 0", borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)" }}>
            {([[ShieldCheck, "Cancel any time"], [CreditCard, "No charge today"], [ArrowsClockwise, "Restore purchase"]] as const).map(([I, l], i) => (
              <span key={l} style={{ display: "grid", justifyItems: "center", gap: 6, textAlign: "center", borderLeft: i ? "1px solid var(--line)" : "none", fontSize: 13, fontWeight: 600 }}><I size={24} color="var(--blue)" aria-hidden />{l}</span>
            ))}
          </div>
          <p className="cap" style={{ display: "flex", gap: 8, marginTop: 14, padding: 12, borderRadius: "var(--r-tile)", background: "#F4F6FA", fontSize: 12.5, lineHeight: 1.45 }}>
            <Info size={16} aria-hidden style={{ flex: "none", marginTop: 1 }} />{rupees(p.price)} is billed every {p.per} after your {TRIAL}-day free trial. Cancel before the trial ends and you won't be charged.
          </p>
        </div>
      </div>

      {/* the action stays in reach */}
      <div style={{ flex: "none", padding: "12px 20px 22px", background: "#fff", borderTop: "1px solid var(--line)" }}>
        <button type="button" className="btn btn-blue" style={{ width: "100%" }} onClick={() => go(back)}>Start {TRIAL}-day free trial<ArrowRight size={18} weight="bold" /></button>
        <div className="cap" style={{ display: "flex", justifyContent: "center", gap: 14, marginTop: 10, fontSize: 12.5 }}>
          <button type="button" style={{ color: "var(--gray)" }}>Restore purchase</button><span aria-hidden>|</span>
          <button type="button" style={{ color: "var(--gray)" }}>Terms</button><span aria-hidden>|</span>
          <button type="button" style={{ color: "var(--gray)" }}>Privacy</button>
        </div>
      </div>
    </div>
  );
}
