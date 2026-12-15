import { useState } from "react";
import { AnimatePresence } from "motion/react";
import { ArrowLeft, CaretDown, CalendarBlank, Timer, Ruler, Trophy, Scales, CheckCircle, Check, Star, Trash, ImageSquare } from "@phosphor-icons/react";
import { GallerySheet } from "./photos";
import { StatusBar, SportIcon, type Route } from "../components";
import { byId, mottos, goal as kavyaGoal, athlete, savedPlaces, type Place } from "../data";
import { METRICS, fmtN, fmtHours, fmtTime, goalSentence, type Goal, type Metric, type DistUnit } from "../metrics";
import { goalPhoto, SheetField, Seg, PlacePicker, AddPlaceSheet, LocationSheet, type LocState, DistanceSheet, DurationSheet, NumberSheet, TimeSheet, DateSheet, defaultGoal, verbOf, distIcon, type Profile } from "./Onboarding";
import { ActivitySheet } from "./AddActivity";

/*
  Edit goal: everything the goal is made of on one scrolling page, laid out like Add activity.
  Sport, what it tracks, the target and progress so far, the finish date and the motto. The goal reads
  back as a sentence at the top as it changes; Save sends it back to Home.
*/

const DAY = 864e5;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const fmtDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const TO_M = { km: 1000, mi: 1609.344, m: 1 };

/* The goal Home is showing, as the editable shape: the new member's own, or the sample member's */
export function currentGoal(profile: Profile | null): Profile {
  if (profile) return profile;
  const due = new Date(kavyaGoal.due);
  return {
    name: athlete.first, activity: kavyaGoal.activity, motto: "Consistency beats intensity.",
    goal: { metric: "distance", target: kavyaGoal.target, current: kavyaGoal.current, unit: kavyaGoal.unit },
    target: kavyaGoal.target, current: kavyaGoal.current, unit: kavyaGoal.unit, due: fmtDate(due),
    daysLeft: Math.max(1, Math.ceil((due.getTime() - Date.now()) / DAY)),
  };
}

const Label = ({ children, id }: { children: React.ReactNode; id?: string }) => (
  <h2 id={id} style={{ fontSize: 15, fontWeight: 600, margin: "26px 0 10px" }}>{children}</h2>
);

/* newGoal: the same page for adding another goal; it has no motto and returns to Your goals */
/* onDelete / onMakePrimary: given when the page is open on one of the other goals */
export default function EditGoal({ go, initial, onSave, newGoal, back, onDelete, onMakePrimary }: {
  go: (r: Route) => void; initial: Profile; onSave: (p: Profile) => void; newGoal?: boolean; back?: Route; onDelete?: () => void; onMakePrimary?: (p: Profile) => void;
}) {
  const backTo: Route = back ?? (newGoal ? "goals" : "home");
  const other = !!onDelete;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const today = startOfDay(new Date());
  const [activity, setActivity] = useState(initial.activity);
  const [goal, setGoal] = useState<Goal>(initial.goal);
  const [due, setDue] = useState(() => { const d = new Date(initial.due); return isNaN(d.getTime()) ? new Date(today.getTime() + initial.daysLeft * DAY) : startOfDay(d); });
  const [motto, setMotto] = useState(initial.motto);
  // the goal's picture: their own photo, or the sport's photo until they pick one
  const [photo, setPhoto] = useState<string | undefined>(initial.photo);
  const [sheet, setSheet] = useState<null | "photo" | "act" | "date" | "dist" | "dur" | "dur-done" | "count" | "count-done" | "done-dist" | "ref" | "pdist" | "ptime" | "pbest" | "wt" | "wt-now">(null);
  const [tried, setTried] = useState(false);
  // Reps and Laps count against a distance or a saved place, as in onboarding
  const [refTab, setRefTab] = useState<"dist" | "place">(initial.goal.ref?.kind === "place" ? "place" : "dist");
  const [places, setPlaces] = useState<Place[]>(savedPlaces);
  const [newPlace, setNewPlace] = useState(false);
  const [loc, setLoc] = useState<LocState>("unknown");
  const [askingLoc, setAskingLoc] = useState(false);
  const allowLoc = () => { setAskingLoc(false); setLoc("locating"); setTimeout(() => setLoc("on"), 1400); };

  const act = byId(activity);
  const m = goal.metric;
  const M = METRICS[m];
  const verb = verbOf(act);
  const set = (p: Partial<Goal>) => setGoal((g) => ({ ...g, ...p }));
  const days = Math.round((due.getTime() - today.getTime()) / DAY);

  // changing the sport or what it tracks starts that goal from sensible numbers, as in onboarding
  const pickActivity = (id: string) => { if (id !== activity) { const a = byId(id); setActivity(id); setGoal(defaultGoal(a, a.metrics.includes(m) ? m : a.metrics[0])); } setSheet(null); };
  const pickMetric = (x: Metric) => { if (x !== m) { setGoal(defaultGoal(act, x)); setRefTab("dist"); } };

  // what still needs fixing before it can be saved
  const problems: Partial<Record<"target" | "current" | "dist" | "time" | "best" | "date", string>> = {};
  if (m === "performance") {
    if (!((goal.perfDist ?? 0) > 0)) problems.dist = "Enter the distance";
    if (!(goal.target > 0)) problems.time = "Enter your target time";
  } else if (m === "weight") {
    if (!(goal.target > 0)) problems.target = "Enter your target weight";
    if (!(goal.current > 0)) problems.current = "Enter your current weight";
    else if (goal.target === goal.current) problems.target = "Pick a weight different from today's";
  } else if (!(goal.target > 0)) problems.target = m === "duration" ? "Enter a time above 0" : "Enter a number above 0";
  else if (goal.current >= goal.target) problems.current = "This already reaches your target. Raise the target or lower this.";
  if (days < 1) problems.date = "Pick a date after today";
  const shown = (k: keyof typeof problems) => (tried ? problems[k] : undefined);
  const ok = Object.keys(problems).length === 0;

  const current = (): Profile => ({ ...initial, activity, goal, target: goal.target, current: goal.current, unit: m === "duration" ? "h" : goal.unit, due: fmtDate(due), daysLeft: days, motto: motto.trim(), photo });
  const save = () => {
    if (!ok) { setTried(true); return; }
    onSave(current());
    go(backTo);
  };

  // quick finish lines from today; any other day comes from the calendar
  const quick = [
    { label: "1 month", d: new Date(today.getFullYear(), today.getMonth() + 1, today.getDate()) },
    { label: "3 months", d: new Date(today.getFullYear(), today.getMonth() + 3, today.getDate()) },
    { label: "6 months", d: new Date(today.getFullYear(), today.getMonth() + 6, today.getDate()) },
    { label: "1 year", d: new Date(today.getFullYear() + 1, today.getMonth(), today.getDate()) },
  ];
  const countCfg = m === "steps" ? { step: 1000, max: 5000000, presets: [100000, 250000, 500000, 1000000] }
    : m === "count" ? { step: 100, max: 1000000, presets: [5000, 10000, 25000, 50000] }
    : m === "laps" ? { step: 1, max: 2000, presets: [10, 25, 50, 100] }
    : m === "reps" ? { step: 1, max: 500, presets: [5, 10, 20, 50] }
    : { step: 1, max: 1000, presets: [10, 25, 50, 100] };
  const toGo = goal.current > 0 && goal.target > goal.current
    ? (m === "duration" ? fmtHours(goal.target - goal.current) : `${fmtN(Math.round((goal.target - goal.current) * 10) / 10)} ${goal.unit}`) + " to go."
    : undefined;

  return (
    <>
    <div className="body" style={{ background: "#fff" }}>
      <div style={{ position: "sticky", top: 0, zIndex: 5, background: "#fff" }}>
        <StatusBar />
        <header className="pad" style={{ paddingTop: 52, paddingBottom: 10, display: "grid", gridTemplateColumns: "44px 1fr 44px", alignItems: "center" }}>
          <button className="icon-btn" aria-label="Back" onClick={() => go(backTo)} style={{ border: 0, marginLeft: -10 }}><ArrowLeft size={22} /></button>
          <h1 style={{ textAlign: "center", fontSize: 17, fontWeight: 600 }}>{newGoal ? "New goal" : "Edit goal"}</h1>
        </header>
      </div>

      <div className="pad" style={{ paddingTop: 6, paddingBottom: 8 }}>
        {/* the goal as a sentence, updating as it changes */}
        <p aria-live="polite" style={{ fontSize: 17, fontWeight: 650, lineHeight: 1.35, color: "var(--blue)", padding: "14px 16px", borderRadius: 16, background: "var(--blue-50)" }}>
          {goalSentence(goal, verb)} by {fmtDate(due)}
        </p>

        <Label>Activity</Label>
        <button type="button" className="nf" onClick={() => setSheet("act")} aria-label={`Activity, ${act.name}. Change`} style={{ width: "100%", height: 56, padding: "0 14px", gap: 12, cursor: "pointer" }}>
          <SportIcon Icon={act.Icon} size={24} />
          <span style={{ flex: 1, textAlign: "left", fontSize: 16, fontWeight: 600 }}>{act.name}</span>
          <CaretDown size={18} color="var(--gray)" aria-hidden />
        </button>

        {/* photo for the goal card, picked the same way as on Add activity */}
        <Label>Photo</Label>
        {(() => {
          const shown = photo ?? goalPhoto(activity).src, own = !!photo && photo !== goalPhoto(activity).src;
          return (
            <div style={{ position: "relative", height: 168, borderRadius: 18, overflow: "hidden", background: "var(--bg)" }}>
              <button type="button" onClick={() => setSheet("photo")} aria-label={own ? "Goal photo. Change it" : "Add a photo for this goal"} style={{ position: "absolute", inset: 0, padding: 0 }}>
                <img src={shown} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                <span aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(11,18,32,0) 45%, rgba(11,18,32,0.6) 100%)" }} />
              </button>
              <span style={{ position: "absolute", left: 12, right: 12, bottom: 12, display: "flex", alignItems: "center", gap: 8, pointerEvents: "none" }}>
                <span style={{ flex: 1, color: "#fff", fontSize: 13, fontWeight: 500 }}>{own ? "Your photo" : `${act.name} photo. Add your own`}</span>
                <span style={{ display: "flex", gap: 8, pointerEvents: "auto" }}>
                  {own && <button type="button" onClick={() => setPhoto(undefined)} style={{ height: 34, padding: "0 12px", borderRadius: 999, background: "rgba(255,255,255,0.92)", color: "#D92D20", fontSize: 13.5, fontWeight: 600 }}>Remove</button>}
                  <button type="button" onClick={() => setSheet("photo")} style={{ height: 34, padding: "0 12px", borderRadius: 999, background: "#fff", color: "var(--ink)", fontSize: 13.5, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <ImageSquare size={16} />{own ? "Change" : "Add photo"}
                  </button>
                </span>
              </span>
            </div>
          );
        })()}

        <Label id="eg-metric">What you track</Label>
        <div role="radiogroup" aria-labelledby="eg-metric" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {act.metrics.map((x) => {
            const on = x === m;
            return (
              <button key={x} type="button" role="radio" aria-checked={on} onClick={() => pickMetric(x)}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 40, padding: "0 14px", borderRadius: 999, fontSize: 14, fontWeight: on ? 600 : 500,
                  border: `1.5px solid ${on ? "var(--blue)" : "var(--line)"}`, background: on ? "var(--blue-50)" : "#fff", color: on ? "var(--blue)" : "var(--ink)" }}>
                {on && <Check size={14} weight="bold" aria-hidden />}{METRICS[x].label}
              </button>
            );
          })}
        </div>

        {/* the goal's own numbers: each field carries its label */}
        <div style={{ display: "grid", gap: 16, marginTop: 26 }}>
          {m === "distance" && <SheetField label="Target distance" Icon={distIcon(act)} value={goal.target > 0 ? fmtN(goal.target) : null} unit={goal.unit} empty="Set a distance" onOpen={() => setSheet("dist")} error={shown("target")} />}
          {m === "duration" && <SheetField label="Target total time" Icon={Timer} value={goal.target > 0 ? fmtHours(goal.target) : null} empty="Set a total time" onOpen={() => setSheet("dur")} error={shown("target")} />}
          {(m === "sessions" || m === "steps" || m === "count") && (
            <SheetField label={m === "sessions" ? `Target number of ${act.noun}` : m === "steps" ? "Target steps" : "Target skips"} Icon={M.Icon} value={goal.target > 0 ? fmtN(goal.target) : null} unit={goal.unit} empty="Set a number" onOpen={() => setSheet("count")} error={shown("target")} />
          )}
          {(m === "reps" || m === "laps") && (<>
            <div>
              <span className="flabel">Reference</span>
              <Seg label="Reference" options={[["dist", "Distance"], ["place", m === "laps" ? "Saved track" : "Location"]]} value={refTab}
                onChange={(t) => { setRefTab(t); if (t === "place" && loc === "unknown") setAskingLoc(true); if (goal.ref?.kind !== (t === "dist" ? "dist" : "place")) set({ ref: { kind: "none" } }); }} />
            </div>
            {refTab === "dist" ? (
              <SheetField label={m === "reps" ? "Distance per rep" : "Lap distance"} Icon={Ruler} value={goal.ref?.kind === "dist" ? fmtN(goal.ref.value) : null} unit={goal.ref?.kind === "dist" ? goal.ref.unit : undefined}
                empty="Add a distance" onOpen={() => setSheet("ref")} onClear={goal.ref?.kind === "dist" ? () => set({ ref: { kind: "none" } }) : undefined} />
            ) : (
              <PlacePicker noun={m === "reps" ? "rep" : "lap"} places={places} selected={goal.ref?.kind === "place" ? goal.ref.id : undefined} loc={loc} onAskLoc={() => setAskingLoc(true)}
                onSelect={(p) => set({ ref: p ? { kind: "place", id: p.id, name: p.name } : { kind: "none" } })} onAdd={(p) => setPlaces((ps) => [...ps, p])} onNew={() => setNewPlace(true)} />
            )}
            <SheetField label={m === "reps" ? "Target repetitions" : "Target laps"} Icon={M.Icon} value={goal.target > 0 ? fmtN(goal.target) : null} unit={goal.unit} empty="Set a number" onOpen={() => setSheet("count")} error={shown("target")} />
          </>)}
          {m === "performance" && (<>
            <SheetField label="Distance" Icon={distIcon(act)} value={(goal.perfDist ?? 0) > 0 ? fmtN(goal.perfDist ?? 0) : null} unit={goal.perfUnit} empty="Set a distance" onOpen={() => setSheet("pdist")} error={shown("dist")} />
            <SheetField label="Target time" Icon={Timer} value={goal.target > 0 ? fmtTime(goal.target) : null} empty="Set a time" onOpen={() => setSheet("ptime")} error={shown("time")} />
          </>)}
          {m === "weight" && <SheetField label="Target weight" Icon={Scales} value={goal.target > 0 ? fmtN(goal.target) : null} unit={goal.unit} empty="Set a weight" onOpen={() => setSheet("wt")} error={shown("target")} />}
        </div>

        <div style={{ display: "grid", gap: 16, marginTop: 16 }}>
          {m === "performance" && <SheetField label="Current best" optional Icon={Trophy} value={(goal.best ?? 0) > 0 ? fmtTime(goal.best ?? 0) : null} empty="Add your best" onOpen={() => setSheet("pbest")} onClear={() => set({ best: 0 })} />}
          {m === "weight" && <SheetField label="Current weight" Icon={Scales} value={goal.current > 0 ? fmtN(goal.current) : null} unit={goal.unit} empty="Add your weight" onOpen={() => setSheet("wt-now")} error={shown("current")} />}
          {m !== "weight" && m !== "performance" && (
            <SheetField label="Already done" optional Icon={CheckCircle} error={shown("current")}
              empty={m === "distance" ? "Add distance" : m === "duration" ? "Add time" : "Add a number"}
              value={goal.current > 0 ? (m === "duration" ? fmtHours(goal.current) : fmtN(goal.current)) : null} unit={m === "duration" ? undefined : goal.unit}
              onOpen={() => setSheet(m === "distance" ? "done-dist" : m === "duration" ? "dur-done" : "count-done")}
              onClear={() => set({ current: 0 })} help={toGo ?? "Progress so far that counts toward this goal."} />
          )}
        </div>

        <Label id="eg-date">Finish date</Label>
        <button type="button" className="nf" onClick={() => setSheet("date")} aria-label={`Finish date, ${fmtDate(due)}. Change`} data-invalid={!!shown("date")}
          style={{ width: "100%", height: 56, padding: "0 12px", gap: 10, cursor: "pointer" }}>
          <SportIcon Icon={CalendarBlank} size={22} neutral />
          <span className="num" style={{ flex: 1, textAlign: "left", fontSize: 15, fontWeight: 600, whiteSpace: "nowrap" }}>{fmtDate(due)}</span>
          <span className="cap num" style={{ letterSpacing: 0 }}>{days >= 1 ? `${days} ${days === 1 ? "day" : "days"} to go` : "In the past"}</span>
          <CaretDown size={16} color="var(--gray)" aria-hidden />
        </button>
        {shown("date") && <p className="err" role="alert" style={{ marginTop: 6 }}>{shown("date")}</p>}
        <div role="group" aria-labelledby="eg-date" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
          {quick.map((q) => {
            const on = startOfDay(q.d).getTime() === due.getTime();
            return (
              <button key={q.label} type="button" aria-pressed={on} onClick={() => setDue(startOfDay(q.d))}
                style={{ height: 36, padding: "0 14px", borderRadius: 999, fontSize: 13.5, fontWeight: on ? 600 : 500,
                  border: `1.5px solid ${on ? "var(--blue)" : "var(--line)"}`, background: on ? "var(--blue-50)" : "#fff", color: on ? "var(--blue)" : "var(--ink)" }}>{q.label}</button>
            );
          })}
        </div>

        {!newGoal && !other && <>
        <Label>Motto</Label>
        <div className="field">
          <input id="eg-motto" className="input" value={motto} maxLength={60} onChange={(e) => setMotto(e.target.value)} placeholder="Type your motto" aria-label="Motto" />
          <span className="help num" style={{ textAlign: "right", letterSpacing: 0 }}>{motto.length}/60</span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
          {mottos.map((x) => {
            const on = motto === x;
            return (
              <button key={x} type="button" aria-pressed={on} onClick={() => setMotto(on ? "" : x)}
                style={{ padding: "8px 12px", borderRadius: 14, fontSize: 13.5, lineHeight: 1.35, textAlign: "left", fontWeight: on ? 600 : 450,
                  border: `1.5px solid ${on ? "var(--blue)" : "var(--line)"}`, background: on ? "var(--blue-50)" : "#fff", color: on ? "var(--blue)" : "var(--ink)" }}>{x}</button>
            );
          })}
        </div>
        </>}
        {other && (
          <div style={{ marginTop: 30, paddingTop: 20, borderTop: "1px solid var(--line)", display: "grid", gap: 10 }}>
            <button type="button" className="btn btn-soft" style={{ width: "100%", gap: 8 }} onClick={() => { if (ok) onMakePrimary?.(current()); else setTried(true); }}>
              <Star size={18} weight="fill" color="var(--blue)" />Make primary goal
            </button>
            <p className="cap" style={{ textAlign: "center", lineHeight: 1.4 }}>It takes the main card on Home; your current primary goal moves to Other goals.</p>
            <button type="button" onClick={() => (confirmDelete ? onDelete?.() : setConfirmDelete(true))} aria-live="polite"
              style={{ height: 48, borderRadius: 999, fontSize: 15, fontWeight: 600, color: "#D92D20", background: confirmDelete ? "#FEF3F2" : "transparent", border: `1.5px solid ${confirmDelete ? "#FDA29B" : "transparent"}`, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <Trash size={18} />{confirmDelete ? "Tap again to delete this goal" : "Delete goal"}
            </button>
          </div>
        )}
        <div style={{ height: 16 }} />
      </div>

      <div style={{ position: "sticky", bottom: 0, zIndex: 5, padding: "10px 20px 28px", background: "linear-gradient(180deg, rgba(255,255,255,0) 0%, #fff 28%)" }}>
        {tried && !ok && <p className="err" role="alert" style={{ textAlign: "center", marginBottom: 8 }}>Fix the highlighted field{Object.keys(problems).length > 1 ? "s" : ""} to save.</p>}
        <button type="button" className="btn btn-blue" style={{ width: "100%" }} onClick={save}>{newGoal ? "Add goal" : "Save changes"}</button>
      </div>
    </div>

    <AnimatePresence>
      {sheet === "photo" && <GallerySheet have={[]} max={1} title="Goal photo" sub="Pick one photo for your goal card." onAdd={(srcs) => { if (srcs[0]) setPhoto(srcs[0]); }} onClose={() => setSheet(null)} />}
      {sheet === "act" && <ActivitySheet value={activity} onPick={pickActivity} onClose={() => setSheet(null)} />}
      {sheet === "date" && <DateSheet value={due} onSave={(d) => setDue(startOfDay(d))} onClose={() => setSheet(null)} />}
      {sheet === "dist" && <DistanceSheet value={goal.target} unit={goal.unit} onSave={(v, u) => set({ target: v, unit: u })} onClose={() => setSheet(null)} />}
      {sheet === "done-dist" && <DistanceSheet title="Already done" cta="Save distance" value={goal.current > 0 ? goal.current : Math.round(goal.target / 4)} unit={goal.unit}
        onSave={(v, u) => set({ current: Math.round(((v * TO_M[u as "km"]) / TO_M[goal.unit as "km"]) * 10) / 10 })} onClose={() => setSheet(null)} />}
      {(sheet === "dur" || sheet === "dur-done") && <DurationSheet title={sheet === "dur" ? "Target total time" : "Already done"} cta={sheet === "dur" ? "Set time" : "Save time"}
        value={sheet === "dur" ? goal.target : goal.current > 0 ? goal.current : Math.round(goal.target / 4)}
        onSave={(h) => set(sheet === "dur" ? { target: h } : { current: h })} onClose={() => setSheet(null)} />}
      {(sheet === "count" || sheet === "count-done") && (
        <NumberSheet title={sheet === "count-done" ? "Already done" : m === "sessions" ? `Number of ${act.noun}` : m === "reps" ? "Repetitions" : m === "laps" ? "Laps" : m === "steps" ? "Target steps" : "Target skips"}
          cta={sheet === "count" ? "Set target" : "Save"} value={sheet === "count" ? goal.target : goal.current} unit={goal.unit} min={countCfg.step} max={countCfg.max} step={countCfg.step} presets={countCfg.presets}
          onSave={(v) => set(sheet === "count" ? { target: v } : { current: v })} onClose={() => setSheet(null)} />
      )}
      {sheet === "ref" && <DistanceSheet title={m === "reps" ? "Distance per rep" : "Lap distance"} cta="Set distance" value={goal.ref?.kind === "dist" ? goal.ref.value : 400} unit={goal.ref?.kind === "dist" ? goal.ref.unit : "m"}
        onSave={(v, u) => set({ ref: { kind: "dist", value: v, unit: u as DistUnit } })} onClose={() => setSheet(null)} />}
      {sheet === "pdist" && <DistanceSheet title="Distance" cta="Set distance" value={goal.perfDist ?? 5} unit={goal.perfUnit ?? "km"}
        onSave={(v, u) => set({ perfDist: v, perfUnit: u as DistUnit })} onClose={() => setSheet(null)} />}
      {(sheet === "ptime" || sheet === "pbest") && <TimeSheet title={sheet === "ptime" ? "Target time" : "Current best"} cta={sheet === "ptime" ? "Set time" : "Save best"}
        fmt={goal.timeFmt ?? "hms"} value={sheet === "ptime" ? (goal.target > 0 ? goal.target : 60) : (goal.best ?? 0) > 0 ? goal.best ?? 0 : goal.target}
        onFmt={(f) => set({ timeFmt: f })} onSave={(sec) => set(sheet === "ptime" ? { target: sec } : { best: sec })} onClose={() => setSheet(null)} />}
      {(sheet === "wt" || sheet === "wt-now") && <NumberSheet title={sheet === "wt" ? "Target weight" : "Current weight"} cta={sheet === "wt" ? "Set weight" : "Save weight"}
        value={sheet === "wt" ? goal.target : goal.current} unit={goal.unit} units={[{ name: "kg", f: 1 }, { name: "lb", f: 0.45359237 }]} min={goal.unit === "lb" ? 44 : 20} max={goal.unit === "lb" ? 880 : 400} tenths presets={goal.unit === "lb" ? [130, 150, 170, 190] : [55, 60, 65, 70, 75]}
        onSave={(v, u) => {
          const conv = (x: number) => (u === goal.unit ? x : Math.round((u === "kg" ? x * 0.45359237 : x / 0.45359237) * 10) / 10);
          set(sheet === "wt" ? { target: v, unit: u, current: conv(goal.current) } : { current: v, unit: u, target: conv(goal.target) });
        }} onClose={() => setSheet(null)} />}
      {newPlace && <AddPlaceSheet noun={m === "reps" ? "rep" : "lap"} gps={loc === "on"} onClose={() => setNewPlace(false)}
        onSave={(p) => { setPlaces((ps) => (ps.some((x) => x.id === p.id) ? ps : [...ps, p])); set({ ref: { kind: "place", id: p.id, name: p.name } }); setNewPlace(false); }} />}
      {askingLoc && <LocationSheet onAllow={allowLoc} onDeny={() => { setAskingLoc(false); setLoc("off"); }} />}
    </AnimatePresence>
    </>
  );
}
