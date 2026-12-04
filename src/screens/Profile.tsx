import { motion } from "motion/react";
import { Gear, Ruler, Watch, ShieldCheck, Bell, SignOut, CaretRight, CheckCircle } from "@phosphor-icons/react";
import { StatusBar, type Route } from "../components";
import { athlete, consistency } from "../data";
import { goalPhoto, type Profile as P } from "./Onboarding";
import { homeStyles, cardSkin, grainUrl, onWhitePage, type HomeStyle } from "../homeStyle";

const mix = [
  { name: "Run", pct: 58, color: "var(--blue)" },
  { name: "Cycling", pct: 19, color: "#5c8dff" },
  { name: "Swimming", pct: 10, color: "#9dbaff" },
  { name: "Yoga", pct: 8, color: "#c9d8ff" },
  { name: "Other", pct: 5, color: "#e4e8ef" },
];
const months = [["Aug", 0], ["Sep", 35], ["Oct", 70]] as const;
const dot = (v: number) => (v === 3 ? "var(--green)" : v === 2 ? "var(--blue)" : v === 1 ? "#9dbaff" : "#e4e8ef");

/* A tiny Home: the page behind, the dark goal card on it, and a few lines standing in for what follows */
function HomeThumb({ look }: { look: HomeStyle }) {
  const skin = cardSkin[look];
  const photo = goalPhoto("run");
  const page = onWhitePage(look) ? "#fff" : "linear-gradient(180deg, #0A47EC 0%, #1A5BFF 40%, #A9C6FF 72%, #fff 92%)";
  return (
    <span aria-hidden style={{ display: "block", height: 112, borderRadius: 12, background: page, padding: "14px 7px 0", overflow: "hidden", border: "1px solid var(--line)" }}>
      <span style={{ position: "relative", display: "block", height: 62, borderRadius: 8, overflow: "hidden", isolation: "isolate", background: skin.base }}>
        {skin.photo && <img src={photo.src} alt="" style={{ position: "absolute", inset: 0, zIndex: skin.photoBlend ? -1 : -2, width: "100%", height: "100%", objectFit: "cover", objectPosition: photo.pos, filter: skin.photoFilter, mixBlendMode: skin.photoBlend?.mode, opacity: skin.photoBlend?.opacity ?? 1 }} />}
        <span style={{ position: "absolute", inset: 0, zIndex: skin.photoBlend ? -2 : -1, background: skin.overlay }} />
        {skin.grain && <span style={{ position: "absolute", inset: 0, zIndex: -1, backgroundImage: grainUrl, opacity: 0.05, mixBlendMode: "overlay" }} />}
        {skin.blobs?.map((b, i) => <span key={i} style={{ position: "absolute", zIndex: -1, width: b.w / 3.5, height: b.h / 3.5, left: b.left !== undefined ? b.left / 3.5 : undefined, right: b.right !== undefined ? b.right / 3.5 : undefined, top: b.top !== undefined ? b.top / 3.5 : undefined, bottom: b.bottom !== undefined ? b.bottom / 3.5 : undefined, borderRadius: "50%", background: b.color, opacity: b.opacity, filter: "blur(12px)" }} />)}
        <span style={{ position: "absolute", left: 7, top: 8, width: 26, height: 7, borderRadius: 2, background: "rgba(255,255,255,0.92)" }} />
        <span style={{ position: "absolute", left: 7, top: 19, width: 40, height: 3, borderRadius: 2, background: "rgba(255,255,255,0.55)" }} />
        <svg viewBox="0 0 60 20" style={{ position: "absolute", left: 7, right: 7, bottom: 7, width: "calc(100% - 14px)", height: 18 }}><path d="M0 18 C 20 17, 40 12, 60 2" fill="none" stroke="#fff" strokeWidth="1.6" strokeDasharray="0 3.4" strokeLinecap="round" /></svg>
      </span>
      <span style={{ display: "block", height: 4, width: "60%", marginTop: 8, borderRadius: 2, background: "#d5dbe6" }} />
      <span style={{ display: "block", height: 14, marginTop: 6, borderRadius: 4, background: "#fff", border: "1px solid var(--line)" }} />
    </span>
  );
}

export default function Profile({ go, profile, homeStyle = "blue", onHomeStyle }: { go: (r: Route) => void; profile: P | null; homeStyle?: HomeStyle; onHomeStyle?: (s: HomeStyle) => void }) {
  const active = consistency.filter(Boolean).length;
  const settings = [
    { I: Ruler, l: "Units", v: "Kilometres" },
    { I: Watch, l: "Connected devices", v: "Garmin Forerunner 265" },
    { I: ShieldCheck, l: "Privacy", v: "Followers only" },
    { I: Bell, l: "Reminders", v: "Mon, Wed, Fri, Sat" },
  ];
  return (
    <div className="body">
      <StatusBar />
      <header className="pad top" style={{ display: "flex", justifyContent: "flex-end" }}>
        <button className="icon-btn" aria-label="Settings"><Gear size={20} /></button>
      </header>
      <div className="pad" style={{ paddingBottom: 120 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 4 }}>
          <span style={{ width: 72, height: 72, borderRadius: "50%", background: "var(--blue)", color: "#fff", display: "grid", placeItems: "center", fontSize: 26, fontWeight: 600 }}>KR</span>
          <div>
            <h1 className="title" style={{ fontSize: 22 }}>{athlete.first} {athlete.last}</h1>
            <p className="meta" style={{ marginTop: 4 }}>{athlete.city}, on Ennoo since {athlete.since}</p>
          </div>
        </div>
        {(profile ? profile.motto : "Consistency beats intensity.") && <p style={{ marginTop: 16, fontSize: 15, paddingLeft: 12, borderLeft: "2px solid var(--blue)" }}>{profile ? profile.motto : "Consistency beats intensity."}</p>}

        <div className="card" style={{ marginTop: 22, padding: 18, display: "grid", gridTemplateColumns: "repeat(3,1fr)" }}>
          {[["214", "activities"], ["2,318", "km"], ["196 h", "moving"]].map(([v, l], i) => (
            <div key={l} style={{ paddingLeft: i ? 14 : 0, borderLeft: i ? "1px solid var(--line)" : "none" }}>
              <p className="num" style={{ fontSize: 22, fontWeight: 600 }}>{v}</p>
              <p className="cap">{l}, all time</p>
            </div>
          ))}
        </div>

        <div className="sec"><h2 className="h2">What you do</h2><span className="cap">Last 12 months</span></div>
        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: "flex", height: 12, borderRadius: 6, overflow: "hidden", gap: 2 }}>
            {mix.map((m, i) => (
              <motion.span key={m.name} initial={{ flexGrow: 0 }} animate={{ flexGrow: m.pct }} transition={{ delay: 0.1 + i * 0.06, duration: 0.8, ease: [0.16, 1, 0.3, 1] }} style={{ flexBasis: 0, background: m.color }} />
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", rowGap: 10, marginTop: 16 }}>
            {mix.map((m) => (
              <span key={m.name} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: m.color }} />{m.name}
                <span className="num" style={{ color: "var(--gray)", marginLeft: "auto", marginRight: 16, letterSpacing: 0 }}>{m.pct}%</span>
              </span>
            ))}
          </div>
        </div>

        <div className="sec"><h2 className="h2">Consistency</h2><span className="cap">{active} active days in 13 weeks</span></div>
        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)" }}>
            {months.map(([m, start]) => (
              <div key={m}>
                <p className="cap" style={{ marginBottom: 10 }}>{m}</p>
                <div style={{ display: "grid", gridAutoFlow: "column", gridTemplateRows: "repeat(7, 8px)", gridAutoColumns: "8px", gap: 7 }}>
                  {consistency.slice(start, start + 35).map((v, i) => <span key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: dot(v) }} />)}
                </div>
              </div>
            ))}
          </div>
          <div className="cap" style={{ display: "flex", gap: 16, marginTop: 16 }}>
            {([["Light", 1], ["Solid", 2], ["Key session", 3]] as const).map(([l, v]) => (
              <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: dot(v) }} />{l}</span>
            ))}
          </div>
        </div>

        {/* Home style: how the Home page and its goal card look. Every style keeps the goal card dark for readable text. */}
        <div className="sec"><h2 className="h2" id="home-style">Home style</h2><button className="link" onClick={() => go("home")}>Open Home</button></div>
        <div role="radiogroup" aria-labelledby="home-style" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
          {homeStyles.map((h) => {
            const on = h.id === homeStyle;
            return (
              <button key={h.id} role="radio" aria-checked={on} onClick={() => onHomeStyle?.(h.id)} className="card"
                style={{ position: "relative", padding: 8, textAlign: "left", borderColor: on ? "var(--blue)" : "var(--line)", boxShadow: on ? "0 0 0 1px var(--blue)" : "none", transition: "border-color .2s, box-shadow .2s" }}>
                <HomeThumb look={h.id} />
                <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8, padding: "0 2px" }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{h.name}</span>
                  {on && <CheckCircle size={18} weight="fill" color="var(--blue)" />}
                </span>
                <span className="cap" style={{ display: "block", padding: "2px 2px 2px", fontSize: 11.5, lineHeight: 1.35 }}>{h.note}</span>
              </button>
            );
          })}
        </div>

        <div className="sec"><h2 className="h2">Settings</h2></div>
        <div className="card" style={{ padding: "4px 18px" }}>
          {settings.map(({ I, l, v }, i) => (
            <button key={l} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", textAlign: "left", padding: "15px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
              <I size={20} color="var(--gray)" />
              <span style={{ flex: 1, fontSize: 15 }}>{l}</span>
              <span className="cap" style={{ fontSize: 13 }}>{v}</span>
              <CaretRight size={15} color="var(--gray-2)" />
            </button>
          ))}
        </div>
        <button className="btn btn-soft" style={{ width: "100%", marginTop: 16 }} onClick={() => go("welcome")}><SignOut size={18} />Sign out</button>
      </div>
    </div>
  );
}
