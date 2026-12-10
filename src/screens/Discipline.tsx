import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DownloadSimple, Check, FireSimple, ShareNetwork, CaretLeft, CaretRight, CalendarBlank, MapPin, Target, ArrowLeft } from "@phosphor-icons/react";
import { Sheet } from "../sheet";
import { byId } from "../data";
import { Wordmark, SportIcon } from "../components";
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
              <circle cx={xx} cy={yy} r={R} fill={BLUE} />
              {/* today: a thin white ring inside the circle, so it takes no room from the days beside it */}
              {isToday && <circle cx={xx} cy={yy} r={R - 2.75} fill="none" stroke="#fff" strokeWidth="1.5" />}
              <g transform={`translate(${xx - 8} ${yy - 8})`}><A.Icon size={16} color="#fff" /></g>
              {log.length > 1 && <circle cx={xx + 11} cy={yy - 11} r="4.5" fill={INK} stroke="#fff" strokeWidth="2" />}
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
              : <circle cx={xx} cy={yy} r={R} fill="#F2F4F7" stroke={isToday ? BLUE : "none"} strokeWidth="1.5" />}
            <text x={xx} y={yy + 5} fontSize="13" textAnchor="middle" fill="#344054">{c.date.getDate()}</text>
          </g>
        );
      }))}
    </svg>
  );
}

/* The shared picture: the month card on near-black with the wordmark below, portrait 3:4 */
function ShareArt({ today, month = today, fresh, svgRef }: { today: Date; month?: Date; fresh?: boolean; svgRef: React.RefObject<SVGSVGElement | null> }) {
  const FW = 450, FH = 600, cw = 360, ch = ((TOP + monthRows(month).length * ROWH + 4) * cw) / W;
  const top = (FH - ch - 60) / 2;
  return (
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${FW} ${FH}`} width={FW} height={FH}>
      <rect width={FW} height={FH} fill={INK} />
      <MonthArt today={today} month={month} fresh={fresh} variant="share" x={(FW - cw) / 2} y={top} width={cw} />
      <svg x={(FW - 150) / 2} y={top + ch + 36} width="150" height={(150 * 241.81) / 1920}><Wordmark width={150} color="#fff" /></svg>
    </svg>
  );
}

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

type Status = "idle" | "busy" | "done" | "failed";
function useShareImage(today: Date) {
  const ref = useRef<SVGSVGElement | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const run = async (mode: "share" | "save") => {
    if (!ref.current) return;
    setStatus("busy");
    try {
      const blob = await toPng(ref.current);
      const file = new File([blob], fileName(today), { type: "image/png" });
      if (mode === "share" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "My Ennoo discipline" });
      } else saveBlob(blob, file.name);
      setStatus("done");
    } catch (e) {
      setStatus((e as Error)?.name === "AbortError" ? "idle" : "failed");
    }
  };
  return { ref, status, run };
}

function ShareButton({ onClick, busy }: { onClick: (e: React.MouseEvent) => void; busy?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={busy} aria-label={busy ? "Preparing the image" : "Share as image"} title="Share"
      style={{ width: 38, height: 38, flex: "none", borderRadius: "50%", border: `1.5px solid ${INK}`, background: "#fff", color: INK, display: "grid", placeItems: "center", opacity: busy ? 0.5 : 1 }}>
      <ShareNetwork size={18} weight="bold" />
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
  const { ref, status, run } = useShareImage(today);
  usePlans(); // redraw when a plan is added
  const [plan, setPlan] = useState<Plan | null>(null);
  // the month's height, so the sheet keeps its size while a plan's details stand in for it
  const monthRef = useRef<HTMLDivElement>(null);
  const [monthH, setMonthH] = useState(0);
  const openPlan = (p: Plan) => { setMonthH(monthRef.current?.offsetHeight ?? 0); setPlan(p); };
  return (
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
          <span style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
            <button type="button" aria-label="Download as image" title="Download" onClick={() => run("save")} disabled={status === "busy"}
              style={{ width: 38, height: 38, flex: "none", borderRadius: "50%", border: `1.5px solid ${INK}`, background: "#fff", color: INK, display: "grid", placeItems: "center" }}>
              <DownloadSimple size={18} weight="bold" />
            </button>
            <ShareButton busy={status === "busy"} onClick={() => run("share")} />
          </span>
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
      {status === "failed" && <p role="alert" className="cap" style={{ marginTop: 8, textAlign: "center", color: "#D92D20" }}>Couldn't make the image. Try again.</p>}
      <div aria-hidden style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}><ShareArt today={today} month={shown} fresh={fresh} svgRef={ref} /></div>
    </Sheet>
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
                  background: A ? BLUE : future ? "#fff" : "#F2F4F7", border: A ? "none" : `1.5px ${plannedFor(d, today, fresh) ? "dashed #98A2B3" : future ? "solid #E4E7EC" : "solid transparent"}`,
                  boxShadow: isToday ? (A ? `inset 0 0 0 2px ${BLUE}, inset 0 0 0 3.5px #fff` : `0 0 0 1.5px ${BLUE}`) : "none" }}>
                  {A ? <A.Icon size={14} color="#fff" /> : <span className="num" style={{ fontSize: 12, color: "#344054", letterSpacing: 0 }}>{d.getDate()}</span>}
                  {log && log.length > 1 && <span style={{ position: "absolute", top: -2, right: -2, width: 10, height: 10, borderRadius: "50%", background: INK, border: "2px solid #fff" }} />}
                </span>
              </span>
            );
          })}
        </span>
      </button>
    </>
  );
}
