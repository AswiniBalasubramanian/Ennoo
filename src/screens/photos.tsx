// Photos: a phone-gallery picker, per-photo actions and a reorder row. Shared by Add activity and Add gear.
import { useEffect, useRef, useState } from "react";
import { motion, Reorder, useDragControls } from "motion/react";
import { Check, Star, Trash, DotsThree, DotsSixVertical, ArrowsDownUp } from "@phosphor-icons/react";
import { Sheet } from "../sheet";

/* ---------- Photos: a phone-gallery picker, per-photo actions and a reorder page ---------- */
export type Media = { id: string; src: string };
const GALLERY = ["/img/run-sq.jpg", "/img/w/run.webp", "/img/dawn.jpg", "/img/w/trail.webp", "/img/hike.jpg", "/img/w/race.webp", "/img/ride-sq.jpg", "/img/swim-sq.jpg", "/img/yoga.jpg", "/img/w/stairs.webp", "/img/w/hike.webp", "/img/stairs.jpg"];

/* title / sub: wording for a single picture, such as a goal photo */
export function GallerySheet({ have, onAdd, onClose, max, title, sub }: { have: string[]; onAdd: (srcs: string[]) => void; onClose: () => void; max?: number; title?: string; sub?: string }) {
  const room = max ? Math.max(0, max - have.length) : Infinity; // photos that can still be added
  const [picked, setPicked] = useState<string[]>([]);
  const file = useRef<HTMLInputElement>(null);
  const toggle = (s: string) => setPicked((p) => (p.includes(s) ? p.filter((x) => x !== s) : p.length < room ? [...p, s] : p));
  return (
    <Sheet id="gallery" title={title ?? "Add photos or videos"} sub={sub ?? (max ? `Pick up to ${max} photos, in the order you want them.${have.length ? ` ${room} more can be added.` : ""}` : "Pick from your recent photos, in the order you want them.")} onClose={onClose}>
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
        {max === 1 ? (picked.length ? "Use this photo" : "Select a photo") : picked.length ? `Add ${picked.length} photo${picked.length > 1 ? "s" : ""}` : "Select photos"}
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

/* Long press: hold a photo for half a second to open its menu. A short tap still does the tap action,
   moving the finger cancels it, and the click that follows a long press is swallowed. */
export function useLongPress(ms = 450) {
  const timer = useRef<number | null>(null);
  const fired = useRef(false);
  const start = useRef<[number, number]>([0, 0]);
  const cancel = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  return (onLong: () => void, onTap?: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      fired.current = false; start.current = [e.clientX, e.clientY]; cancel();
      timer.current = window.setTimeout(() => { fired.current = true; navigator.vibrate?.(12); onLong(); }, ms);
    },
    onPointerMove: (e: React.PointerEvent) => { if (Math.hypot(e.clientX - start.current[0], e.clientY - start.current[1]) > 8) cancel(); },
    onPointerUp: cancel, onPointerLeave: cancel, onPointerCancel: cancel,
    onContextMenu: (e: React.MouseEvent) => { e.preventDefault(); if (!fired.current) { cancel(); fired.current = true; onLong(); } },
    onClick: () => { if (fired.current) { fired.current = false; return; } onTap?.(); },
    style: { WebkitTouchCallout: "none", userSelect: "none", touchAction: "manipulation" } as React.CSSProperties,
  });
}

/* The menu a long press opens: the photo lifts out of the page, with its actions right under it */
export function PhotoMenu({ src, isHighlight, canReorder, onHighlight, onReorder, onDelete, onClose }: {
  src: string; isHighlight: boolean; canReorder: boolean; onHighlight: () => void; onReorder: () => void; onDelete: () => void; onClose: () => void;
}) {
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const row = (Icon: typeof Star, t: string, on: () => void, danger?: boolean, top?: boolean) => (
    <button type="button" role="menuitem" onClick={() => { on(); onClose(); }}
      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", height: 48, padding: "0 16px", textAlign: "left", fontSize: 15, fontWeight: 500,
        color: danger ? "#d92d20" : "var(--ink)", borderTop: top ? "none" : "1px solid var(--line)" }}>
      {t}<Icon size={20} weight={danger ? "regular" : "duotone"} />
    </button>
  );
  const items: [typeof Star, string, () => void, boolean?][] = [];
  if (!isHighlight) items.push([Star, "Set as highlight", onHighlight]);
  if (canReorder) items.push([ArrowsDownUp, "Reorder photos", onReorder]);
  items.push([Trash, "Delete photo", onDelete, true]);
  return (
    <motion.div key="photo-menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
      onClick={onClose} style={{ position: "absolute", inset: 0, zIndex: 40, display: "grid", placeItems: "center", alignContent: "center", gap: 12, padding: "0 32px",
        background: "rgba(11,18,32,0.45)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}>
      <motion.img src={src} alt="" initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} transition={{ type: "spring", stiffness: 420, damping: 30 }}
        style={{ width: "100%", maxHeight: 300, objectFit: "cover", borderRadius: 20, boxShadow: "0 24px 48px -20px rgba(0,0,0,0.6)" }} />
      <motion.div role="menu" aria-label="Photo actions" onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: -6, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.2, delay: 0.04 }}
        style={{ justifySelf: "start", width: 230, borderRadius: 16, overflow: "hidden", background: "rgba(255,255,255,0.96)", boxShadow: "0 18px 40px -16px rgba(0,0,0,0.45)" }}>
        {items.map(([I, t, on, d], i) => <div key={t}>{row(I, t, on, d, i === 0)}</div>)}
      </motion.div>
      <p style={{ fontSize: 12.5, color: "rgba(255,255,255,0.8)" }}>Tap anywhere to close</p>
    </motion.div>
  );
}
