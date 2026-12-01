// Photos: a phone-gallery picker, per-photo actions and a reorder row. Shared by Add activity and Add gear.
import { useRef, useState } from "react";
import { Reorder, useDragControls } from "motion/react";
import { Check, Star, Trash, DotsThree, DotsSixVertical } from "@phosphor-icons/react";
import { Sheet } from "../sheet";

/* ---------- Photos: a phone-gallery picker, per-photo actions and a reorder page ---------- */
export type Media = { id: string; src: string };
const GALLERY = ["/img/run-sq.jpg", "/img/w/run.webp", "/img/dawn.jpg", "/img/w/trail.webp", "/img/hike.jpg", "/img/w/race.webp", "/img/ride-sq.jpg", "/img/swim-sq.jpg", "/img/yoga.jpg", "/img/w/stairs.webp", "/img/w/hike.webp", "/img/stairs.jpg"];

export function GallerySheet({ have, onAdd, onClose, max }: { have: string[]; onAdd: (srcs: string[]) => void; onClose: () => void; max?: number }) {
  const room = max ? Math.max(0, max - have.length) : Infinity; // photos that can still be added
  const [picked, setPicked] = useState<string[]>([]);
  const file = useRef<HTMLInputElement>(null);
  const toggle = (s: string) => setPicked((p) => (p.includes(s) ? p.filter((x) => x !== s) : p.length < room ? [...p, s] : p));
  return (
    <Sheet id="gallery" title="Add photos or videos" sub={max ? `Pick up to ${max} photos, in the order you want them.${have.length ? ` ${room} more can be added.` : ""}` : "Pick from your recent photos, in the order you want them."} onClose={onClose}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4, marginTop: 14, borderRadius: 16, overflow: "hidden" }}>
        {GALLERY.map((s) => {
          const n = picked.indexOf(s), added = have.includes(s), full = n < 0 && picked.length >= room;
          return (
            <button key={s} type="button" disabled={added || full} aria-pressed={n >= 0} aria-label={added ? "Already added" : n >= 0 ? `Photo ${n + 1} selected` : "Select photo"} onClick={() => toggle(s)}
              style={{ position: "relative", aspectRatio: "1", padding: 0, overflow: "hidden", opacity: added || full ? 0.4 : 1 }}>
              <img src={s} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", transform: n >= 0 ? "scale(0.9)" : "none", borderRadius: n >= 0 ? 10 : 0, transition: "transform .2s var(--ease), border-radius .2s" }} />
              <span aria-hidden className="num" style={{ position: "absolute", top: 6, right: 6, width: 24, height: 24, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 700,
                background: n >= 0 ? "var(--blue)" : "rgba(11,18,32,0.25)", border: "2px solid #fff", color: "#fff" }}>{n >= 0 ? n + 1 : added ? <Check size={11} weight="bold" /> : ""}</span>
            </button>
          );
        })}
      </div>
      <input ref={file} type="file" accept="image/*,video/*" multiple hidden
        onChange={(e) => { const f = [...(e.target.files ?? [])].slice(0, room).map((x) => URL.createObjectURL(x)); if (f.length) { onAdd(f); onClose(); } }} />
      <button type="button" className="link" style={{ marginTop: 14 }} onClick={() => file.current?.click()}>Browse all files</button>
      <button type="button" className="btn btn-blue" disabled={!picked.length} style={{ width: "100%", marginTop: 14 }} onClick={() => { onAdd(picked); onClose(); }}>
        {picked.length ? `Add ${picked.length} photo${picked.length > 1 ? "s" : ""}` : "Select photos"}
      </button>
    </Sheet>
  );
}

export function MediaActions({ isHighlight, onHighlight, onDelete, onClose }: { isHighlight: boolean; onHighlight: () => void; onDelete: () => void; onClose: () => void }) {
  const opt = (Icon: typeof Star, t: string, on: () => void, danger?: boolean) => (
    <button type="button" onClick={() => { on(); onClose(); }} style={{ display: "flex", alignItems: "center", gap: 16, width: "100%", height: 56, textAlign: "left", fontSize: 16, fontWeight: 500, color: danger ? "#d92d20" : "var(--ink)" }}>
      <Icon size={24} weight={danger ? "regular" : "duotone"} />{t}
    </button>
  );
  return (
    <Sheet id="media-actions" title="Photo" onClose={onClose}>
      <div style={{ marginTop: 6 }}>
        {!isHighlight && opt(Star, "Set as highlight", onHighlight)}
        {opt(Trash, "Delete", onDelete, true)}
      </div>
    </Sheet>
  );
}

export const HighlightTag = () => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, height: 22, padding: "0 8px", borderRadius: 11, background: "var(--blue)", color: "#fff", fontSize: 11, fontWeight: 600 }}>
    <Star size={11} weight="fill" aria-hidden />Highlight
  </span>
);

export function ReorderRow({ m, highlight, onMore }: { m: Media; highlight: boolean; onMore: () => void }) {
  const drag = useDragControls();
  return (
    <Reorder.Item value={m} dragListener={false} dragControls={drag}
      style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 0", borderBottom: "1px solid var(--line)", background: "#fff", listStyle: "none", position: "relative" }}
      whileDrag={{ scale: 1.02, boxShadow: "0 18px 36px -18px rgba(11,18,32,0.45)", borderRadius: 16 }}>
      <img src={m.src} alt="" draggable={false} style={{ width: 76, height: 100, borderRadius: 12, objectFit: "cover", flex: "none" }} />
      <span style={{ flex: 1, display: "grid", gap: 8, justifyItems: "start" }}>
        {highlight && <HighlightTag />}
        <button type="button" aria-label="Photo options" onClick={onMore} className="icon-btn" style={{ border: 0, width: 36, height: 36, marginLeft: -8 }}><DotsThree size={24} weight="bold" /></button>
      </span>
      <button type="button" aria-label="Drag to reorder" onPointerDown={(e) => drag.start(e)}
        style={{ width: 44, height: 56, display: "grid", placeItems: "center", color: "var(--gray)", touchAction: "none", cursor: "grab" }}>
        <DotsSixVertical size={26} weight="bold" />
      </button>
    </Reorder.Item>
  );
}
