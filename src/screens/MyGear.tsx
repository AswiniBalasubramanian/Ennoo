import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { NotFound } from "./Empty";
import { Plus, Sneaker, Bicycle, Archive, CaretRight, ArrowsClockwise, PencilSimple, Trash, Watch, Warning } from "@phosphor-icons/react";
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

function Thumb({ g, size = 48, muted }: { g: Gear; size?: number; muted?: boolean }) {
  const I = g.kind === "watch" ? Watch : g.kind === "bike" ? Bicycle : g.kind === "shoe" ? Sneaker : GEAR_TYPES.find((t) => t.kind === g.kind)?.Icon ?? Sneaker;
  return <span aria-hidden style={{ width: size, height: size, borderRadius: Math.round(size * 0.3), background: muted ? "#F2F4F7" : "var(--blue-50)", color: muted ? "var(--gray)" : "var(--blue)", display: "grid", placeItems: "center", flex: "none" }}><I size={size * 0.52} /></span>;
}
const typeName = (g: Gear) => (g.kind === "shoe" ? "Shoes" : g.kind === "bike" ? "Cycle" : GEAR_TYPES.find((t) => t.kind === g.kind)?.name ?? "Gear");
const AMBER = { bg: "#FFF6E5", ink: "#93370D", bar: "#F79009" };

/* one card per item: what it is, then how worn it is, then the quiet details */
function GearCard({ g, onOpen }: { g: Gear; onOpen: () => void }) {
  const u = usage(g.id);
  const tracks = g.limit > 0;
  const pct = tracks ? Math.round((g.km / g.limit) * 100) : 0, near = pct >= 85;
  const uses = u.uses.slice(0, 3).join(", ");
  const meta = [`${u.sessions} ${g.kind === "bike" ? "rides" : "sessions"}`, tracks ? (g.kind === "bike" ? `${fmt(u.speed)} km/h avg` : `${fmt(u.avgKm)} km avg`) : "", u.first ? `since ${u.first.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}` : ""].filter(Boolean).join("  ·  ");
  return (
    <button type="button" onClick={onOpen} aria-label={`${g.name}${tracks ? `, ${fmt(g.km)} of ${fmt(g.limit)} km` : ""}`}
      style={{ display: "block", width: "100%", minWidth: 0, padding: 16, borderRadius: "var(--r-card)", background: "#fff", border: "1px solid var(--line)", textAlign: "left" }}>
      <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Thumb g={g} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <b style={{ display: "block", fontSize: 16, letterSpacing: "-0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{g.name}</b>
          <span className="cap" style={{ display: "block", fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{typeName(g)}{uses ? ` · ${uses}` : ""}</span>
        </span>
        <CaretRight size={16} color="var(--gray-2)" aria-hidden />
      </span>
      {tracks && (
        <>
          <span style={{ display: "flex", alignItems: "baseline", gap: 5, marginTop: 14 }}>
            {/* the same number size as every list card in the app (17px), unit beside it */}
            <b className="num" style={{ fontSize: 17, letterSpacing: 0, lineHeight: 1.2 }}>{fmt(g.km)} km</b>
            <span className="cap num" style={{ letterSpacing: 0, fontSize: 13 }}>/ {fmt(g.limit)} km</span>
            <span className="num" style={{ marginLeft: "auto", fontSize: 13.5, fontWeight: 700, color: near ? AMBER.ink : "var(--blue)" }}>{pct}%</span>
          </span>
          <span aria-hidden style={{ display: "block", height: 6, borderRadius: 3, background: "#EDF0F5", marginTop: 8, overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: `${Math.min(100, pct)}%`, borderRadius: 3, background: near ? AMBER.bar : "var(--blue)" }} /></span>
        </>
      )}
      <span className="cap num" style={{ display: "block", marginTop: tracks ? 10 : 12, paddingTop: tracks ? 0 : 12, borderTop: tracks ? "none" : "1px solid var(--line)", letterSpacing: 0, fontSize: 12.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {near ? <span style={{ color: AMBER.ink, fontWeight: 650 }}>{g.kind === "bike" ? "Service" : "Replace"} soon · </span> : null}{meta}
      </span>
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
  const rows: [string, string][] = [["Brand", g.brand ?? brand], ["Model", g.model ?? model.join(" ")], ["Used for", u.uses.length > 4 ? `${u.uses.slice(0, 4).join(", ")} and ${u.uses.length - 4} more` : u.uses.join(", ") || "Not used yet"], ["Notes", edits.notes ?? g.notes ?? "None"]];
  const act = (I: typeof PencilSimple, l: string, on: () => void, tone: "blue" | "ink" | "red") => (
    <button type="button" onClick={on} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", height: 54, padding: "0 16px", borderRadius: 14, textAlign: "left", fontSize: 15.5, fontWeight: 650,
      background: tone === "blue" ? "var(--blue-50)" : tone === "red" ? "#FEF3F2" : "#F4F6FA", color: tone === "red" ? "#B42318" : tone === "blue" ? "var(--blue)" : "var(--ink)" }}>
      <I size={21} aria-hidden /><span style={{ flex: 1 }}>{l}</span><CaretRight size={16} aria-hidden />
    </button>
  );
  return (
    <Sheet id="gear-detail" title={shown} sub={typeName(g)} onClose={onClose}>
      {/* the wear at a glance, the same way the list shows it */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "10px 0 6px", padding: 14, borderRadius: "var(--r-tile)", background: "#F4F6FA" }}>
        <Thumb g={g} size={44} muted={retiredNow} />
        <span style={{ flex: 1 }}>
          {g.limit > 0 ? <>
            <span style={{ display: "flex", alignItems: "baseline", gap: 6 }}><b className="num" style={{ fontSize: 17, letterSpacing: 0 }}>{fmt(g.km)} km</b><span className="cap num" style={{ letterSpacing: 0, fontSize: 13 }}>/ {fmt(g.limit)} km</span><b className="num" style={{ marginLeft: "auto", fontSize: 13.5, color: g.km / g.limit >= 0.85 ? AMBER.ink : "var(--blue)" }}>{Math.round((g.km / g.limit) * 100)}%</b></span>
            <span aria-hidden style={{ display: "block", height: 5, borderRadius: 3, background: "#E3E8F0", marginTop: 6, overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: `${Math.min(100, (g.km / g.limit) * 100)}%`, background: g.km / g.limit >= 0.85 ? AMBER.bar : "var(--blue)" }} /></span>
          </> : <span style={{ fontSize: 14.5 }}><b className="num">{u.sessions}</b> sessions{u.first ? ` since ${u.first.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}` : ""}</span>}
        </span>
      </div>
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
  const tabs: [Kind, string][] = [["all", "All"], ["shoes", "Shoes"], ["cycles", "Cycles"], ["others", "Others"]];
  // wear-tracked gear first, then the rest; the most worn item gets the heads-up
  const groups: [string, Gear[]][] = [["Tracked by distance", list.filter((g) => g.limit > 0)], ["Other gear", list.filter((g) => !g.limit)]];
  const worn = current.filter((g) => g.limit > 0 && g.km / g.limit >= 0.85).sort((a, b) => b.km / b.limit - a.km / a.limit)[0];
  return (
    <>
    <Page title="My gear" onBack={() => go("profile")} right={<button type="button" className="icon-btn" aria-label="Add gear" onClick={() => setAdding("pick")} style={{ border: 0, color: "var(--blue)", marginRight: -8 }}><Plus size={24} weight="bold" /></button>}>
      <div style={{ background: "var(--bg)", minHeight: "100%" }}>
        {/* the same segmented bar as the Timeline */}
        <div className="pad" style={{ paddingTop: 14, paddingBottom: 4 }}>
          <div role="tablist" aria-label="Gear type" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", padding: 3, borderRadius: 999, background: "#E9EDF4" }}>
            {tabs.map(([k, l]) => {
              const on = k === kind;
              return (
                <button key={k} type="button" role="tab" aria-selected={on} onClick={() => setKind(k)} style={{ position: "relative", height: 38, borderRadius: 999, fontSize: 13, fontWeight: on ? 650 : 550, color: on ? "#fff" : "var(--gray)", whiteSpace: "nowrap", transition: "color .2s" }}>
                  {on && <motion.span layoutId="gear-tab" aria-hidden transition={{ type: "spring", stiffness: 420, damping: 36 }} style={{ position: "absolute", inset: 0, borderRadius: 999, background: "var(--blue)", boxShadow: "0 2px 8px -2px rgba(0,84,251,0.45)" }} />}
                  <span style={{ position: "relative" }}>{l} <span className="num" style={{ opacity: 0.75 }}>{count(k)}</span></span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pad" style={{ paddingTop: 12, paddingBottom: 40, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 10 }}>
          {/* one heads-up, only when something needs replacing */}
          {worn && (
            <button type="button" onClick={() => setOpen(worn)} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: "var(--r-tile)", background: AMBER.bg, color: AMBER.ink, textAlign: "left" }}>
              <Warning size={20} weight="bold" aria-hidden style={{ flex: "none" }} />
              <span style={{ flex: 1, fontSize: 14, lineHeight: 1.4 }}><b>{worn.name}</b> is at {Math.round((worn.km / worn.limit) * 100)}% of its {fmt(worn.limit)} km. Plan a replacement soon.</span>
            </button>
          )}
          {groups.map(([title, items]) => items.length > 0 && (
            <section key={title} style={{ display: "grid", gap: 10 }} aria-label={title}>
              {kind === "all" && <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", margin: "10px 2px 0" }}><h2 className="h2">{title}</h2><span className="cap">{items.length}</span></div>}
              {items.map((g) => <GearCard key={g.id} g={g} onOpen={() => setOpen(g)} />)}
            </section>
          ))}
          {!list.length && <NotFound compact title={`No ${kind === "cycles" ? "cycles" : kind} yet`} body="Add gear with + and its use is counted from your records." />}

          {retiredList.length > 0 && (
            <section aria-label="Retired gear" style={{ marginTop: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", margin: "0 2px" }}>
                <h2 className="h2">Retired <span style={{ color: "var(--gray)", fontWeight: 500 }}>{retiredList.length}</span></h2>
                <button type="button" className="link" aria-expanded={showOld} onClick={() => setShowOld((v) => !v)}>{showOld ? "Hide" : "Show"}</button>
              </div>
              <p className="cap" style={{ margin: "4px 2px 10px", fontSize: 13, lineHeight: 1.45 }}>Kept for your history and lifetime stats. You can use any of it again.</p>
              {showOld && (
                <div style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: "var(--r-card)", padding: "0 14px" }}>
                  {retiredList.map((g, i) => (
                    <button key={g.id} type="button" onClick={() => setOpen(g)} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "12px 0", borderTop: i ? "1px solid var(--line)" : "none", textAlign: "left" }}>
                      <Thumb g={g} size={40} muted />
                      <span style={{ flex: 1, minWidth: 0 }}><b style={{ display: "block", fontSize: 15 }}>{g.name}</b><span className="cap num" style={{ letterSpacing: 0 }}>{typeName(g)}{g.limit ? ` · ${fmt(g.km)} km in total` : ""}</span></span>
                      <CaretRight size={16} color="var(--gray-2)" aria-hidden />
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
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
