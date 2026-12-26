import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { CheckCircle, Check, DownloadSimple, Copy, ShareNetwork, MapPin, Timer, Mountains, Path } from "@phosphor-icons/react";
import { SportIcon, Wordmark } from "../components";
import { Sheet } from "../sheet";
import { byId } from "../data";
import { goalPhoto } from "./Onboarding";
import type { Rec } from "../browse";

/*
  Share Activity: six cards to post a record with, each drawn at 240 × 320 and saved at 1080 × 1440.
  The person picks which numbers go on it; Save, Copy and Share hand over a real image.
*/

const W = 240, H = 320;
type Tpl = "photo" | "summary" | "route" | "detail" | "minimal" | "clear";
const TPLS: [Tpl, string][] = [["photo", "Photo + metrics"], ["summary", "Activity summary"], ["route", "Route map"], ["detail", "Detailed metrics"], ["minimal", "Minimal"], ["clear", "Transparent"]];
type Show = { distance: boolean; duration: boolean; elev: boolean; location: boolean };

export const clock = (min: number) => { const h = Math.floor(min / 60), m = min % 60, s = (min * 37) % 60; return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`; };
export const whenLong = (d: Date) => `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} at ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
const fmt = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

/* the numbers on a card, in the order they matter */
function numbers(r: Rec, show: Show) {
  const all: { k: keyof Show | "kg" | "skips"; v: string; l: string; Icon: typeof Path }[] = [];
  if (r.kg) all.push({ k: "kg", v: `${fmt(r.kg)} kg`, l: "Weight", Icon: Path });
  if (r.km && show.distance) all.push({ k: "distance", v: `${fmt(r.km)} km`, l: "Distance", Icon: Path });
  if (r.skips) all.push({ k: "skips", v: fmt(r.skips), l: "Skips", Icon: Path });
  if (show.duration && !r.kg) all.push({ k: "duration", v: clock(r.min), l: "Duration", Icon: Timer });
  if (r.elev > 0 && show.elev) all.push({ k: "elev", v: `${fmt(r.elev)} m`, l: "Elev. gain", Icon: Mountains });
  return all;
}

function Card({ t, r, show, exporting }: { t: Tpl; r: Rec; show: Show; exporting?: boolean }) {
  const A = byId(r.activity);
  const nums = numbers(r, show), [big, ...rest] = nums;
  const photo = r.photos[0] ?? goalPhoto(r.activity).src;
  const date = r.date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const where = show.location && r.place !== "Home" ? r.place : "";
  const base = { position: "relative", width: W, height: H, overflow: "hidden", borderRadius: exporting ? 0 : 18, fontFamily: "inherit", color: "#fff" } as const;
  const line = (parts: string[]) => parts.filter(Boolean).join("  |  ");
  const foot = (c = "rgba(255,255,255,0.85)") => (
    <div style={{ fontSize: 9.5, lineHeight: 1.5, color: c }}>
      {where && <div style={{ display: "flex", alignItems: "center", gap: 3 }}><MapPin size={10} weight="fill" />{where}</div>}
      <div>{date}</div>
    </div>
  );
  if (t === "photo") return (
    <div style={base}>
      <img src={photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(5,10,25,0.35) 0%, rgba(5,10,25,0) 30%, rgba(5,10,25,0.1) 50%, rgba(5,10,25,0.82) 100%)" }} />
      <Wordmark width={70} color="#fff" style={{ position: "absolute", left: 16, top: 16 }} />
      <div style={{ position: "absolute", left: 16, right: 16, bottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 600 }}><A.Icon size={13} color="#fff" />{r.title}</div>
        {big && <div style={{ fontSize: 36, fontWeight: 800, fontStyle: "italic", letterSpacing: "-0.02em", lineHeight: 1.1 }}>{big.v}</div>}
        <div style={{ fontSize: 12.5, fontWeight: 700, margin: "2px 0 8px" }}>{line(rest.map((x) => x.v))}</div>
        {foot()}
      </div>
    </div>
  );
  if (t === "summary") return (
    <div style={{ ...base, background: "linear-gradient(160deg, #1D5BFF 0%, #0040C1 100%)" }}>
      <svg viewBox="0 0 240 320" width={W} height={H} style={{ position: "absolute", inset: 0 }} aria-hidden>
        <path d="M0 150 C 60 120, 120 190, 240 130 L240 320 L0 320Z" fill="rgba(255,255,255,0.08)" />
        <path d="M0 175 C 70 150, 140 210, 240 165 L240 320 L0 320Z" fill="rgba(255,255,255,0.07)" />
      </svg>
      <Wordmark width={70} color="#fff" style={{ position: "absolute", left: 16, top: 16 }} />
      <div style={{ position: "absolute", top: 56, left: 0, right: 0, display: "grid", justifyItems: "center" }}><A.Icon size={66} color="#fff" weight="regular" /></div>
      <div style={{ position: "absolute", top: 140, left: 16, right: 16, textAlign: "center", fontSize: 15, fontWeight: 700, lineHeight: 1.25 }}>{r.title}</div>
      <div style={{ position: "absolute", left: 14, right: 14, top: 196, borderTop: "1px solid rgba(255,255,255,0.25)", paddingTop: 12, display: "grid", gridTemplateColumns: `repeat(${Math.max(nums.length, 1)}, 1fr)`, textAlign: "center" }}>
        {nums.map((x) => <div key={x.l}><div style={{ fontSize: 15, fontWeight: 800 }}>{x.v}</div><div style={{ fontSize: 9, opacity: 0.8 }}>{x.l}</div></div>)}
      </div>
      <div style={{ position: "absolute", left: 14, right: 14, bottom: 16, textAlign: "center", fontSize: 9.5, opacity: 0.9 }}>{line([date, where])}</div>
    </div>
  );
  if (t === "route") return (
    <div style={{ ...base, background: "#DCEBD6" }}>
      <svg viewBox="0 0 240 320" width={W} height={H} style={{ position: "absolute", inset: 0 }} aria-hidden>
        <path d="M-10 60 C 60 80, 120 30, 250 70" stroke="#fff" strokeWidth="7" fill="none" />
        <path d="M30 -10 C 50 90, 20 160, 70 330" stroke="#fff" strokeWidth="5" fill="none" />
        <path d="M150 -10 C 170 100, 230 150, 200 330" stroke="#fff" strokeWidth="5" fill="none" />
        <ellipse cx="190" cy="230" rx="60" ry="40" fill="#C6E0BD" />
        <ellipse cx="60" cy="120" rx="40" ry="26" fill="#C6E0BD" />
        <path d="M60 200 C 90 190, 120 180, 150 150 S 210 90, 205 60 S 180 40, 175 52" stroke="#0054FB" strokeWidth="5" fill="none" strokeLinecap="round" />
        <circle cx="60" cy="200" r="6" fill="#fff" stroke="#0054FB" strokeWidth="3" /><circle cx="175" cy="52" r="6" fill="#0054FB" stroke="#fff" strokeWidth="2.5" />
      </svg>
      <Wordmark width={70} color="#0B1220" style={{ position: "absolute", left: 16, top: 16 }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "40px 14px 14px", background: "linear-gradient(180deg, rgba(11,18,32,0) 0%, rgba(11,18,32,0.88) 40%)" }}>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.max(nums.length, 1)}, 1fr)`, marginBottom: 8 }}>
          {nums.map((x) => <div key={x.l}><div style={{ fontSize: 14, fontWeight: 800 }}>{x.v}</div><div style={{ fontSize: 9, opacity: 0.8 }}>{x.l}</div></div>)}
        </div>
        {foot()}
      </div>
    </div>
  );
  if (t === "detail") return (
    <div style={base}>
      <img src={photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
      <div style={{ position: "absolute", inset: 0, background: "rgba(8,14,28,0.62)" }} />
      <Wordmark width={64} color="#fff" style={{ position: "absolute", left: 16, top: 16 }} />
      <div style={{ position: "absolute", left: 22, top: 58, bottom: 70, width: 1.5, background: "rgba(255,255,255,0.5)" }} />
      <div style={{ position: "absolute", left: 38, top: 58, display: "grid", gap: 14 }}>
        {nums.map((x, i) => (
          <div key={x.l} style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {i === 0 ? <A.Icon size={22} color="#fff" /> : <x.Icon size={22} color="#fff" />}
            <div><div style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.1 }}>{x.v}</div><div style={{ fontSize: 9.5, opacity: 0.8 }}>{x.l}</div></div>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 16, right: 16, bottom: 14 }}>{foot()}</div>
    </div>
  );
  if (t === "minimal") return (
    <div style={{ ...base, background: "#fff", color: "#0B1220", border: exporting ? "none" : "1px solid #E4E7EC" }}>
      <svg viewBox="0 0 240 320" width={W} height={H} style={{ position: "absolute", inset: 0 }} aria-hidden>
        {[0, 1, 2, 3, 4, 5].map((k) => <ellipse key={k} cx="200" cy="40" rx={40 + k * 30} ry={26 + k * 22} fill="none" stroke="#EEF2F8" strokeWidth="1.2" />)}
        <path d="M0 300 C 70 300, 120 290, 160 260 S 220 210, 240 205" fill="none" stroke="#0054FB" strokeWidth="2.5" />
      </svg>
      <Wordmark width={64} color="#0054FB" style={{ position: "absolute", left: 18, top: 18 }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 118, textAlign: "center" }}>
        {big && <div style={{ fontSize: 38, fontWeight: 800, fontStyle: "italic", letterSpacing: "-0.02em" }}>{big.v}</div>}
        <div style={{ fontSize: 13, fontWeight: 700, color: "#344054", marginTop: 2 }}>{line(rest.map((x) => x.v))}</div>
      </div>
    </div>
  );
  // transparent: shown on a checkerboard here, saved with no background
  return (
    <div style={{ ...base, background: exporting ? "transparent" : "repeating-conic-gradient(#9AA1AE 0 25%, #7D8593 0 50%) 0 0 / 20px 20px" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 104, textAlign: "center", textShadow: "0 1px 6px rgba(0,0,0,0.35)" }}>
        {big && <div style={{ fontSize: 38, fontWeight: 800, fontStyle: "italic", letterSpacing: "-0.02em" }}>{big.v}</div>}
        <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>{line(rest.map((x) => x.v))}</div>
        <Wordmark width={66} color="#fff" style={{ marginTop: 22 }} />
      </div>
    </div>
  );
}

export function ShareSheet({ r, onClose }: { r: Rec; onClose: () => void }) {
  const [tpl, setTpl] = useState<Tpl>("photo");
  const [show, setShow] = useState<Show>({ distance: true, duration: true, elev: true, location: false });
  const [note, setNote] = useState("");
  const out = useRef<HTMLDivElement>(null);
  const A = byId(r.activity);
  const opts = ([["distance", "Distance", !!r.km], ["duration", "Duration", !r.kg], ["elev", "Elev. gain", r.elev > 0], ["location", "Location", true]] as const).filter(([, , ok]) => ok);
  const tell = (t: string) => { setNote(t); setTimeout(() => setNote(""), 1800); };
  const image = async () => toPng(out.current!, { pixelRatio: 4.5, cacheBust: true });
  const file = async () => new File([await (await fetch(await image())).blob()], `ennoo-${r.id}.png`, { type: "image/png" });
  const save = async () => { const a = document.createElement("a"); a.href = await image(); a.download = `ennoo-${r.id}.png`; a.click(); tell("Image saved"); };
  const copy = async () => {
    try { await navigator.clipboard.write([new ClipboardItem({ "image/png": (await file()) })]); tell("Image copied"); }
    catch { tell("Copying images isn't supported here. Use Save image."); }
  };
  const share = async () => {
    try {
      const f = await file();
      if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: r.title }); return; }
      await save();
    } catch { /* closed the share sheet */ }
  };
  const tile = 96, scale = tile / W;
  return (
    <Sheet id="share-activity" title="Share activity" onClose={onClose} expandable
      head={
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 12 }}>
          <span style={{ width: 44, height: 44, borderRadius: 12, background: "var(--blue-50)", display: "grid", placeItems: "center", flex: "none" }}><SportIcon Icon={A.Icon} size={24} /></span>
          <span style={{ minWidth: 0 }}>
            <b style={{ display: "block", fontSize: 15.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.title}</b>
            <span className="cap">{whenLong(r.date)}</span>
          </span>
        </div>
      }>
      <div role="radiogroup" aria-label="Card style" style={{ display: "grid", gridTemplateColumns: `repeat(3, ${tile}px)`, justifyContent: "space-between", rowGap: 14, marginTop: 14 }}>
        {TPLS.map(([t, l]) => {
          const on = t === tpl;
          return (
            <button key={t} type="button" role="radio" aria-checked={on} onClick={() => setTpl(t)} style={{ display: "grid", gap: 6, justifyItems: "center" }}>
              <span style={{ position: "relative", width: tile, height: H * scale, borderRadius: 12, padding: 0, boxShadow: on ? "0 0 0 2.5px var(--blue)" : "0 0 0 1px var(--line)", overflow: "hidden" }}>
                <span style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${scale})`, transformOrigin: "0 0", pointerEvents: "none" }}><Card t={t} r={r} show={show} /></span>
                {on && <CheckCircle size={20} weight="fill" color="var(--blue)" style={{ position: "absolute", right: 5, top: 5, background: "#fff", borderRadius: "50%" }} />}
              </span>
              <span style={{ fontSize: 12, fontWeight: on ? 650 : 500, color: on ? "var(--blue)" : "var(--ink)", textAlign: "center", lineHeight: 1.2 }}>{l}</span>
            </button>
          );
        })}
      </div>

      <div style={{ marginTop: 18, padding: "12px 12px 10px", borderRadius: 16, border: "1px solid var(--line)" }}>
        <p style={{ fontSize: 14, fontWeight: 650, marginBottom: 8 }}>Include in share</p>
        <div role="group" aria-label="Include in share" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {opts.map(([k, l]) => {
            const on = show[k];
            return (
              <button key={k} type="button" role="checkbox" aria-checked={on} onClick={() => setShow((s) => ({ ...s, [k]: !s[k] }))}
                style={{ height: 36, padding: "0 12px 0 8px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13.5, fontWeight: 550, background: on ? "var(--blue-50)" : "#F4F6FA" }}>
                <span aria-hidden style={{ width: 20, height: 20, borderRadius: 6, display: "grid", placeItems: "center", background: on ? "var(--blue)" : "#fff", border: on ? "none" : "1.5px solid #C3C9D4", color: "#fff" }}>{on && <Check size={12} weight="bold" />}</span>{l}
              </button>
            );
          })}
        </div>
      </div>

      <p role="status" style={{ minHeight: 20, textAlign: "center", fontSize: 13, color: "var(--blue)", fontWeight: 600, marginTop: 8 }}>{note}</p>
      <div style={{ position: "sticky", bottom: -28, display: "grid", gridTemplateColumns: "1fr 1fr 1.2fr", gap: 8, padding: "6px 0 22px", background: "#fff" }}>
        <button type="button" className="btn btn-soft" style={{ padding: 0, fontSize: 14 }} onClick={save}><DownloadSimple size={18} />Save</button>
        <button type="button" className="btn btn-soft" style={{ padding: 0, fontSize: 14 }} onClick={copy}><Copy size={18} />Copy</button>
        <button type="button" className="btn btn-blue" style={{ padding: 0, fontSize: 14 }} onClick={share}><ShareNetwork size={18} />Share</button>
      </div>

      {/* the card at full size, off screen, for the saved image */}
      <div aria-hidden style={{ position: "fixed", left: -10000, top: 0 }}>
        <div ref={out} style={{ width: W, height: H }}><Card t={tpl} r={r} show={show} exporting /></div>
      </div>
    </Sheet>
  );
}
