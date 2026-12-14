import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, CaretDown, CalendarBlank, MapPin, Check, Timer, Ruler, Plus, X } from "@phosphor-icons/react";
import { StatusBar, SportIcon, type Route } from "../components";
import { Sheet } from "../sheet";
import { byId, savedPlaces, type Place } from "../data";
import { METRICS, fmtN, fmtHours, type Metric } from "../metrics";
import { SheetField, DistanceSheet, DurationSheet, NumberSheet, DateSheet, PlacePicker, AddPlaceSheet, distIcon } from "./Onboarding";
import { ActivitySheet } from "./AddActivity";
import { addPlan, dayKey } from "../plans";

/*
  Schedule: plan a session for a day ahead, laid out like Add activity. Date, activity, a name,
  where, and what to aim for. Saved plans show in Today's plan and as dashed days on the calendar.
*/

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dayName = (d: Date, today: Date) => {
  const diff = Math.round((startOfDay(d).getTime() - today.getTime()) / 864e5);
  const full = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  return diff === 0 ? `Today, ${full}` : diff === 1 ? `Tomorrow, ${full}` : full;
};
// one entry is one session, so a plan aims for an amount, not a count of sessions or a race time
const planMetrics = (ms: Metric[]): Metric[] => ms.filter((m) => m !== "sessions" && m !== "performance" && m !== "weight");
const defaultAmount = (m: Metric): number => ({ distance: 5, duration: 1, reps: 10, laps: 10, steps: 10000, count: 1000, sessions: 1, performance: 0, weight: 0 } as Record<Metric, number>)[m];

const Label = ({ children, id }: { children: React.ReactNode; id?: string }) => (
  <h2 id={id} style={{ fontSize: 15, fontWeight: 600, margin: "22px 0 10px" }}>{children}</h2>
);

export default function Schedule({ go }: { go: (r: Route) => void }) {
  const today = startOfDay(new Date());
  const [date, setDate] = useState(today);
  const [activity, setActivity] = useState("run");
  const [name, setName] = useState("");
  const [place, setPlace] = useState<Place | null>(null);
  const [places, setPlaces] = useState<Place[]>(savedPlaces);
  const act = byId(activity);
  const options = planMetrics(act.metrics);
  const [metric, setMetric] = useState<Metric | null>(options[0] ?? null);
  const [amount, setAmount] = useState<{ v: number; u: string }>({ v: 5, u: "km" });
  const [sheet, setSheet] = useState<null | "date" | "act" | "loc" | "newplace" | "amount">(null);
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState<{ name: string; when: string } | null>(null);
  // start a fresh plan on the same page
  const scheduleNew = () => { setDone(null); setName(""); setPlace(null); setDate(today); setTried(false); };

  const autoName = `${act.name}${metric && amount.v > 0 ? ` · ${metric === "duration" ? fmtHours(amount.v) : `${fmtN(amount.v)} ${amount.u}`}` : ""}`;
  const pickMetric = (m: Metric) => {
    setMetric(m);
    setAmount({ v: defaultAmount(m), u: m === "distance" ? "km" : m === "duration" ? "h" : m === "steps" ? "steps" : m === "count" ? "skips" : m });
  };
  const pickActivity = (id: string) => {
    setActivity(id); setSheet(null);
    const opts = planMetrics(byId(id).metrics);
    if (!metric || !opts.includes(metric)) { if (opts[0]) pickMetric(opts[0]); else setMetric(null); }
  };
  const past = date < today;
  const amountText = metric ? (metric === "duration" ? fmtHours(amount.v) : `${fmtN(amount.v)} ${amount.u}`) : undefined;
  const save = () => {
    if (past) { setTried(true); return; }
    addPlan({ date: dayKey(date), activity, name: name.trim() || autoName, place: place?.name, metric: metric ? METRICS[metric].label : undefined, amount: amountText });
    // a short success moment, then back to Home
    setDone({ name: name.trim() || autoName, when: dayName(date, today) });
    // the person stays here: schedule another, see them all, or close
  };

  return (
    <>
    <div className="body" style={{ background: "#fff" }}>
      <div style={{ position: "sticky", top: 0, zIndex: 5, background: "#fff" }}>
        <StatusBar />
        <header className="pad" style={{ paddingTop: 52, paddingBottom: 10, display: "grid", gridTemplateColumns: "44px 1fr 44px", alignItems: "center" }}>
          <button className="icon-btn" aria-label="Back" onClick={() => go("home")} style={{ border: 0, marginLeft: -10 }}><ArrowLeft size={22} /></button>
          <h1 style={{ textAlign: "center", fontSize: 17, fontWeight: 600 }}>Schedule</h1>
        </header>
      </div>

      <div className="pad" style={{ paddingTop: 4, paddingBottom: 8 }}>
        <p className="meta" style={{ fontSize: 14.5, lineHeight: 1.5 }}>Plan a session. It shows in Today's plan on the day, and as a dashed day on your calendar.</p>

        <Label>Date</Label>
        <button type="button" className="nf" onClick={() => setSheet("date")} aria-label={`Date, ${dayName(date, today)}. Change`} data-invalid={tried && past}
          style={{ width: "100%", height: 56, padding: "0 12px", gap: 10, cursor: "pointer" }}>
          <SportIcon Icon={CalendarBlank} size={22} neutral />
          <span className="num" style={{ flex: 1, textAlign: "left", fontSize: 15, fontWeight: 600, whiteSpace: "nowrap" }}>{dayName(date, today)}</span>
          <CaretDown size={16} color="var(--gray)" aria-hidden />
        </button>
        {tried && past && <p className="err" role="alert" style={{ marginTop: 6 }}>Pick today or a day ahead</p>}

        <Label>Activity</Label>
        <button type="button" className="nf" onClick={() => setSheet("act")} aria-label={`Activity, ${act.name}. Change`} style={{ width: "100%", height: 56, padding: "0 14px", gap: 12, cursor: "pointer" }}>
          <SportIcon Icon={act.Icon} size={24} />
          <span style={{ flex: 1, textAlign: "left", fontSize: 16, fontWeight: 600 }}>{act.name}</span>
          <CaretDown size={18} color="var(--gray)" aria-hidden />
        </button>

        <Label>Name</Label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={autoName} aria-label={`Name. Leave it blank to use ${autoName}`} />

        <Label>Location</Label>
        <button type="button" className="nf" onClick={() => setSheet("loc")} aria-label={place ? `Location, ${place.name}. Change` : "Add a location"} style={{ width: "100%", height: 52, padding: "0 12px", gap: 10, cursor: "pointer" }}>
          <SportIcon Icon={MapPin} size={22} neutral />
          <span style={{ flex: 1, minWidth: 0, textAlign: "left", fontSize: 15, fontWeight: place ? 600 : 400, color: place ? "var(--ink)" : "var(--gray)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {place ? <>{place.name}{place.area && <span style={{ fontWeight: 400, color: "var(--gray)" }}> · {place.area}</span>}</> : "Add a location"}
          </span>
          <CaretDown size={16} color="var(--gray)" aria-hidden />
        </button>

        {options.length > 0 && (<>
          <Label id="sc-metric">Metric</Label>
          <div role="radiogroup" aria-labelledby="sc-metric" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {options.map((x) => {
              const on = x === metric;
              return (
                <button key={x} type="button" role="radio" aria-checked={on} onClick={() => pickMetric(x)}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 40, padding: "0 14px", borderRadius: 999, fontSize: 14, fontWeight: on ? 600 : 500,
                    border: `1.5px solid ${on ? "var(--blue)" : "var(--line)"}`, background: on ? "var(--blue-50)" : "#fff", color: on ? "var(--blue)" : "var(--ink)" }}>
                  {on && <Check size={14} weight="bold" aria-hidden />}{METRICS[x].label}
                </button>
              );
            })}
          </div>
          {metric && (
            <div style={{ marginTop: 14 }}>
              <SheetField label={metric === "distance" ? "Distance" : metric === "duration" ? "Time" : metric === "reps" ? "Repetitions" : metric === "laps" ? "Laps" : metric === "steps" ? "Steps" : "Skips"}
                Icon={metric === "distance" ? distIcon(act) : metric === "duration" ? Timer : metric === "reps" || metric === "laps" ? Ruler : METRICS[metric].Icon}
                value={amount.v > 0 ? (metric === "duration" ? fmtHours(amount.v) : fmtN(amount.v)) : null} unit={metric === "duration" ? undefined : amount.u}
                empty="Set an amount" onOpen={() => setSheet("amount")} />
            </div>
          )}
        </>)}
        <div style={{ height: 16 }} />
      </div>

      <div style={{ position: "sticky", bottom: 0, zIndex: 5, padding: "10px 20px 28px", background: "linear-gradient(180deg, rgba(255,255,255,0) 0%, #fff 28%)" }}>
        <button type="button" className="btn btn-blue" style={{ width: "100%" }} onClick={save}>Schedule</button>
      </div>
    </div>

    <AnimatePresence>
      {done && (
        <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{ position: "absolute", inset: 0, zIndex: 50, background: "rgba(11,18,32,0.42)", display: "grid", placeItems: "center", padding: 32 }}>
          <motion.div role="alertdialog" aria-live="assertive" aria-label={`Scheduled: ${done.name}, ${done.when}`}
            initial={{ scale: 0.86, opacity: 0, y: 12 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 420, damping: 26 }}
            style={{ position: "relative", width: "100%", maxWidth: 300, background: "#fff", borderRadius: 24, padding: "26px 20px 20px", textAlign: "center", boxShadow: "0 24px 60px -24px rgba(11,18,32,0.55)" }}>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => go("home")} style={{ position: "absolute", top: 8, right: 8, border: 0, width: 36, height: 36 }}><X size={18} weight="bold" /></button>
            {/* the check draws itself inside a ring that pops in */}
            <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden style={{ display: "block", margin: "0 auto" }}>
              <motion.circle cx="36" cy="36" r="30" fill="var(--blue-50)" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 18, delay: 0.05 }} style={{ transformOrigin: "36px 36px" }} />
              <motion.circle cx="36" cy="36" r="30" fill="none" stroke="var(--blue)" strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, ease: "easeOut", delay: 0.1 }} />
              <motion.path d="M24 37 l8 8 l16 -18" fill="none" stroke="var(--blue)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, ease: "easeOut", delay: 0.5 }} />
            </svg>
            <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} style={{ fontSize: 19, fontWeight: 700, marginTop: 14 }}>Session scheduled</motion.p>
            <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }} className="meta" style={{ fontSize: 14.5, marginTop: 6, lineHeight: 1.4 }}>{done.name}<br />{done.when}</motion.p>
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }} style={{ display: "grid", gap: 8, marginTop: 20 }}>
              <button type="button" className="btn btn-blue" style={{ width: "100%", height: 46, gap: 6 }} onClick={scheduleNew}><Plus size={17} weight="bold" />Schedule new</button>
              <button type="button" className="btn btn-soft" style={{ width: "100%", height: 46 }} onClick={() => go("plans")}>View all</button>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
      {sheet === "date" && <DateSheet title="Pick a day" cta="Set date" value={date} onSave={(d) => setDate(startOfDay(d))} onClose={() => setSheet(null)} />}
      {sheet === "act" && <ActivitySheet value={activity} onPick={pickActivity} onClose={() => setSheet(null)} />}
      {sheet === "loc" && (
        <Sheet id="loc" title="Location" sub="Search places near you, or pin a new one on the map." expandable onClose={() => setSheet(null)}>
          <div style={{ marginTop: 14 }}>
            <PlacePicker noun="place" places={places} selected={place?.id} loc="on" onAskLoc={() => {}}
              onSelect={(p) => { setPlace(p); if (p) setSheet(null); }} onAdd={(p) => setPlaces((l) => [...l, p])} onNew={() => setSheet("newplace")} />
          </div>
        </Sheet>
      )}
      {sheet === "newplace" && <AddPlaceSheet noun="place" gps onClose={() => setSheet("loc")}
        onSave={(p) => { setPlaces((l) => (l.some((x) => x.id === p.id) ? l : [...l, p])); setPlace(p); setSheet(null); }} />}
      {sheet === "amount" && metric === "distance" && <DistanceSheet title="Distance" cta="Set distance" value={amount.v || 5} unit={amount.u} onSave={(v, u) => setAmount({ v, u })} onClose={() => setSheet(null)} />}
      {sheet === "amount" && metric === "duration" && <DurationSheet title="Time" cta="Set time" value={amount.v || 1} onSave={(h) => setAmount({ v: h, u: "h" })} onClose={() => setSheet(null)} />}
      {sheet === "amount" && metric && metric !== "distance" && metric !== "duration" && (
        <NumberSheet title={metric === "reps" ? "Repetitions" : metric === "laps" ? "Laps" : metric === "steps" ? "Steps" : "Skips"} cta="Set amount" value={amount.v} unit={amount.u}
          min={metric === "steps" ? 500 : metric === "count" ? 50 : 1} max={metric === "steps" ? 100000 : metric === "count" ? 20000 : 200} step={metric === "steps" ? 500 : metric === "count" ? 50 : 1}
          presets={metric === "steps" ? [5000, 8000, 10000, 15000] : metric === "count" ? [500, 1000, 2000] : [5, 10, 20, 30]}
          onSave={(v) => setAmount({ v, u: amount.u })} onClose={() => setSheet(null)} />
      )}
    </AnimatePresence>
    </>
  );
}
