import { useState } from "react";
import { AnimatePresence } from "motion/react";
import { Camera, MapPin, CaretRight, CalendarBlank, MagnifyingGlass, NavigationArrow, Crosshair, Check, X } from "@phosphor-icons/react";
import { type Route } from "../components";
import { Page } from "./entryParts";
import { GallerySheet } from "./photos";
import { useMe, saveMe } from "../me";
import { Avatar } from "./Profile";

/* Edit profile: photo, name, where you are and a short line about you. Member since is fixed. */

const POPULAR = ["Chennai, Tamil Nadu, India", "Coimbatore, Tamil Nadu, India", "Madurai, Tamil Nadu, India", "Salem, Tamil Nadu, India", "Tiruchirappalli, Tamil Nadu, India", "Bengaluru, Karnataka, India", "Hyderabad, Telangana, India", "Kochi, Kerala, India", "Mumbai, Maharashtra, India", "Pune, Maharashtra, India", "New Delhi, Delhi, India"];
const BIO_MAX = 120;

function SelectLocation({ value, recent, onPick, onBack }: { value: string; recent: string[]; onPick: (v: string) => void; onBack: () => void }) {
  const [q, setQ] = useState("");
  const t = q.trim().toLowerCase();
  const hit = (s: string) => !t || s.toLowerCase().includes(t);
  const rec = recent.filter(hit), pop = POPULAR.filter((p) => !recent.includes(p) && hit(p));
  const here = "Chennai, Tamil Nadu, India";
  const row = (p: string, i: number) => {
    const on = p === value;
    return (
      <button key={p} type="button" onClick={() => onPick(p)} aria-pressed={on}
        style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 52, padding: "0 12px", borderRadius: 12, textAlign: "left", background: on ? "var(--blue-50)" : "transparent", borderTop: i && !on ? "1px solid var(--line)" : "none" }}>
        <MapPin size={19} color={on ? "var(--blue)" : "var(--gray)"} aria-hidden /><span style={{ flex: 1, fontSize: 15 }}>{p}</span>{on && <Check size={18} weight="bold" color="var(--blue)" aria-hidden />}
      </button>
    );
  };
  return (
    <Page title="Select location" onBack={onBack}>
      <div className="pad" style={{ paddingTop: 14, paddingBottom: 40 }}>
        <div style={{ position: "relative" }}>
          <MagnifyingGlass size={18} color="var(--gray)" aria-hidden style={{ position: "absolute", left: 14, top: 15 }} />
          <input type="search" className="input" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search city or area" aria-label="Search city or area" style={{ height: 48, paddingLeft: 42 }} />
        </div>
        <button type="button" onClick={() => onPick(here)} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", padding: "16px 4px", borderBottom: "1px solid var(--line)", textAlign: "left" }}>
          <NavigationArrow size={22} weight="fill" color="var(--blue)" aria-hidden style={{ transform: "scaleX(-1)" }} />
          <span style={{ flex: 1 }}><b style={{ display: "block", fontSize: 15 }}>Use current location</b><span className="cap">{here.replace(/, India$/, "")}</span></span>
          <Crosshair size={22} color="var(--blue)" aria-hidden />
        </button>
        {q.trim() && !rec.length && !pop.length && (
          <button type="button" onClick={() => onPick(q.trim())} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 52, padding: "0 12px", textAlign: "left" }}>
            <MapPin size={19} color="var(--blue)" aria-hidden /><span style={{ flex: 1, fontSize: 15 }}>Use “{q.trim()}”</span>
          </button>
        )}
        {rec.length > 0 && <><h3 style={{ fontSize: 15, fontWeight: 700, margin: "18px 0 6px" }}>Recent</h3>{rec.map(row)}</>}
        {pop.length > 0 && <><h3 style={{ fontSize: 15, fontWeight: 700, margin: "18px 0 6px" }}>Popular</h3>{pop.map(row)}</>}
      </div>
    </Page>
  );
}

export default function EditProfile({ go }: { go: (r: Route) => void }) {
  const me = useMe();
  const [name, setName] = useState(me.name);
  const [location, setLocation] = useState(me.location);
  const [bio, setBio] = useState(me.bio);
  const [photo, setPhoto] = useState(me.photo);
  const [pick, setPick] = useState(false);
  const [gallery, setGallery] = useState(false);
  const [tried, setTried] = useState(false);
  const recent = [...new Set([me.location, "Chennai, Tamil Nadu, India", "Yercaud, Tamil Nadu, India"].filter(Boolean))];
  const bad = !name.trim();
  const save = () => { setTried(true); if (bad) return; saveMe({ name: name.trim(), location, bio: bio.trim(), photo }); go("profile"); };
  const label = (t: string, opt?: boolean) => <span style={{ display: "block", fontSize: 14.5, fontWeight: 650, margin: "18px 0 8px" }}>{t}{opt && <span className="cap" style={{ fontWeight: 500, marginLeft: 6 }}>Optional</span>}</span>;
  return (
    <>
    <Page title="Edit profile" onBack={() => go("profile")} footer={<button type="button" className="btn btn-blue" style={{ width: "100%" }} onClick={save}>Save changes</button>}>
      <div className="pad" style={{ paddingTop: 22, paddingBottom: 20 }}>
        <div style={{ display: "grid", justifyItems: "center" }}>
          <button type="button" onClick={() => setGallery(true)} aria-label="Change photo" style={{ position: "relative" }}>
            <Avatar name={name || me.name} photo={photo} size={112} />
            <span style={{ position: "absolute", right: 0, bottom: 4, width: 36, height: 36, borderRadius: "50%", background: "#fff", color: "var(--blue)", display: "grid", placeItems: "center", boxShadow: "0 2px 8px rgba(11,18,32,0.2)" }}><Camera size={19} weight="bold" /></span>
          </button>
          <div style={{ display: "flex", gap: 16, marginTop: 10 }}>
            <button type="button" className="link" onClick={() => setGallery(true)}>Change photo</button>
            {photo && <button type="button" className="link" style={{ color: "var(--gray)" }} onClick={() => setPhoto(undefined)}><X size={13} weight="bold" />Remove</button>}
          </div>
        </div>

        <label htmlFor="ep-name">{label("Full name")}</label>
        <input id="ep-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="name" aria-invalid={tried && bad} aria-describedby={tried && bad ? "ep-name-err" : undefined} style={{ height: 50 }} />
        {tried && bad && <p id="ep-name-err" role="alert" style={{ color: "#B42318", fontSize: 13.5, marginTop: 6 }}>Enter your name so friends can find you.</p>}

        {label("Location", true)}
        <button type="button" onClick={() => setPick(true)} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", height: 50, padding: "0 14px", borderRadius: 14, border: "1px solid var(--line)", background: "#fff", textAlign: "left" }}>
          <MapPin size={19} color="var(--blue)" aria-hidden /><span style={{ flex: 1, fontSize: 15, color: location ? "var(--ink)" : "var(--gray)" }}>{location || "Add your city"}</span><CaretRight size={16} color="var(--gray)" aria-hidden />
        </button>

        <label htmlFor="ep-bio">{label("Personal bio", true)}</label>
        <div style={{ position: "relative" }}>
          <textarea id="ep-bio" className="input" value={bio} onChange={(e) => setBio(e.target.value.slice(0, BIO_MAX))} rows={3} placeholder="A line about you, like Keep moving." aria-describedby="ep-bio-count" style={{ height: "auto", padding: "12px 14px 26px", resize: "none", lineHeight: 1.45 }} />
          <span id="ep-bio-count" className="cap num" style={{ position: "absolute", right: 12, bottom: 8 }}>{bio.length} / {BIO_MAX}</span>
        </div>

        <div style={{ display: "flex", gap: 12, marginTop: 18, padding: "14px", borderRadius: 14, background: "#F4F6FA" }}>
          <CalendarBlank size={20} color="var(--gray)" aria-hidden style={{ flex: "none", marginTop: 1 }} />
          <span><b style={{ display: "block", fontSize: 14.5, fontWeight: 600 }}>Member since {me.since}</b><span className="cap" style={{ fontSize: 13 }}>Set when you joined. It can't be changed.</span></span>
        </div>
      </div>
    </Page>
    <AnimatePresence>
      {pick && <SelectLocation key="loc" value={location} recent={recent} onPick={(v) => { setLocation(v); setPick(false); }} onBack={() => setPick(false)} />}
      {gallery && <GallerySheet key="gal" have={photo ? [photo] : []} max={1} title="Profile photo" onAdd={(s) => setPhoto(s[0])} onClose={() => setGallery(false)} />}
    </AnimatePresence>
    </>
  );
}
