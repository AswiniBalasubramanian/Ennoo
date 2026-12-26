import { useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import { Plus, Sneaker, Bicycle, Archive, CaretRight, CalendarBlank, Clock, ChartBar, Bell, Gauge, ClockCounterClockwise, ArrowsClockwise, PencilSimple, Trash, Watch, Crosshair, Warning } from "@phosphor-icons/react";
import { type Route } from "../components";
import { Sheet } from "../sheet";
import { byId } from "../data";
import { GEAR, type Gear } from "../entryData";
import { RECORDS, WATCH } from "../browse";
import { Page } from "./entryParts";
import { AddGearPage, GEAR_TYPES } from "./gearAdd";
import { useRetired, useDeleted, useAddedGear, useGearEdits, retireGear, deleteGear, addGear, editGear } from "../me";

/*
  My gear: shoes and bikes wear out with distance, so they show how far they have gone and when to
  replace them; the rest is listed plainly. Retired gear keeps its history.
*/

type Kind = "all" | "shoes" | "cycles" | "others";
const groupOf = (g: Gear): Exclude<Kind, "all"> => (g.kind === "shoe" ? "shoes" : g.kind === "bike" ? "cycles" : "others");
const fmt = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 1 });
const dLong = (d: Date) => d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
// two pairs that already did their job, kept for their history (retired from the start, see me.ts)
const OLD: Gear[] = [
  { id: "g-pegasus39", kind: "shoe", name: "Nike Pegasus 39", km: 812, limit: 700, img: "/img/auth-shoe.png", notes: "First marathon shoes." },
  { id: "g-kiprun", kind: "shoe", name: "Kiprun KS500", km: 655, limit: 700, img: "/img/auth-shoe.png" },
];
const WATCH_GEAR: Gear = { id: WATCH.id, kind: "watch", name: WATCH.name, km: 0, limit: 0, img: "", notes: "My everyday training watch." };

/* what the records say about a piece of gear */
function usage(id: string) {
  const rs = RECORDS.filter((r) => r.gear.includes(id));
  const km = rs.reduce((n, r) => n + (r.km ?? 0), 0), h = rs.reduce((n, r) => n + r.min, 0) / 60;
  return { sessions: rs.length, first: rs[rs.length - 1]?.date, avgKm: rs.length ? km / rs.length : 0, speed: h ? km / h : 0, uses: [...new Set(rs.map((r) => byId(r.activity).name))] };
}

function Thumb({ g, w, h }: { g: Gear; w: number; h: number }) {
  const I = g.kind === "watch" ? Watch : g.kind === "bike" ? Bicycle : g.kind === "shoe" ? Sneaker : GEAR_TYPES.find((t) => t.kind === g.kind)?.Icon ?? Sneaker;
  // shoes read better as a shoe than as a photo crop
  return g.img && g.kind !== "shoe"
    ? <img src={g.img} alt="" style={{ width: w, height: h, borderRadius: 14, objectFit: "cover", background: "#F2F5FA", flex: "none" }} />
    : <span style={{ width: w, height: h, borderRadius: 14, background: "#F2F5FA", color: "var(--blue)", display: "grid", placeItems: "center", flex: "none" }}><I size={Math.min(w, h) * 0.5} /></span>;
}

function GearCard({ g, onOpen }: { g: Gear; onOpen: () => void }) {
  const u = usage(g.id);
  const tracks = g.limit > 0;
  const pct = tracks ? Math.round((g.km / g.limit) * 100) : 0, near = pct >= 85;
  const uses = u.uses.length ? u.uses.slice(0, 3).join(", ") : GEAR_TYPES.find((t) => t.kind === g.kind)?.name ?? "Gear";
  const typeName = g.kind === "shoe" ? "Shoes" : g.kind === "bike" ? "Cycle" : GEAR_TYPES.find((t) => t.kind === g.kind)?.name ?? "Gear";
  if (!tracks) return (
    <button type="button" onClick={onOpen} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", padding: 10, borderRadius: 18, border: "1px solid var(--line)", background: "#fff", textAlign: "left" }}>
      <Thumb g={g} w={68} h={52} />
      <span style={{ flex: 1, minWidth: 0 }}><b style={{ display: "block", fontSize: 16 }}>{g.name}</b><span className="cap" style={{ fontSize: 13 }}>{typeName} · {uses}</span></span>
      <CaretRight size={16} color="var(--gray-2)" aria-hidden />
    </button>
  );
  const stat = (I: typeof Clock, l: string, v: string) => <span style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}><I size={18} color="var(--gray)" aria-hidden style={{ flex: "none" }} /><span><span className="cap" style={{ display: "block", fontSize: 11.5 }}>{l}</span><b className="num" style={{ fontSize: 13, letterSpacing: 0, whiteSpace: "nowrap" }}>{v}</b></span></span>;
  return (
    <button type="button" onClick={onOpen} aria-label={`${g.name}, ${fmt(g.km)} of ${fmt(g.limit)} km`} style={{ display: "block", width: "100%", minWidth: 0, padding: 12, borderRadius: 18, border: "1px solid var(--line)", background: "#fff", textAlign: "left" }}>
      <span style={{ display: "flex", gap: 12 }}>
        <Thumb g={g} w={84} h={74} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <b style={{ flex: 1, minWidth: 0, fontSize: 16, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{g.name}</b>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 999, fontSize: 11.5, fontWeight: 650, background: near ? "#FEF0C7" : "var(--blue-50)", color: near ? "#93370D" : "var(--blue)", flex: "none" }}>
              {near ? <Warning size={12} weight="bold" /> : <Crosshair size={12} weight="bold" />}{near ? "Replace soon" : "Tracking"}
            </span>
          </span>
          <span className="cap" style={{ display: "block", fontSize: 13 }}>{typeName} · {uses}</span>
          <span style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 4 }}>
            <b className="num" style={{ fontSize: 20, letterSpacing: "-0.01em" }}>{fmt(g.km)} km</b><span className="cap num" style={{ letterSpacing: 0 }}>/ {fmt(g.limit)} km</span>
            <span className="num" style={{ marginLeft: "auto", padding: "2px 8px", borderRadius: 999, background: near ? "#FEF0C7" : "var(--blue-50)", color: near ? "#93370D" : "var(--blue)", fontSize: 12, fontWeight: 700 }}>{pct}%</span>
          </span>
          <span aria-hidden style={{ display: "block", height: 6, borderRadius: 3, background: "#E7ECF4", marginTop: 6, overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: `${Math.min(100, pct)}%`, borderRadius: 3, background: near ? "#F79009" : "var(--blue)" }} /></span>
        </span>
      </span>
      <span style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--line)" }}>
        {stat(CalendarBlank, "First used", u.first ? dLong(u.first) : "Not yet")}
        {stat(Clock, "Usage", `${u.sessions} ${g.kind === "bike" ? "rides" : "sessions"}`)}
        {g.kind === "bike" ? stat(Gauge, "Avg. speed", `${fmt(u.speed)} km/h`) : stat(ChartBar, "Avg. distance", `${fmt(u.avgKm)} km`)}
      </span>
      <span className="cap" style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 8, fontSize: 12.5 }}><Bell size={13} aria-hidden />{g.kind === "bike" ? "Service" : "Replace"} at {fmt(g.limit)} km</span>
    </button>
  );
}

function GearDetail({ g, retiredNow, onClose }: { g: Gear; retiredNow: boolean; onClose: () => void }) {
  const edits = useGearEdits()[g.id] ?? {};
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(edits.name ?? g.name);
  const [notes, setNotes] = useState(edits.notes ?? g.notes ?? "");
  const [sure, setSure] = useState(false);
  const u = usage(g.id);
  const shown = edits.name ?? g.name;
  const [brand, ...model] = shown.split(" ");
  const rows: [string, string][] = [["Brand", g.brand ?? brand], ["Model", g.model ?? model.join(" ")], ["Used for", u.uses.join(", ") || "Not used yet"], ...(g.limit ? [["Distance", `${fmt(g.km)} of ${fmt(g.limit)} km`] as [string, string]] : []), ["Notes", edits.notes ?? g.notes ?? "None"]];
  const typeName = GEAR_TYPES.find((t) => t.kind === g.kind)?.name ?? "Gear";
  const act = (I: typeof PencilSimple, l: string, on: () => void, tone: "blue" | "ink" | "red") => (
    <button type="button" onClick={on} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", height: 54, padding: "0 16px", borderRadius: 14, textAlign: "left", fontSize: 15.5, fontWeight: 650,
      background: tone === "blue" ? "var(--blue-50)" : tone === "red" ? "#FEF3F2" : "#F4F6FA", color: tone === "red" ? "#B42318" : tone === "blue" ? "var(--blue)" : "var(--ink)" }}>
      <I size={21} aria-hidden /><span style={{ flex: 1 }}>{l}</span><CaretRight size={16} aria-hidden />
    </button>
  );
  return (
    <Sheet id="gear-detail" title={shown} sub={typeName} onClose={onClose}>
      <div style={{ display: "flex", justifyContent: "center", margin: "6px 0 10px" }}><Thumb g={g} w={120} h={92} /></div>
      {editing ? (
        <div style={{ display: "grid", gap: 10 }}>
          <label style={{ display: "grid", gap: 6 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Name</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label style={{ display: "grid", gap: 6 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Notes</span><textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} style={{ height: "auto", padding: 12, resize: "none" }} /></label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 8, marginTop: 4 }}>
            <button type="button" className="btn btn-soft" onClick={() => setEditing(false)}>Cancel</button>
            <button type="button" className="btn btn-blue" disabled={!name.trim()} onClick={() => { editGear(g.id, { name: name.trim(), notes: notes.trim() }); setEditing(false); }}>Save gear</button>
          </div>
        </div>
      ) : (
        <>
          <dl style={{ margin: "4px 0 16px" }}>
            {rows.map(([k, v]) => <div key={k} style={{ display: "grid", gridTemplateColumns: "100px 1fr", gap: 10, padding: "12px 0", borderBottom: "1px solid var(--line)" }}><dt className="meta" style={{ fontWeight: 600 }}>{k}</dt><dd style={{ fontSize: 15 }}>{v}</dd></div>)}
          </dl>
          <div style={{ display: "grid", gap: 8 }}>
            {act(PencilSimple, "Edit gear", () => setEditing(true), "blue")}
            {retiredNow ? act(ArrowsClockwise, "Use again", () => { retireGear(g.id, false); onClose(); }, "ink") : act(Archive, "Retire gear", () => { retireGear(g.id); onClose(); }, "ink")}
            {act(Trash, sure ? "Tap again to delete for good" : "Delete gear", () => { if (sure) { deleteGear(g.id); onClose(); } else setSure(true); }, "red")}
          </div>
        </>
      )}
    </Sheet>
  );
}

export default function MyGear({ go }: { go: (r: Route) => void }) {
  const retired = useRetired(), deleted = useDeleted(), added = useAddedGear(), edits = useGearEdits();
  const [kind, setKind] = useState<Kind>("all");
  const [open, setOpen] = useState<Gear | null>(null);
  const [showOld, setShowOld] = useState(false);
  const [adding, setAdding] = useState<Gear["kind"] | "pick" | null>(null);
  const all = useMemo(() => [...GEAR, ...added, WATCH_GEAR, ...OLD].filter((g) => !deleted.includes(g.id)).map((g) => ({ ...g, name: edits[g.id]?.name ?? g.name, notes: edits[g.id]?.notes ?? g.notes })), [added, deleted, edits]);
  const retiredList = all.filter((g) => retired.includes(g.id));
  const current = all.filter((g) => !retiredList.includes(g));
  const count = (k: Kind) => (k === "all" ? current.length : current.filter((g) => groupOf(g) === k).length);
  const list = current.filter((g) => kind === "all" || groupOf(g) === kind).sort((a, b) => (b.limit > 0 ? 1 : 0) - (a.limit > 0 ? 1 : 0));
  const chips: [Kind, string, typeof Sneaker | null][] = [["all", "All", null], ["shoes", "Shoes", Sneaker], ["cycles", "Cycles", Bicycle], ["others", "Others", Archive]];
  return (
    <>
    <Page title="My gear" onBack={() => go("profile")} right={<button type="button" className="icon-btn" aria-label="Add gear" onClick={() => setAdding("pick")} style={{ border: 0, color: "var(--blue)", marginRight: -8 }}><Plus size={24} weight="bold" /></button>}>
      <div role="tablist" aria-label="Gear type" style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none", padding: "14px 20px 4px" }}>
        {chips.map(([k, l, I]) => {
          const on = k === kind;
          return <button key={k} type="button" role="tab" aria-selected={on} onClick={() => setKind(k)} style={{ flex: "none", height: 38, padding: "0 14px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 6, fontSize: 14, fontWeight: on ? 650 : 550, background: on ? "var(--blue)" : "#fff", color: on ? "#fff" : "var(--ink)", border: `1px solid ${on ? "var(--blue)" : "var(--line)"}` }}>{I && <I size={17} />}{l} ({count(k)})</button>;
        })}
      </div>
      <div className="pad" style={{ paddingTop: 10, paddingBottom: 40, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 10 }}>
        {list.map((g) => <GearCard key={g.id} g={g} onOpen={() => setOpen(g)} />)}
        {!list.length && <p className="meta" style={{ textAlign: "center", padding: "30px 0" }}>No {kind === "cycles" ? "cycles" : kind} yet. Add one with +.</p>}

        {retiredList.length > 0 && (
          <button type="button" onClick={() => setShowOld((v) => !v)} aria-expanded={showOld} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", marginTop: 6, padding: "14px", borderRadius: 18, background: "var(--blue-50)", textAlign: "left" }}>
            <Archive size={26} color="var(--blue)" aria-hidden />
            <span style={{ flex: 1 }}><b style={{ display: "block", fontSize: 16 }}>Retired gear ({retiredList.length})</b><span className="cap" style={{ fontSize: 13 }}>Gear you no longer use, kept for your history.</span></span>
            <CaretRight size={17} color="var(--blue)" aria-hidden style={{ transform: showOld ? "rotate(90deg)" : "none", transition: "transform .2s" }} />
          </button>
        )}
        {showOld && retiredList.map((g) => (
          <button key={g.id} type="button" onClick={() => setOpen(g)} style={{ display: "flex", alignItems: "center", gap: 14, padding: 10, borderRadius: 16, border: "1px solid var(--line)", background: "#fff", textAlign: "left", opacity: 0.85 }}>
            <Thumb g={g} w={56} h={46} />
            <span style={{ flex: 1 }}><b style={{ display: "block", fontSize: 15 }}>{g.name}</b><span className="cap num" style={{ letterSpacing: 0 }}>{g.limit ? `${fmt(g.km)} km in total` : "Retired"}</span></span>
            <CaretRight size={16} color="var(--gray-2)" aria-hidden />
          </button>
        ))}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 6, padding: "12px 10px", borderRadius: 16, border: "1px solid var(--line)" }}>
          {([[ClockCounterClockwise, "Keeps past usage and history"], [ChartBar, "Counts in lifetime stats"], [ArrowsClockwise, "Use it again any time"]] as const).map(([I, t]) => (
            <span key={t} style={{ display: "flex", alignItems: "center", gap: 6 }}><I size={18} color="var(--gray)" aria-hidden style={{ flex: "none" }} /><span className="cap" style={{ fontSize: 11.5, lineHeight: 1.3 }}>{t}</span></span>
          ))}
        </div>
      </div>
    </Page>
    <AnimatePresence>
      {open && <GearDetail key={open.id} g={open} retiredNow={retiredList.some((x) => x.id === open.id)} onClose={() => setOpen(null)} />}
      {adding === "pick" && (
        <Sheet key="pick" id="gear-type" title="Add gear" sub="What kind of gear is it?" onClose={() => setAdding(null)}>
          {GEAR_TYPES.map((t, i) => (
            <button key={t.kind} type="button" onClick={() => setAdding(t.kind)} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", padding: "12px 0", borderTop: i ? "1px solid var(--line)" : "none", textAlign: "left" }}>
              <span style={{ width: 40, height: 40, borderRadius: 12, background: "var(--blue-50)", color: "var(--blue)", display: "grid", placeItems: "center" }}><t.Icon size={21} /></span>
              <span style={{ flex: 1 }}><b style={{ display: "block", fontSize: 15 }}>{t.name}</b><span className="cap">{t.hint}</span></span>
              <CaretRight size={16} color="var(--gray-2)" aria-hidden />
            </button>
          ))}
        </Sheet>
      )}
      {adding && adding !== "pick" && <AddGearPage key="add" kind={adding} sport="run" onSave={(g) => { addGear(g); setAdding(null); }} onBack={() => setAdding(null)} />}
    </AnimatePresence>
    </>
  );
}
