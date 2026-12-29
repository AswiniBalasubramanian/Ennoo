import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CaretDown, Paperclip, X, Play, CheckCircle, Lightbulb, Bug, Heart } from "@phosphor-icons/react";
import { type Route } from "../components";
import { Page } from "./entryParts";
import { useMe } from "../me";

/* Help and feedback: answers to the common questions, and a way to tell us anything, with photos or a video. */

const FAQ: [string, string][] = [
  ["How do I log an activity I already did?", "Tap + at the bottom, then Manual activity. Pick the sport, the day and your numbers; photos and notes are optional."],
  ["How is my gear distance counted?", "Every record you tag with a piece of gear adds its distance. Shoes and bikes warn you when they near the limit you set."],
  ["Can I change or delete a record?", "Open the record from Timeline or Search, then use edit or delete at the top of the page."],
  ["How do I share a card of my activity?", "In Timeline, tap the share icon on any record. Pick a card style and choose what to show, then save or share it."],
];
type Kind = "idea" | "problem" | "praise";
const KINDS: [Kind, string, typeof Bug][] = [["idea", "Idea", Lightbulb], ["problem", "Problem", Bug], ["praise", "Praise", Heart]];
type File_ = { id: string; url: string; video: boolean; name: string };
const MAX = 3;

export default function Help({ go }: { go: (r: Route) => void }) {
  const me = useMe();
  const [open, setOpen] = useState<number | null>(0);
  const [kind, setKind] = useState<Kind>("idea");
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File_[]>([]);
  const [sent, setSent] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  // free the previews when the page closes
  useEffect(() => () => files.forEach((f) => URL.revokeObjectURL(f.url)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const add = (list: FileList | null) => {
    if (!list) return;
    const next = [...list].slice(0, MAX - files.length).map((f, i) => ({ id: `${Date.now()}-${i}`, url: URL.createObjectURL(f), video: f.type.startsWith("video"), name: f.name }));
    setFiles((v) => [...v, ...next]);
  };
  const ok = text.trim().length > 0 || files.length > 0;
  const send = () => { if (ok) setSent(true); };
  const reset = () => { setSent(false); setText(""); setFiles([]); setKind("idea"); };
  const placeholder = kind === "problem" ? "What happened, and what did you expect instead?" : kind === "praise" ? "What do you like about Ennoo?" : "What would make Ennoo better for you?";

  return (
    <Page title="Help and feedback" onBack={() => go("profile")}>
      <div style={{ background: "var(--bg)", minHeight: "100%" }}>
        <div className="pad" style={{ paddingTop: 6, paddingBottom: 40 }}>
          <div className="sec" style={{ marginTop: 18 }}><h2 className="h2">Common questions</h2></div>
          <div style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: "var(--r-card)", padding: "0 16px" }}>
            {FAQ.map(([q, a], i) => (
              <div key={q} style={{ borderTop: i ? "1px solid var(--line)" : "none" }}>
                <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 54, padding: "12px 0", textAlign: "left" }}>
                  <span style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>{q}</span>
                  <CaretDown size={16} weight="bold" color="var(--gray)" aria-hidden style={{ transform: open === i ? "rotate(180deg)" : "none", transition: "transform .2s" }} />
                </button>
                <AnimatePresence initial={false}>
                  {open === i && <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="meta" style={{ overflow: "hidden", fontSize: 14, lineHeight: 1.5 }}><span style={{ display: "block", paddingBottom: 14 }}>{a}</span></motion.p>}
                </AnimatePresence>
              </div>
            ))}
          </div>

          <div className="sec"><h2 className="h2">Send feedback</h2><span className="cap">We read every note</span></div>
          {sent ? (
            <div role="status" style={{ display: "grid", justifyItems: "center", textAlign: "center", padding: "26px 18px", background: "#fff", border: "1px solid var(--line)", borderRadius: "var(--r-card)" }}>
              <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 22 }}><CheckCircle size={48} weight="fill" color="#12B76A" /></motion.span>
              <b style={{ fontSize: 17, marginTop: 10 }}>Thanks, {me.name.split(" ")[0]}</b>
              <p className="meta" style={{ marginTop: 4, lineHeight: 1.5 }}>Your {kind === "problem" ? "report" : kind === "praise" ? "note" : "idea"} reached the Ennoo team.</p>
              <button type="button" className="btn btn-soft" style={{ marginTop: 16, padding: "0 22px" }} onClick={reset}>Send another</button>
            </div>
          ) : (
            <div style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: "var(--r-card)", padding: 16 }}>
              <div role="radiogroup" aria-label="Kind of feedback" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                {KINDS.map(([k, l, I]) => {
                  const on = k === kind;
                  return <button key={k} type="button" role="radio" aria-checked={on} onClick={() => setKind(k)} style={{ height: 40, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, fontSize: 14, fontWeight: on ? 650 : 550, background: on ? "var(--blue)" : "#fff", color: on ? "#fff" : "var(--ink)", border: `1px solid ${on ? "var(--blue)" : "var(--line)"}` }}><I size={16} weight={on ? "fill" : "regular"} />{l}</button>;
                })}
              </div>
              <label htmlFor="fb-text" style={{ display: "block", fontSize: 14, fontWeight: 650, margin: "16px 0 8px" }}>Your message</label>
              <textarea id="fb-text" className="input" rows={4} value={text} onChange={(e) => setText(e.target.value.slice(0, 1000))} placeholder={placeholder} style={{ height: "auto", padding: 12, resize: "none", lineHeight: 1.45 }} />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                {files.map((f) => (
                  <span key={f.id} style={{ position: "relative", width: 72, height: 72, borderRadius: 12, overflow: "hidden", background: "#0B1220" }}>
                    {f.video ? <video src={f.url} muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <img src={f.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                    {f.video && <Play size={18} weight="fill" color="#fff" aria-hidden style={{ position: "absolute", left: 27, top: 27 }} />}
                    <button type="button" aria-label={`Remove ${f.name}`} onClick={() => { URL.revokeObjectURL(f.url); setFiles((v) => v.filter((x) => x.id !== f.id)); }} style={{ position: "absolute", right: 4, top: 4, width: 22, height: 22, borderRadius: "50%", background: "rgba(11,18,32,0.7)", color: "#fff", display: "grid", placeItems: "center" }}><X size={12} weight="bold" /></button>
                  </span>
                ))}
                {files.length < MAX && (
                  <button type="button" onClick={() => input.current?.click()} style={{ height: 72, minWidth: 72, padding: "0 14px", borderRadius: 12, border: "1.5px dashed #8DB4FF", background: "var(--blue-50)", color: "var(--blue)", display: "grid", placeItems: "center", alignContent: "center", gap: 2, fontSize: 12.5, fontWeight: 600 }}>
                    <Paperclip size={20} />{files.length ? "Add more" : "Photo or video"}
                  </button>
                )}
                <input ref={input} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
              </div>
              <p className="cap" style={{ marginTop: 8 }}>Up to {MAX} photos or videos. A screen recording helps us see a problem.</p>
              <button type="button" className="btn btn-blue" style={{ width: "100%", marginTop: 16 }} disabled={!ok} onClick={send}>Send feedback</button>
            </div>
          )}
        </div>
      </div>
    </Page>
  );
}
