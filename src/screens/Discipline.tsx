import { useRef, useState } from "react";
import { DownloadSimple, Check, Fire } from "@phosphor-icons/react";
import { Sheet } from "../sheet";
import { byId } from "../data";
import { Wordmark } from "../components";

/* Discipline: the month as a streak calendar. A week keeps the streak alive when it has 3 or more
   active days; the column on the right marks each kept week and carries the running count.
   The calendar is drawn as one SVG so the same picture can be downloaded as an image to share. */

const YEAR = 2026, MONTH = 9; // October 2026, the month the Home week strip sits in (today is Wed 21)
const TODAY = 21;
const WEEK_GOAL = 3;
const PRIOR_WEEKS = 19; // weeks kept before this month

// day of month -> sports logged that day (first one is the icon shown)
const LOG: Record<number, string[]> = {
  1: ["run"], 2: ["yoga"], 3: ["cycle"],
  5: ["run"], 6: ["stairs"], 8: ["run"], 9: ["swim"], 10: ["cycle", "run"],
  12: ["run"], 13: ["yoga"], 14: ["run", "weights"], 16: ["stairs"], 17: ["swim"],
  18: ["cycle"], 20: ["yoga"], 21: ["run"],
};
const PLANNED = new Set([22, 24]);

const MONTH_NAME = new Date(YEAR, MONTH, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

type Cell = { day: number; inMonth: boolean };
function weeksOfMonth(): Cell[][] {
  const first = new Date(YEAR, MONTH, 1);
  const start = new Date(first); start.setDate(1 - first.getDay()); // back to Sunday
  const last = new Date(YEAR, MONTH + 1, 0).getDate();
  const rows: Cell[][] = [];
  const d = new Date(start);
  while (rows.length === 0 || (d.getMonth() === MONTH && d.getDate() <= last)) {
    const row: Cell[] = [];
    for (let i = 0; i < 7; i++) { row.push({ day: d.getDate(), inMonth: d.getMonth() === MONTH }); d.setDate(d.getDate() + 1); }
    rows.push(row);
  }
  return rows;
}

const W = 360, PADX = 22, COL = 38, R = 16, TOP = 168, ROWH = 46, STREAK_X = PADX + COL * 7 + 26;
const FONT = "Inter Variable, Inter, system-ui, -apple-system, Segoe UI, sans-serif";

function DisciplineArt({ svgRef }: { svgRef: React.RefObject<SVGSVGElement | null> }) {
  const rows = weeksOfMonth();
  const activeDays = (row: Cell[]) => row.filter((c) => c.inMonth && LOG[c.day]).length;
  const kept = rows.map((r) => activeDays(r) >= WEEK_GOAL);
  const currentRow = rows.findIndex((r) => r.some((c) => c.inMonth && c.day === TODAY));
  const streak = PRIOR_WEEKS + kept.slice(0, currentRow + 1).filter(Boolean).length;
  const sessions = Object.values(LOG).reduce((n, l) => n + l.length, 0);
  const keptRows = kept.map((k, i) => (k && i <= currentRow ? i : -1)).filter((i) => i >= 0);
  const pillTop = TOP - 24, pillBottom = TOP + keptRows[keptRows.length - 1] * ROWH + 24;
  const H = TOP + rows.length * ROWH + 40;
  const cx = (i: number) => PADX + COL * i + COL / 2;
  const cy = (r: number) => TOP + r * ROWH;

  return (
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width="100%" role="img"
      aria-label={`${MONTH_NAME}: ${streak} week streak, ${sessions} sessions this month`} style={{ display: "block", borderRadius: 20 }}>
      <defs>
        <linearGradient id="dc-bg" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#0A2A7A" /><stop offset="0.55" stopColor="#04174D" /><stop offset="1" stopColor="#02123F" />
        </linearGradient>
        <linearGradient id="dc-pill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0054FB" stopOpacity="0.25" /><stop offset="1" stopColor="#0054FB" stopOpacity="0.85" />
        </linearGradient>
        <radialGradient id="dc-glow" cx="1" cy="0" r="0.8"><stop offset="0" stopColor="#2FD4EC" stopOpacity="0.28" /><stop offset="1" stopColor="#2FD4EC" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width={W} height={H} rx="20" fill="url(#dc-bg)" />
      <rect width={W} height={H} rx="20" fill="url(#dc-glow)" />

      <g fontFamily={FONT} fill="#fff">
        <text x={PADX} y="46" fontSize="21" fontWeight="650" letterSpacing="-0.3">{MONTH_NAME}</text>
        <text x={PADX} y="80" fontSize="12.5" fill="rgba(255,255,255,0.66)">Your streak</text>
        <text x={PADX} y="104" fontSize="21" fontWeight="650">{streak} weeks</text>
        <text x={PADX + 150} y="80" fontSize="12.5" fill="rgba(255,255,255,0.66)">Sessions this month</text>
        <text x={PADX + 150} y="104" fontSize="21" fontWeight="650">{sessions}</text>

        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <text key={i} x={cx(i)} y={TOP - 30} fontSize="12" textAnchor="middle" fill="rgba(255,255,255,0.55)">{d}</text>
        ))}
      </g>

      {/* the streak column: one pill behind the kept weeks, a check per week, the count on this week */}
      {keptRows.length > 0 && <rect x={STREAK_X - 17} y={pillTop} width="34" height={pillBottom - pillTop} rx="17" fill="url(#dc-pill)" />}
      {rows.map((_, r) => {
        const y = cy(r);
        if (r === currentRow && kept[r]) return (
          <g key={r}>
            <circle cx={STREAK_X} cy={y} r="16" fill="#0054FB" stroke="#fff" strokeWidth="1.5" />
            <g transform={`translate(${STREAK_X - 7} ${y - 16})`}><Fire size={14} weight="fill" color="#2FD4EC" /></g>
            <text x={STREAK_X} y={y + 9} fontFamily={FONT} fontSize="11" fontWeight="700" textAnchor="middle" fill="#fff">{streak}</text>
          </g>
        );
        if (kept[r] && r < currentRow) return (
          <g key={r}>
            <circle cx={STREAK_X} cy={y} r="10" fill="#fff" />
            <g transform={`translate(${STREAK_X - 6} ${y - 6})`}><Check size={12} weight="bold" color="#0054FB" /></g>
          </g>
        );
        return <circle key={r} cx={STREAK_X} cy={y} r="10" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />;
      })}

      {/* days */}
      {rows.map((row, r) => row.map((c, i) => {
        const x = cx(i), y = cy(r), log = c.inMonth ? LOG[c.day] : undefined;
        const isToday = c.inMonth && c.day === TODAY;
        const future = c.inMonth && c.day > TODAY;
        if (log) {
          const A = byId(log[0]);
          return (
            <g key={`${r}-${i}`}>
              {isToday && <circle cx={x} cy={y} r={R + 4} fill="none" stroke="#2FD4EC" strokeWidth="1.5" />}
              <circle cx={x} cy={y} r={R} fill="#fff" />
              <g transform={`translate(${x - 9} ${y - 9})`} style={{ color: "#02123F" }}><A.Icon size={18} weight="regular" color="#02123F" /></g>
              {log.length > 1 && <circle cx={x + 12} cy={y - 12} r="4.5" fill="#2FD4EC" stroke="#04174D" strokeWidth="1.5" />}
            </g>
          );
        }
        return (
          <g key={`${r}-${i}`} fontFamily={FONT}>
            {c.inMonth && !future && <circle cx={x} cy={y} r={R} fill="rgba(255,255,255,0.07)" />}
            {PLANNED.has(c.day) && c.inMonth && <circle cx={x} cy={y} r={R} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" strokeDasharray="3 3" />}
            <text x={x} y={y + 4.5} fontSize="13" textAnchor="middle" fill={!c.inMonth ? "rgba(255,255,255,0.22)" : future ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.78)"}>{c.day}</text>
          </g>
        );
      }))}

      <g fontFamily={FONT}>
        <text x={PADX} y={H - 18} fontSize="11" fill="rgba(255,255,255,0.5)">{WEEK_GOAL}+ active days keep a week</text>
        <svg x={W - PADX - 64} y={H - 26} width="64" height={64 * 241.81 / 1920}><Wordmark width={64} color="#fff" brand /></svg>
      </g>
    </svg>
  );
}

/* Turn the SVG into a PNG and save it. Web fonts are not available inside an image, so the
   exported text falls back to the system sans; layout stays the same. */
async function downloadPng(svg: SVGSVGElement, name: string) {
  const xml = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    await new Promise<void>((ok, fail) => { img.onload = () => ok(); img.onerror = fail; img.src = url; });
    const vb = svg.viewBox.baseVal, scale = 3;
    const canvas = document.createElement("canvas");
    canvas.width = vb.width * scale; canvas.height = vb.height * scale;
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/png"));
    if (!blob) throw new Error("png");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `${name}.png`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function DisciplineSheet({ onClose }: { onClose: () => void }) {
  const ref = useRef<SVGSVGElement | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const save = async () => {
    if (!ref.current) return;
    setState("saving");
    try { await downloadPng(ref.current, `ennoo-discipline-${MONTH_NAME.toLowerCase().replace(" ", "-")}`); setState("saved"); }
    catch { setState("failed"); }
  };
  return (
    <Sheet id="discipline" title="Discipline track" sub="Show up 3 or more days a week and the streak keeps growing." onClose={onClose}>
      <div style={{ marginTop: 16 }}><DisciplineArt svgRef={ref} /></div>
      <button className="btn btn-blue" onClick={save} disabled={state === "saving"} style={{ width: "100%", height: 52, marginTop: 16, gap: 8 }}>
        <DownloadSimple size={19} weight="bold" />
        {state === "saving" ? "Saving image" : state === "saved" ? "Discipline saved" : "Download Discipline"}
      </button>
      {state === "failed" && <p role="alert" className="cap" style={{ marginTop: 8, textAlign: "center", color: "var(--red, #D92D20)" }}>Couldn't save the image. Try again.</p>}
    </Sheet>
  );
}

/* The Home "Discipline" strip: this week in the same language as the month calendar.
   Sport discs for active days, dashed rings for planned ones, the streak count and this week's progress on top. */
export function DisciplineWeek({ onOpen, fresh }: { onOpen: () => void; fresh?: boolean }) {
  const rows = weeksOfMonth();
  const r = rows.findIndex((row) => row.some((c) => c.inMonth && c.day === TODAY));
  const row = rows[r];
  const kept = rows.map((w) => w.filter((c) => c.inMonth && LOG[c.day]).length >= WEEK_GOAL);
  const streak = fresh ? 0 : PRIOR_WEEKS + kept.slice(0, r + 1).filter(Boolean).length;
  const doneThisWeek = fresh ? 0 : row.filter((c) => c.inMonth && LOG[c.day]).length;
  return (
    <button type="button" className="card" onClick={onOpen} aria-label={`Discipline: ${streak} week streak, ${doneThisWeek} of ${WEEK_GOAL} active days this week. Open calendar`}
      style={{ display: "block", width: "100%", textAlign: "left", padding: "16px 14px 14px", cursor: "pointer" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "0 4px" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 30, height: 30, borderRadius: "50%", background: "linear-gradient(160deg, #0054FB, #2FD4EC)", display: "grid", placeItems: "center", flex: "none" }}>
            <Fire size={16} weight="fill" color="#fff" />
          </span>
          <span>
            <span className="num" style={{ display: "block", fontSize: 16, fontWeight: 650, lineHeight: 1.2 }}>{streak} week streak</span>
            <span className="cap" style={{ display: "block", fontSize: 12 }}>{fresh ? `${WEEK_GOAL} active days start it` : doneThisWeek >= WEEK_GOAL ? "This week is kept" : `${WEEK_GOAL - doneThisWeek} more ${WEEK_GOAL - doneThisWeek === 1 ? "day" : "days"} to keep this week`}</span>
          </span>
        </span>
        <span aria-hidden style={{ display: "flex", gap: 4 }}>
          {Array.from({ length: WEEK_GOAL }, (_, i) => (
            <span key={i} style={{ width: 18, height: 6, borderRadius: 3, background: i < doneThisWeek ? "var(--blue)" : "var(--line)" }} />
          ))}
        </span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginTop: 16 }}>
        {row.map((c, i) => {
          const log = !fresh && c.inMonth ? LOG[c.day] : undefined;
          const isToday = c.inMonth && c.day === TODAY;
          const planned = !fresh && c.inMonth && PLANNED.has(c.day);
          const future = c.inMonth && c.day > TODAY;
          const A = log ? byId(log[0]) : null;
          return (
            <span key={i} style={{ display: "grid", justifyItems: "center", gap: 7 }}>
              <span style={{ fontSize: 11.5, fontWeight: isToday ? 650 : 500, color: isToday ? "var(--blue)" : "var(--gray)" }}>{["S", "M", "T", "W", "T", "F", "S"][i]}</span>
              <span style={{ position: "relative", width: 38, height: 38, borderRadius: "50%", display: "grid", placeItems: "center",
                background: A ? "#02123F" : future ? "transparent" : "var(--bg)",
                border: planned ? "1.5px dashed var(--gray-2)" : "none",
                boxShadow: isToday ? "0 0 0 2px #fff, 0 0 0 3.5px #2FD4EC" : "none" }}>
                {A ? <A.Icon size={19} color="#fff" /> : <span className="num" style={{ fontSize: 13.5, fontWeight: 550, color: future ? "var(--gray)" : "var(--ink)", letterSpacing: 0 }}>{c.day}</span>}
                {log && log.length > 1 && <span style={{ position: "absolute", top: 0, right: 0, width: 9, height: 9, borderRadius: "50%", background: "#2FD4EC", border: "2px solid #fff" }} />}
              </span>
            </span>
          );
        })}
      </div>
    </button>
  );
}
