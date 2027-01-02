import { useRef, useState } from "react";
import { motion } from "motion/react";
import { toPng } from "html-to-image";
import { X, Check, DownloadSimple, ShareNetwork } from "@phosphor-icons/react";
import { Wordmark, type Route } from "../components";
import { byId, goal as primary } from "../data";
import { goalPhoto } from "./Onboarding";
import { Page } from "./entryParts";
import { useMe } from "../me";

/*
  Goal milestones and completion: one journey card that fills as you go (25, 50, 75, 100%),
  in three styles and three sizes, a small celebration when a milestone is reached,
  and a page to pick a style and format, then save or share the image.
*/

export type Journey = {
  id: string; activity: string; title: string; label: string; unit: string; target?: number; current: number;
  points: { at: number; date: string }[]; // start and each quarter reached, oldest first
  stats?: [string, string][]; photo?: string;
};
export const STAGE: Record<number, [string, string]> = {
  25: ["Milestone reached", "The journey has begun."],
  50: ["Milestone reached", "Look how far I've come."],
  75: ["Milestone reached", "Closer than ever."],
  100: ["Goal achieved", "I made it."],
};
const n = (v: number) => v.toLocaleString("en-IN", { maximumFractionDigits: 1 });
const sd = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
export const reached = (j: Journey) => [25, 50, 75, 100].filter((p) => j.target ? (j.current / j.target) * 100 >= p : p === 100);
export const valueAt = (j: Journey, pct: number) => (j.target ? `${n((j.target * pct) / 100)} ${j.unit}` : pct === 100 ? j.title : `${pct}%`);

/* the primary goal's journey, with each quarter dated from its monthly totals */
export function primaryJourney(): Journey {
  const year = new Date().getFullYear();
  const pts: { at: number; date: string }[] = [{ at: 0, date: `${year}-01-05` }];
  [25, 50, 75, 100].forEach((p) => {
    const mark = (primary.target * p) / 100;
    const m = primary.history.findIndex((v) => v >= mark);
    if (m < 0) return;
    const before = m ? primary.history[m - 1] : 0, frac = (mark - before) / (primary.history[m] - before);
    const day = Math.max(1, Math.round(frac * 28));
    pts.push({ at: p, date: `${year}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}` });
  });
  return { id: "primary", activity: primary.activity, title: primary.title, label: `My ${n(primary.target)} ${primary.unit} ${byId(primary.activity).name.toLowerCase()}ning journey`.replace("runing", "running").replace("rideing", "riding"), unit: primary.unit, target: primary.target, current: primary.current, points: pts };
}

/* ---------- the card ---------- */
export type Look = "signature" | "white" | "photo";
export type Format = "post" | "story" | "square";
export const FORMATS: [Format, string, string, number][] = [["post", "Post", "1080 × 1350", 1350 / 1080], ["story", "Story", "1080 × 1920", 1920 / 1080], ["square", "Square", "1080 × 1080", 1]];
const W = 270;

/* a smooth climb from bottom left to top right with a node each quarter; solid up to pct, dotted after */
function Path({ j, pct, w, h, ink, faint, glow }: { j: Journey; pct: number; w: number; h: number; ink: string; faint: string; glow: string }) {
  const P = [0, 1, 2, 3, 4].map((i) => ({ x: 8 + (i / 4) * (w - 22), y: h - 10 - Math.pow(i / 4, 0.85) * (h - 34) }));
  const seg = (a: { x: number; y: number }, b: { x: number; y: number }) => `C${a.x + (b.x - a.x) * 0.5} ${a.y} ${a.x + (b.x - a.x) * 0.5} ${b.y} ${b.x} ${b.y}`;
  const k = pct / 25;
  const full = Math.floor(k), part = k - full;
  const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const tip = full >= 4 ? P[4] : lerp(P[full], P[full + 1], part);
  let solid = `M${P[0].x} ${P[0].y}`;
  for (let i = 1; i <= Math.min(full, 4); i++) solid += seg(P[i - 1], P[i]);
  if (full < 4 && part > 0) solid += ` L${tip.x} ${tip.y}`;
  let rest = `M${tip.x} ${tip.y}`;
  for (let i = full + 1; i <= 4; i++) rest += ` L${P[i].x} ${P[i].y}`;
  const label = (i: number) => {
    const p = j.points.find((x) => x.at === i * 25);
    const v = i === 0 ? "Start" : j.target ? `${n((j.target * i) / 4)} ${j.unit}` : i === 4 ? "Finish" : "";
    return { v, d: p ? sd(p.date) : "" };
  };
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", overflow: "visible" }} aria-hidden>
      <defs><filter id={`gl-${glow}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter></defs>
      {full < 4 && <path d={rest} fill="none" stroke={faint} strokeWidth="2" strokeDasharray="1 5" strokeLinecap="round" />}
      <path d={solid} fill="none" stroke={glow} strokeWidth="6" opacity="0.35" filter={`url(#gl-${glow})`} />
      <path d={solid} fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
      {P.map((p, i) => {
        const on = i * 25 <= pct, L = label(i), now = i === full && i * 25 === pct;
        return (
          <g key={i}>
            {now && <circle cx={p.x} cy={p.y} r="9" fill={ink} opacity="0.25" />}
            <circle cx={p.x} cy={p.y} r={now ? 5.5 : 4} fill={on ? ink : "transparent"} stroke={on ? ink : faint} strokeWidth="2" />
            {i === 4 && pct >= 100 && <path d={`M${p.x} ${p.y - 6} v-20 l12 5 l-12 5`} fill={ink} stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />}
            {(on || i === 4) && (L.v || L.d) && <text x={i === 4 ? p.x - 9 : p.x + 9} y={i === 4 ? p.y + 14 : p.y + 3} fontSize="9.5" fontWeight="700" fill={on ? ink : faint} textAnchor={i === 4 ? "end" : "start"}>{L.v}</text>}
            {L.d && on && <text x={i === 4 ? p.x - 9 : p.x + 9} y={i === 4 ? p.y + 25 : p.y + 14} fontSize="8.5" fill={faint} textAnchor={i === 4 ? "end" : "start"}>{L.d}</text>}
          </g>
        );
      })}
    </svg>
  );
}

export function JourneyCard({ j, pct, look, format, name, exporting }: { j: Journey; pct: number; look: Look; format: Format; name: string; exporting?: boolean }) {
  const A = byId(j.activity);
  const H = Math.round(W * FORMATS.find((f) => f[0] === format)![3]);
  const [eyebrow, tag] = STAGE[pct];
  const dark = look !== "white";
  const ink = dark ? "#fff" : "#0B1220", sub = dark ? "rgba(255,255,255,0.78)" : "#475467";
  const photo = j.photo ?? goalPhoto(j.activity).src;
  const bg = look === "signature" ? "linear-gradient(160deg, #1D5BFF 0%, #0A2FA0 55%, #061657 100%)" : look === "white" ? "#fff" : "#0B1220";
  // the room left for the line in each size (card height less the text above and below it)
  const pathH = format === "story" ? (pct === 100 && j.stats ? 212 : 272) : format === "post" ? 118 : 78;
  const big = valueAt(j, pct);
  return (
    <div style={{ position: "relative", width: W, height: H, overflow: "hidden", borderRadius: exporting ? 0 : 20, background: bg, color: ink, boxShadow: !exporting && look === "white" ? "inset 0 0 0 1px #E4E7EC" : "none", fontFamily: "inherit" }}>
      {look === "photo" && <><img src={photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: goalPhoto(j.activity).pos }} /><span style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(5,10,25,0.45) 0%, rgba(5,10,25,0) 30%, rgba(5,10,25,0.15) 50%, rgba(5,10,25,0.88) 100%)" }} /></>}
      {look === "signature" && <span aria-hidden style={{ position: "absolute", right: -70, top: -70, width: 230, height: 230, borderRadius: "50%", background: "radial-gradient(circle, rgba(124,170,255,0.5) 0%, rgba(124,170,255,0) 70%)" }} />}
      <div style={{ position: "absolute", left: 18, right: 18, top: 18, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Wordmark width={62} color={dark ? "#fff" : "#0054FB"} />
        <A.Icon size={22} color={dark ? "#fff" : "#0054FB"} />
      </div>
      {look === "photo" ? (
        <div style={{ position: "absolute", left: 18, right: 18, bottom: 18 }}>
          <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: "0.08em", opacity: 0.85 }}>{eyebrow.toUpperCase()}</div>
          <div style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.1, marginTop: 2 }}>{big}</div>
          <div style={{ fontSize: 12, color: sub, marginTop: 2 }}>{j.label}</div>
          <div style={{ fontSize: 12, fontWeight: 700, marginTop: 12 }}>{pct}% completed · {tag}</div>
          <div style={{ fontSize: 10.5, color: sub, marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.25)" }}>{name} · My goal. My effort. My journey.</div>
        </div>
      ) : (
        /* stacked top to bottom, so the line takes exactly the room that is left */
        <div style={{ position: "absolute", inset: "52px 18px 16px", display: "flex", flexDirection: "column" }}>
          <div>
            <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: "0.08em", color: dark ? "rgba(255,255,255,0.8)" : "#0054FB" }}>{eyebrow.toUpperCase()}</div>
            <div style={{ fontSize: format === "square" ? 28 : 32, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.1, marginTop: 2 }}>{big}</div>
            <div style={{ fontSize: 11.5, color: sub, marginTop: 2 }}>{j.label}</div>
          </div>
          <div style={{ flex: 1, minHeight: 0, margin: "8px -4px 6px" }}>
            <Path j={j} pct={pct} w={W - 28} h={pathH} ink={dark ? "#fff" : "#0054FB"} faint={dark ? "rgba(255,255,255,0.55)" : "#98A2B3"} glow={dark ? "#9CC0FF" : "#7FA6FF"} />
          </div>
          {pct === 100 && j.stats && format === "story" && (
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${j.stats.length}, 1fr)`, textAlign: "center", padding: "10px 0", marginBottom: 10, borderTop: `1px solid ${dark ? "rgba(255,255,255,0.22)" : "#E4E7EC"}`, borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.22)" : "#E4E7EC"}` }}>
              {j.stats.map(([v, l]) => <div key={l}><div style={{ fontSize: 17, fontWeight: 800 }}>{v}</div><div style={{ fontSize: 10, color: sub }}>{l}</div></div>)}
            </div>
          )}
          <div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{pct}% completed</div>
            {format !== "square" && <div style={{ fontSize: 12, color: sub, marginTop: 1 }}>{tag}</div>}
            <div style={{ fontSize: 10.5, color: sub, marginTop: 8, paddingTop: 8, borderTop: `1px solid ${dark ? "rgba(255,255,255,0.22)" : "#E4E7EC"}` }}>{name} · My goal. My effort. My journey.</div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- save and share an image of a card ---------- */
async function cardImage(node: HTMLElement) { return toPng(node, { pixelRatio: 1080 / W, cacheBust: true }); }
export async function saveCard(node: HTMLElement, file: string) { const a = document.createElement("a"); a.href = await cardImage(node); a.download = file; a.click(); }
export async function shareCard(node: HTMLElement, file: string, title: string) {
  const f = new File([await (await fetch(await cardImage(node))).blob()], file, { type: "image/png" });
  if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title }); return; }
  await saveCard(node, file);
}

/* ---------- where the share page was opened from, and for which card ---------- */
let at: { j: Journey; pct: number; back: Route } = { j: primaryJourney(), pct: 50, back: "home" };
export const openCelebrate = (j: Journey, pct: number, back: Route) => { at = { j, pct, back }; };

/* ---------- the share page: preview, style, format, save or share ---------- */
export default function CelebratePage({ go }: { go: (r: Route) => void }) {
  const me = useMe();
  const [{ j, pct, back }] = useState(at);
  const [look, setLook] = useState<Look>("signature");
  const [format, setFormat] = useState<Format>("post");
  const [note, setNote] = useState("");
  const out = useRef<HTMLDivElement>(null);
  const file = `ennoo-${j.id}-${pct}.png`;
  const tell = (t: string) => { setNote(t); setTimeout(() => setNote(""), 1800); };
  const ratio = FORMATS.find((f) => f[0] === format)![3];
  const previewW = format === "story" ? 190 : 230, scale = previewW / W;
  const looks: [Look, string][] = [["signature", "Ennoo signature"], ["white", "Minimal white"], ["photo", "Your photo"]];
  return (
    <Page title={pct === 100 ? "Share your achievement" : "Share your milestone"} onBack={() => go(back)}
      footer={
        <>
          <p role="status" style={{ minHeight: 18, textAlign: "center", fontSize: 13, fontWeight: 600, color: "var(--blue)", marginBottom: 6 }}>{note}</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <button type="button" className="btn btn-soft" onClick={async () => { await saveCard(out.current!, file); tell("Card saved"); }}><DownloadSimple size={18} />Save card</button>
            <button type="button" className="btn btn-blue" onClick={() => shareCard(out.current!, file, j.title).catch(() => {})}><ShareNetwork size={18} />Share card</button>
          </div>
        </>
      }>
      <div style={{ background: "var(--bg)", minHeight: "100%", padding: "18px 20px 20px" }}>
        <div style={{ display: "grid", placeItems: "center", height: Math.round(W * 1920 / 1080 * (190 / W)) + 8 }}>
          <motion.div key={`${look}-${format}`} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }}
            style={{ width: previewW, height: Math.round(previewW * ratio), borderRadius: 20 * scale + 4, overflow: "hidden", boxShadow: "0 18px 40px -18px rgba(0,44,138,0.45)" }}>
            <div style={{ width: W, transform: `scale(${scale})`, transformOrigin: "0 0" }}><JourneyCard j={j} pct={pct} look={look} format={format} name={me.name} /></div>
          </motion.div>
        </div>

        <h2 className="h2" style={{ marginTop: 20 }}>Choose your style</h2>
        <div role="radiogroup" aria-label="Style" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginTop: 10 }}>
          {looks.map(([l, t]) => {
            const on = l === look, tw = 92, s = tw / W;
            return (
              <button key={l} type="button" role="radio" aria-checked={on} onClick={() => setLook(l)} style={{ display: "grid", justifyItems: "center", gap: 6 }}>
                <span style={{ position: "relative", width: tw, height: Math.round(tw * 1350 / 1080), borderRadius: 12, overflow: "hidden", boxShadow: on ? "0 0 0 2.5px var(--blue)" : "0 0 0 1px var(--line)" }}>
                  <span style={{ position: "absolute", left: 0, top: 0, width: W, transform: `scale(${s})`, transformOrigin: "0 0", pointerEvents: "none" }}><JourneyCard j={j} pct={pct} look={l} format="post" name={me.name} /></span>
                  {on && <span style={{ position: "absolute", right: 5, top: 5, width: 20, height: 20, borderRadius: "50%", background: "var(--blue)", color: "#fff", display: "grid", placeItems: "center", boxShadow: "0 0 0 2px #fff" }}><Check size={12} weight="bold" /></span>}
                </span>
                <span style={{ fontSize: 12.5, fontWeight: on ? 650 : 500, color: on ? "var(--blue)" : "var(--ink)" }}>{t}</span>
              </button>
            );
          })}
        </div>

        <h2 className="h2" style={{ marginTop: 22 }}>Choose format</h2>
        <div role="radiogroup" aria-label="Format" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginTop: 10 }}>
          {FORMATS.map(([f, l, size, r]) => {
            const on = f === format;
            return (
              <button key={f} type="button" role="radio" aria-checked={on} onClick={() => setFormat(f)}
                style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 10px", borderRadius: "var(--r-tile)", background: on ? "var(--blue-50)" : "#fff", boxShadow: on ? "inset 0 0 0 1.5px var(--blue)" : "inset 0 0 0 1px var(--line)", textAlign: "left" }}>
                <span aria-hidden style={{ width: 14, height: Math.round(14 * r), maxHeight: 24, borderRadius: 3, border: `1.6px solid ${on ? "var(--blue)" : "var(--gray)"}`, flex: "none" }} />
                <span><b style={{ display: "block", fontSize: 13.5, color: on ? "var(--blue)" : "var(--ink)" }}>{l}</b><span className="cap num" style={{ fontSize: 10.5, letterSpacing: 0 }}>{size}</span></span>
              </button>
            );
          })}
        </div>
      </div>
      {/* the chosen card at full size, off screen, for the image */}
      <div aria-hidden style={{ position: "fixed", left: -10000, top: 0 }}><div ref={out} style={{ width: W }}><JourneyCard j={j} pct={pct} look={look} format={format} name={me.name} exporting /></div></div>
    </Page>
  );
}

/* ---------- the moment a milestone is reached ---------- */
const CHEER: Record<number, string> = { 25: "A great start", 50: "Halfway there", 75: "Almost there", 100: "You did it" };
export function MilestoneModal({ j, pct, onClose, onShare }: { j: Journey; pct: number; onClose: () => void; onShare: () => void }) {
  const me = useMe();
  const out = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState(false);
  const first = me.name.split(" ")[0];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0, zIndex: 40, display: "grid", placeItems: "center", padding: 20, background: "rgba(11,18,32,0.5)" }}>
      <motion.div role="dialog" aria-modal="true" aria-label={`${CHEER[pct]}, ${first}`} initial={{ y: 30, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 28 }}
        style={{ position: "relative", width: "100%", padding: "26px 20px 18px", borderRadius: 24, background: "#fff", textAlign: "center", boxShadow: "0 30px 60px -20px rgba(0,20,80,0.5)" }}>
        <button type="button" aria-label="Close" onClick={onClose} style={{ position: "absolute", right: 10, top: 10, width: 36, height: 36, borderRadius: "50%", display: "grid", placeItems: "center", color: "var(--gray)" }}><X size={18} weight="bold" /></button>
        {/* a check with a short burst of rays */}
        <div style={{ position: "relative", width: 96, height: 96, margin: "0 auto" }} aria-hidden>
          {Array.from({ length: 10 }, (_, i) => (
            <motion.span key={i} initial={{ opacity: 0, scaleY: 0 }} animate={{ opacity: [0, 1, 0.9], scaleY: 1 }} transition={{ delay: 0.15 + i * 0.03, duration: 0.4 }}
              style={{ position: "absolute", left: 46, top: 0, width: 4, height: 12, borderRadius: 2, background: "#3B74FF", transformOrigin: "2px 48px", rotate: i * 36 }} />
          ))}
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 16, delay: 0.05 }}
            style={{ position: "absolute", inset: 20, borderRadius: "50%", background: "linear-gradient(150deg, #2A6BFF, #0040C1)", display: "grid", placeItems: "center", boxShadow: "0 8px 20px -6px rgba(0,64,193,0.6)" }}>
            <Check size={30} weight="bold" color="#fff" />
          </motion.span>
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.2, marginTop: 10 }}>{CHEER[pct]}, {first}!</h2>
        <p className="meta" style={{ fontSize: 14, marginTop: 4 }}>{STAGE[pct][1].replace("I've", "you've").replace("I made", "You made")}</p>
        <p className="num" style={{ fontSize: 34, fontWeight: 800, color: "var(--blue)", letterSpacing: "-0.02em", marginTop: 12 }}>{valueAt(j, pct)}</p>
        <p className="cap" style={{ fontSize: 13 }}>of your {j.label.replace(/^My /, "")} goal</p>
        <div aria-hidden style={{ height: 8, borderRadius: 4, background: "#E3E9F4", margin: "14px 4px 0", overflow: "hidden" }}>
          <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ delay: 0.3, duration: 0.8, ease: [0.16, 1, 0.3, 1] }} style={{ height: "100%", borderRadius: 4, background: "var(--blue)" }} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 18 }}>
          <button type="button" className="btn btn-soft" style={{ height: 46, fontSize: 14.5, padding: 0 }} onClick={async () => { await saveCard(out.current!, `ennoo-${j.id}-${pct}.png`); setSaved(true); }}><DownloadSimple size={17} />{saved ? "Saved" : "Save card"}</button>
          <button type="button" className="btn btn-blue" style={{ height: 46, fontSize: 14.5, padding: 0 }} onClick={onShare}><ShareNetwork size={17} />Share card</button>
        </div>
        <button type="button" className="link" style={{ marginTop: 14 }} onClick={onClose}>Continue your journey</button>
        <div aria-hidden style={{ position: "fixed", left: -10000, top: 0 }}><div ref={out} style={{ width: W }}><JourneyCard j={j} pct={pct} look="signature" format="post" name={me.name} exporting /></div></div>
      </motion.div>
    </motion.div>
  );
}
