import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DownloadSimple, Check, FireSimple, ShareNetwork, CaretLeft, CaretRight, CalendarBlank, MapPin, Target, ArrowLeft, Copy } from "@phosphor-icons/react";
import { Sheet } from "../sheet";
import { byId } from "../data";
import { Wordmark, SportIcon, StatusBar } from "../components";
import { planFor, usePlans, type Plan } from "../plans";

/* Discipline tracker. Any activity in a week (Mon to Sun) keeps the streak alive.
   The month is drawn as one SVG so the same picture can be shared or saved as an image:
   on its own in the sheet, and framed on near-black with the wordmark for the shared image. */

const DAY = 864e5;
const BLUE = "#0054FB", INK = "#0B1220";
const FONT = "Inter Variable, Inter, system-ui, -apple-system, Segoe UI, sans-serif";
const SPORTS = ["run", "yoga", "cycle", "run", "swim", "stairs", "run", "weights"];
const STREAK_START = new Date(2026, 4, 11); // a Monday: the streak has run every week since

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const mondayOf = (d: Date) => { const m = startOfDay(d); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; };
const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();

/* Sample history, stable from day to day: roughly every other day has a session, every
   Wednesday always does (so no week is empty), and today's is the tempo run on Home. */
function logFor(d: Date, today: Date, fresh?: boolean): string[] | undefined {
  if (fresh || startOfDay(d) > startOfDay(today) || d < STREAK_START) return undefined;
  if (sameDay(d, today)) return ["run"];
  const n = Math.floor(startOfDay(d).getTime() / DAY);
  const h = Math.imul(n + 7, 2654435761) >>> 0;
  if (h % 10 >= 5 && d.getDay() !== 3) return undefined;
  const first = SPORTS[(h >>> 4) % SPORTS.length];
  return h % 10 === 0 ? [first, SPORTS[(h >>> 8) % SPORTS.length]] : [first];
}
// a planned session on a day still ahead: what the person scheduled, or the sample week
const plannedFor = (d: Date, today: Date, fresh?: boolean) => startOfDay(d) > startOfDay(today) && !!planFor(d, today, fresh);

function streakWeeks(today: Date, fresh?: boolean) {
  if (fresh) return 0;
  return Math.floor((mondayOf(today).getTime() - STREAK_START.getTime()) / (7 * DAY)) + 1;
}

type Cell = { date: Date; inMonth: boolean };
function monthRows(month: Date): Cell[][] {
  const y = month.getFullYear(), m = month.getMonth();
  const last = new Date(y, m + 1, 0);
  const d = mondayOf(new Date(y, m, 1));
  const rows: Cell[][] = [];
  while (d <= last) {
    const row: Cell[] = [];
    for (let i = 0; i < 7; i++) { row.push({ date: new Date(d), inMonth: d.getMonth() === m }); d.setDate(d.getDate() + 1); }
    rows.push(row);
  }
  return rows;
}

const W = 360, PADX = 22, COL = 40, R = 15, TOP = 198, ROWH = 50, STREAK_X = PADX + COL * 7 + 30;
const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

/* The month card. variant "sheet" sits flat on the sheet (the Share button is HTML above it);
   "share" is a bordered card with the Ennoo mark, used inside the framed share image. */
function MonthArt({ today, month: shown = today, fresh, variant, x, y, width, onPlan }: { today: Date; month?: Date; fresh?: boolean; variant: "sheet" | "share"; x?: number; y?: number; width?: number | string; onPlan?: (p: Plan) => void }) {
  const rows = monthRows(shown);
  const H = TOP + rows.length * ROWH + (variant === "share" ? 4 : 0);
  const cx = (i: number) => PADX + COL * i + COL / 2;
  const cy = (r: number) => TOP + r * ROWH;
  const currentRow = rows.findIndex((row) => row.some((c) => sameDay(c.date, today)));
  const hasLog = (row: Cell[]) => row.some((c) => logFor(c.date, today, fresh));
  const streak = streakWeeks(today, fresh);
  const monthCount = rows.flat().filter((c) => c.inMonth).reduce((n, c) => n + (logFor(c.date, today, fresh)?.length ?? 0), 0);
  const month = shown.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const prevKept = currentRow > 0 && hasLog(rows[currentRow - 1]);
  const pillTop = prevKept ? cy(currentRow - 1) - 16 : TOP - 34;

  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={variant === "sheet" ? `0 62 ${W} ${H - 62}` : `0 0 ${W} ${H}`} x={x} y={y} width={width ?? "100%"} height={width && typeof width === "number" ? (width * H) / W : undefined}
      role="img" aria-label={`${month}: ${streak} week streak, ${monthCount} activities this month`} style={{ display: "block" }}>
      <defs>
        <linearGradient id="dc-flame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2FD4EC" /><stop offset="1" stopColor={BLUE} /></linearGradient>
      </defs>
      {variant === "share" && <rect x="0.5" y="0.5" width={W - 1} height={H - 1} rx="26" fill="#fff" />}

      <g fontFamily={FONT} fill={INK}>
        {variant === "share" && <text x={PADX} y="48" fontSize="21" fontWeight="700" letterSpacing="-0.3">{month}</text>}
        <text x={PADX} y="92" fontSize="12.5" fill="#667085">Your streak</text>
        <text x={PADX} y="117" fontSize="21" fontWeight="700">{streak} {streak === 1 ? "week" : "weeks"}</text>
        <text x={PADX + 132} y="92" fontSize="12.5" fill="#667085">Activities this month</text>
        <text x={PADX + 132} y="117" fontSize="21" fontWeight="700">{monthCount}</text>
        {LETTERS.map((d, i) => <text key={i} x={cx(i)} y={TOP - 36} fontSize="12.5" textAnchor="middle" fill="#667085">{d}</text>)}
      </g>
      {variant === "share" && <svg x={W - PADX - 56} y="34" width="56" height={(56 * 241.81) / 1920}><Wordmark width={56} color="#000" /></svg>}

      {/* streak column: a check for each kept week, a tinted pill carrying the flame on this week */}
      {currentRow >= 0 && <rect x={STREAK_X - 17} y={pillTop} width="34" height={cy(currentRow) + 22 - pillTop} rx="17" fill="#E3ECFF" />}
      {rows.map((row, r) => {
        const yy = cy(r);
        if (r === currentRow) return (
          <g key={r}>
            {prevKept && <g><circle cx={STREAK_X} cy={cy(r - 1)} r="10" fill={BLUE} /><g transform={`translate(${STREAK_X - 6} ${cy(r - 1) - 6})`}><Check size={12} weight="bold" color="#fff" /></g></g>}
            <g transform={`translate(${STREAK_X - 20} ${yy - 24})`}><FireSimple size={40} weight="fill" color={BLUE} /></g>
            <text x={STREAK_X} y={yy + 9} fontFamily={FONT} fontSize={streak > 99 ? 9.5 : 11.5} fontWeight="700" textAnchor="middle" fill="#fff">{streak}</text>
          </g>
        );
        if (r === currentRow - 1 && prevKept) return null;
        if (mondayOf(row[0].date) < mondayOf(today) && hasLog(row)) return (
          <g key={r}><circle cx={STREAK_X} cy={yy} r="10" fill="#667085" /><g transform={`translate(${STREAK_X - 6} ${yy - 6})`}><Check size={12} weight="bold" color="#fff" /></g></g>
        );
        return <circle key={r} cx={STREAK_X} cy={yy} r="10" fill="none" stroke="#D0D5DD" strokeWidth="1.5" />;
      })}

      {/* days */}
      {rows.map((row, r) => row.map((c, i) => {
        const xx = cx(i), yy = cy(r), log = c.inMonth ? logFor(c.date, today, fresh) : undefined;
        const isToday = sameDay(c.date, today), future = startOfDay(c.date) > startOfDay(today);
        if (log) {
          const A = byId(log[0]);
          return (
            <g key={`${r}-${i}`}>
              {/* a day with activity is black; today carries a blue ring inside its circle */}
              <circle cx={xx} cy={yy} r={R} fill={INK} />
              {isToday && <circle cx={xx} cy={yy} r={R - 1.25} fill="none" stroke={BLUE} strokeWidth="2.5" />}
              <g transform={`translate(${xx - 8} ${yy - 8})`}><A.Icon size={16} color="#fff" /></g>
              {log.length > 1 && <circle cx={xx + 11} cy={yy - 11} r="4.5" fill={BLUE} stroke="#fff" strokeWidth="2" />}
            </g>
          );
        }
        if (!c.inMonth) return <text key={`${r}-${i}`} x={xx} y={yy + 5} fontFamily={FONT} fontSize="13" textAnchor="middle" fill="#D0D5DD">{c.date.getDate()}</text>;
        const plan = future && onPlan && plannedFor(c.date, today, fresh) ? planFor(c.date, today, fresh) : undefined;
        return (
          <g key={`${r}-${i}`} fontFamily={FONT} {...(plan ? { role: "button", tabIndex: 0, "aria-label": `${plan.name} planned, ${c.date.toDateString()}. Open details`,
            onClick: () => onPlan!(plan), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPlan!(plan); } }, style: { cursor: "pointer" } } : {})}>
            {plan && <circle cx={xx} cy={yy} r={R + 4} fill="transparent" />}
            {future
              ? <circle cx={xx} cy={yy} r={R} fill="none" stroke={plannedFor(c.date, today, fresh) ? "#98A2B3" : "#E4E7EC"} strokeWidth="1.5" strokeDasharray={plannedFor(c.date, today, fresh) ? "3 3" : undefined} />
              : <circle cx={xx} cy={yy} r={isToday ? R - 1 : R} fill={isToday ? "#fff" : "#F2F4F7"} stroke={isToday ? BLUE : "none"} strokeWidth="2.5" />}
            <text x={xx} y={yy + 5} fontSize="13" textAnchor="middle" fill="#344054">{c.date.getDate()}</text>
          </g>
        );
      }))}
    </svg>
  );
}

/* Share styles, each a 3:4 picture made as an SVG and saved as a PNG. The calendar sits on near-black;
   the other three are stickers on a clear background, for stories over a photo. */
const FW = 450, FH = 600;
const FLAME = "M143.38,17.85a8,8,0,0,0-12.63,3.41l-22,60.41L84.59,58.26a8,8,0,0,0-11.93.89C51,87.53,40,116.08,40,144a88,88,0,0,0,176,0C216,84.55,165.21,36,143.38,17.85Z";
type ArtProps = { today: Date; month: Date; fresh?: boolean; streak: number; svgRef?: (el: SVGSVGElement | null) => void };
const weeksWord = (n: number) => (n === 1 ? "week" : "weeks");

function CalendarArt({ today, month, fresh, svgRef }: ArtProps) {
  const cw = 360, ch = ((TOP + monthRows(month).length * ROWH + 4) * cw) / W;
  const top = (FH - ch - 60) / 2;
  return (
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${FW} ${FH}`} width="100%" style={{ display: "block" }}>
      <rect width={FW} height={FH} fill="#000" />
      <MonthArt today={today} month={month} fresh={fresh} variant="share" x={(FW - cw) / 2} y={top} width={cw} />
      <svg x={(FW - 150) / 2} y={top + ch + 36} width="150" height={(150 * 241.81) / 1920}><Wordmark width={150} color="#fff" /></svg>
    </svg>
  );
}

/* an outline flame beside the count */
function OutlineArt({ streak, svgRef }: ArtProps) {
  return (
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${FW} ${FH}`} width="100%" style={{ display: "block" }}>
      <defs><linearGradient id="sa-o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7FB0FF" /><stop offset="1" stopColor={BLUE} /></linearGradient></defs>
      <path d={FLAME} transform="translate(78 236) scale(0.42)" fill="none" stroke="url(#sa-o)" strokeWidth="16" strokeLinejoin="round" />
      <svg x="96" y="348" width="64" height={(64 * 241.81) / 1920}><Wordmark width={64} color="#fff" /></svg>
      <text x="200" y="330" fontFamily={FONT} fontSize="104" fontWeight="800" fontStyle="italic" fill="#fff" letterSpacing="-4">{streak}</text>
      <text x="204" y="357" fontFamily={FONT} fontSize="17" fontWeight="700" fontStyle="italic" fill="#fff" letterSpacing="3">{weeksWord(streak).toUpperCase()}</text>
    </svg>
  );
}

/* a streak pill: the flame, the wordmark, the count */
function PillArt({ streak, svgRef }: ArtProps) {
  return (
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${FW} ${FH}`} width="100%" style={{ display: "block" }}>
      <rect x="40" y="248" width="370" height="104" rx="52" fill="rgba(0,0,0,0.55)" stroke="#98A2B3" strokeWidth="2" />
      <path d={FLAME} transform="translate(64 254) scale(0.36)" fill={BLUE} />
      <svg x="156" y="272" width="74" height={(74 * 241.81) / 1920}><Wordmark width={74} color="#fff" /></svg>
      <text x="238" y="282" fontFamily={FONT} fontSize="14.5" fontWeight="800" fill="#7FB0FF" letterSpacing="0.5">STREAK</text>
      <text x="156" y="334" fontFamily={FONT} fontSize="46" fontWeight="800" fill="#fff" letterSpacing="-1">{streak}</text>
      <text x={156 + String(streak).length * 27 + 8} y="333" fontFamily={FONT} fontSize="21" fontWeight="500" fill="#fff">{weeksWord(streak)}</text>
    </svg>
  );
}

/* a glossy flame badge with the count inside */
function BadgeArt({ streak, svgRef }: ArtProps) {
  return (
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${FW} ${FH}`} width="100%" style={{ display: "block" }}>
      <defs>
        <radialGradient id="sa-b" cx="0.62" cy="0.38" r="0.75"><stop offset="0" stopColor="#9CC0FF" /><stop offset="0.45" stopColor="#2B6BFF" /><stop offset="1" stopColor="#0638B8" /></radialGradient>
      </defs>
      <path d={FLAME} transform="translate(33 96) scale(1.5)" fill="url(#sa-b)" stroke="#042A99" strokeWidth="4" strokeLinejoin="round" />
      <text x="225" y="362" textAnchor="middle" fontFamily={FONT} fontSize="100" fontWeight="800" fill="#fff" letterSpacing="-3">{streak}</text>
      <text x="225" y="396" textAnchor="middle" fontFamily={FONT} fontSize="19" fontWeight="700" fill="#fff" letterSpacing="2.5">{weeksWord(streak).toUpperCase()}</text>
      <svg x="170" y="476" width="110" height={(110 * 241.81) / 1920}><Wordmark width={110} color="#fff" /></svg>
    </svg>
  );
}

const STYLES = [
  { id: "calendar", name: "Calendar", Art: CalendarArt },
  { id: "outline", name: "Outline", Art: OutlineArt },
  { id: "pill", name: "Pill", Art: PillArt },
  { id: "badge", name: "Badge", Art: BadgeArt },
];

/* PNG from the share SVG. Web fonts don't load inside an image, so text falls back to the system sans. */
async function toPng(svg: SVGSVGElement) {
  const xml = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    await new Promise<void>((ok, fail) => { img.onload = () => ok(); img.onerror = fail; img.src = url; });
    const vb = svg.viewBox.baseVal, scale = 2.4;
    const canvas = document.createElement("canvas");
    canvas.width = vb.width * scale; canvas.height = vb.height * scale;
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/png"));
    if (!blob) throw new Error("png");
    return blob;
  } finally { URL.revokeObjectURL(url); }
}
const fileName = (today: Date) => `ennoo-discipline-${today.toLocaleDateString("en-GB", { month: "long", year: "numeric" }).toLowerCase().replace(" ", "-")}.png`;
function saveBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

type Status = "idle" | "busy" | "saved" | "copied" | "failed";
async function exportArt(svg: SVGSVGElement, mode: "share" | "save" | "copy", name: string): Promise<Status> {
  try {
    const blob = await toPng(svg);
    if (mode === "copy") {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      return "copied";
    }
    const file = new File([blob], name, { type: "image/png" });
    if (mode === "share" && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: "My Ennoo streak" }); return "idle"; }
    saveBlob(blob, file.name);
    return "saved";
  } catch (e) {
    return (e as Error)?.name === "AbortError" ? "idle" : "failed";
  }
}

/* Share: swipe through the styles, then share, save or copy the one showing */
function SharePage({ today, month, fresh, onBack }: { today: Date; month: Date; fresh?: boolean; onBack: () => void }) {
  const streak = streakWeeks(today, fresh);
  const refs = useRef<(SVGSVGElement | null)[]>([]);
  const strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [status, setStatus] = useState<Status>("idle");
  const go = (i: number) => strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: "smooth" });
  const act = async (mode: "share" | "save" | "copy") => {
    const svg = refs.current[at];
    if (!svg || status === "busy") return;
    setStatus("busy");
    const st = await exportArt(svg, mode, fileName(today).replace(".png", `-${STYLES[at].id}.png`));
    setStatus(st);
    if (st === "saved" || st === "copied") setTimeout(() => setStatus("idle"), 2200);
  };
  const actions: [typeof ShareNetwork, string, "share" | "save" | "copy"][] = [[ShareNetwork, "Share to", "share"], [DownloadSimple, "Download", "save"], [Copy, "Copy image", "copy"]];
  return (
    <motion.div key="share" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 40 }}
      role="dialog" aria-modal="true" aria-label="Share your streak"
      style={{ position: "absolute", inset: 0, zIndex: 40, background: "#fff", display: "flex", flexDirection: "column", overflowY: "auto" }}>
      <StatusBar />
      <header className="pad" style={{ paddingTop: 52, paddingBottom: 12, display: "flex", alignItems: "center", gap: 10 }}>
        <button className="icon-btn" aria-label="Back to the calendar" onClick={onBack} style={{ border: 0, marginLeft: -10 }}><ArrowLeft size={22} /></button>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Share</h1>
      </header>
      {/* the styles, one per page; sticker styles sit on a checkerboard to show their clear background */}
      <div style={{ background: "#F2F4F7", padding: "18px 0 14px" }}>
        <div ref={strip} onScroll={(e) => { const el = e.currentTarget; setAt(Math.round(el.scrollLeft / el.clientWidth)); }}
          role="group" aria-roledescription="carousel" aria-label="Share styles"
          style={{ display: "flex", overflowX: "auto", scrollSnapType: "x mandatory", scrollbarWidth: "none" }}
          onKeyDown={(e) => { if (e.key === "ArrowRight") go(Math.min(at + 1, STYLES.length - 1)); if (e.key === "ArrowLeft") go(Math.max(at - 1, 0)); }} tabIndex={0}>
          {STYLES.map(({ id, name, Art }, i) => (
            <div key={id} role="group" aria-roledescription="slide" aria-label={`${name}, ${i + 1} of ${STYLES.length}`} style={{ flex: "0 0 100%", minWidth: 0, scrollSnapAlign: "center", display: "grid", placeItems: "center" }}>
              <div style={{ width: 240, borderRadius: 4, overflow: "hidden", boxShadow: "0 10px 30px -16px rgba(11,18,32,0.6)",
                background: "repeating-conic-gradient(#3A3F47 0% 25%, #2A2E35 0% 50%) 0 0 / 20px 20px" }}>
                <Art today={today} month={month} fresh={fresh} streak={streak} svgRef={(el) => { refs.current[i] = el; }} />
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 14 }}>
          {STYLES.map((st, i) => (
            <button key={st.id} type="button" aria-label={`Show ${st.name}`} aria-current={i === at} onClick={() => go(i)}
              style={{ width: i === at ? 18 : 8, height: 8, borderRadius: 4, background: i === at ? INK : "#C9D1DE", transition: "width .2s" }} />
          ))}
        </div>
        <p className="cap" style={{ textAlign: "center", marginTop: 8 }}>{STYLES[at].name}</p>
      </div>
      <div className="pad" style={{ paddingTop: 20, paddingBottom: 32 }}>
        <h2 className="h2">Share to</h2>
        <div style={{ display: "flex", gap: 22, marginTop: 16 }}>
          {actions.map(([I, l, mode]) => (
            <button key={l} type="button" onClick={() => act(mode)} disabled={status === "busy"} style={{ display: "grid", justifyItems: "center", gap: 8, width: 72 }}>
              <span style={{ width: 56, height: 56, borderRadius: "50%", background: "#F2F4F7", display: "grid", placeItems: "center", color: INK }}><I size={24} /></span>
              <span style={{ fontSize: 13, textAlign: "center", lineHeight: 1.3 }}>{l}</span>
            </button>
          ))}
        </div>
        <p role="status" className="cap" style={{ marginTop: 14, minHeight: 18, color: status === "failed" ? "#D92D20" : "var(--gray)" }}>
          {status === "busy" ? "Preparing the image…" : status === "saved" ? "Saved to your device." : status === "copied" ? "Copied. Paste it anywhere." : status === "failed" ? "Couldn't make the image. Try again." : ""}
        </p>
      </div>
    </motion.div>
  );
}

function ShareButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Share your streak"
      style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 38, padding: "0 16px 0 13px", borderRadius: 999, border: `1.5px solid ${INK}`, background: "#fff", color: INK, fontSize: 14.5, fontWeight: 600, flex: "none" }}>
      <ShareNetwork size={18} weight="bold" />Share
    </button>
  );
}

/* A planned day's details, opened from the month */
/* A planned day's details. They take the calendar's place in the sheet; the back arrow returns to the month. */
function PlanDetails({ plan, onBack }: { plan: Plan; onBack: () => void }) {
  const A = byId(plan.activity);
  const [y, m, d] = plan.date.split("-").map(Number);
  const when = new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const rows: [typeof CalendarBlank, string, string | undefined][] = [
    [CalendarBlank, "Date", when],
    [MapPin, "Location", plan.place],
    [Target, plan.metric ?? "Target", plan.amount],
  ];
  return (
    <motion.div key="plan" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      style={{ padding: "0 20px 4px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button type="button" aria-label="Back to the calendar" onClick={onBack} autoFocus
          style={{ width: 38, height: 38, flex: "none", borderRadius: "50%", border: `1.5px solid ${INK}`, background: "#fff", color: INK, display: "grid", placeItems: "center" }}>
          <ArrowLeft size={18} weight="bold" />
        </button>
        <span style={{ minWidth: 0 }}>
          <h3 style={{ fontSize: 20, fontWeight: 700, letterSpacing: -0.3, color: INK, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{plan.name}</h3>
          <span className="cap">Planned {A.name.toLowerCase()}</span>
        </span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 18, padding: "14px 16px", borderRadius: 16, background: "var(--blue-50)" }}>
        <SportIcon Icon={A.Icon} size={28} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 16, fontWeight: 650 }}>{plan.amount ? `${plan.amount} ${A.name.toLowerCase()}` : A.name}</span>
          <span className="cap">{when}</span>
        </span>
      </div>
      <div style={{ marginTop: 8 }}>
        {rows.filter(([, , v]) => v).map(([I, l, v], i) => (
          <div key={l} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 2px", borderTop: i ? "1px solid var(--line)" : "none" }}>
            <I size={20} color="var(--gray)" aria-hidden />
            <span className="meta" style={{ fontSize: 14, flex: "none", width: 76 }}>{l}</span>
            <span style={{ flex: 1, fontSize: 15, fontWeight: 600, textAlign: "right" }}>{v}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

export function DisciplineSheet({ onClose, fresh }: { onClose: () => void; fresh?: boolean }) {
  const today = new Date();
  const [back, setBack] = useState(0);
  const shown = new Date(today.getFullYear(), today.getMonth() - back, 1);
  const earliest = back >= (today.getFullYear() - STREAK_START.getFullYear()) * 12 + today.getMonth() - STREAK_START.getMonth();
  const nav = { width: 32, height: 32, flex: "none", borderRadius: "50%", border: "1px solid var(--line)", background: "#fff", display: "grid", placeItems: "center", color: INK } as const;
  const [sharing, setSharing] = useState(false);
  usePlans(); // redraw when a plan is added
  const [plan, setPlan] = useState<Plan | null>(null);
  // the month's height, so the sheet keeps its size while a plan's details stand in for it
  const monthRef = useRef<HTMLDivElement>(null);
  const [monthH, setMonthH] = useState(0);
  const openPlan = (p: Plan) => { setMonthH(monthRef.current?.offsetHeight ?? 0); setPlan(p); };
  return (
    <>
    <Sheet id="discipline" title="Discipline track" sub="Any activity in a week keeps your streak alive." onClose={onClose}>
      <div style={{ margin: "14px -20px 0", borderTop: "1px solid var(--line)", paddingTop: 18 }}>
        <div style={{ minHeight: plan ? monthH : undefined }}>
        <AnimatePresence mode="wait" initial={false}>
        {plan ? <PlanDetails key="plan" plan={plan} onBack={() => setPlan(null)} /> : (
        <motion.div key="month" ref={monthRef} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "0 16px 0 24px" }}>
          <h3 aria-live="polite" style={{ fontSize: 20, fontWeight: 700, letterSpacing: -0.3, color: INK, marginRight: 2, whiteSpace: "nowrap" }}>{shown.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h3>
          <button type="button" aria-label="Previous month" disabled={earliest} onClick={() => setBack(back + 1)} style={{ ...nav, opacity: earliest ? 0.35 : 1 }}><CaretLeft size={15} weight="bold" /></button>
          <button type="button" aria-label="Next month" disabled={back === 0} onClick={() => setBack(back - 1)} style={{ ...nav, opacity: back === 0 ? 0.35 : 1 }}><CaretRight size={15} weight="bold" /></button>
          <span style={{ marginLeft: "auto" }}><ShareButton onClick={() => setSharing(true)} /></span>
        </div>
        <MonthArt today={today} month={shown} fresh={fresh} variant="sheet" onPlan={openPlan} />
        <p className="cap" style={{ display: "flex", alignItems: "center", gap: 6, padding: "0 24px", marginTop: 4 }}>
          <span aria-hidden style={{ width: 12, height: 12, borderRadius: "50%", border: "1.5px dashed #98A2B3" }} />Planned. Tap a planned day for its details.
        </p>
        </motion.div>
        )}
        </AnimatePresence>
        </div>
      </div>
    </Sheet>
    <AnimatePresence>{sharing && <SharePage key="share" today={today} month={shown} fresh={fresh} onBack={() => setSharing(false)} />}</AnimatePresence>
    </>
  );
}

/* Home strip: the streak count in a flame on the left, this week (Mon to Sun) on the right. */
export function DisciplineWeek({ onOpen, fresh }: { onOpen: () => void; fresh?: boolean }) {
  const today = new Date();
  const mon = mondayOf(today);
  const days = Array.from({ length: 7 }, (_, i) => new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i));
  const streak = streakWeeks(today, fresh);
  return (
    <>
      <div className="sec"><h2 className="h2">Discipline tracker</h2><button type="button" className="link" onClick={onOpen}><CalendarBlank size={16} weight="bold" />Calendar</button></div>
      {/* an open strip, not a boxed card, so the days have room: the streak flame, then Monday to Sunday */}
      <button type="button" onClick={onOpen} aria-label={`${streak} week streak. Open the month`}
        style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", padding: "6px 0 4px", cursor: "pointer", background: "transparent", border: 0 }}>
        <span style={{ display: "grid", justifyItems: "center", flex: "none", width: 46 }}>
          <span style={{ position: "relative", width: 46, height: 46, display: "grid", placeItems: "center" }}>
            <FireSimple size={46} weight="fill" color={BLUE} />
            <span className="num" style={{ position: "absolute", left: 0, right: 0, top: 21, textAlign: "center", color: "#fff", fontSize: 14, fontWeight: 700, letterSpacing: 0 }}>{streak}</span>
          </span>
          <span style={{ fontSize: 13, fontWeight: 650, color: BLUE, marginTop: 2 }}>{streak === 1 ? "Week" : "Weeks"}</span>
        </span>
        <span style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(7, 1fr)", columnGap: 0, rowGap: 12 }}>
          {days.map((_, i) => <span key={`l${i}`} style={{ textAlign: "center", fontSize: 12, color: "var(--gray)" }}>{LETTERS[i]}</span>)}
          {days.map((d, i) => {
            const log = logFor(d, today, fresh), A = log ? byId(log[0]) : null;
            const isToday = sameDay(d, today), future = startOfDay(d) > startOfDay(today);
            return (
              <span key={`d${i}`} style={{ display: "grid", placeItems: "center" }}>
                <span style={{ position: "relative", width: 26, height: 26, borderRadius: "50%", display: "grid", placeItems: "center",
                  background: A ? INK : isToday ? "#fff" : future ? "#fff" : "#F2F4F7", border: A ? "none" : `1.5px ${plannedFor(d, today, fresh) ? "dashed #98A2B3" : future ? "solid #E4E7EC" : "solid transparent"}`,
                  boxShadow: isToday ? (A ? `inset 0 0 0 2px ${BLUE}, inset 0 0 0 3.5px #fff` : `inset 0 0 0 2px ${BLUE}`) : "none" }}>
                  {A ? <A.Icon size={14} color="#fff" /> : <span className="num" style={{ fontSize: 12, color: "#344054", letterSpacing: 0 }}>{d.getDate()}</span>}
                  {log && log.length > 1 && <span style={{ position: "absolute", top: -2, right: -2, width: 10, height: 10, borderRadius: "50%", background: BLUE, border: "2px solid #fff" }} />}
                </span>
              </span>
            );
          })}
        </span>
      </button>
    </>
  );
}
