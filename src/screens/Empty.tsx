/* One empty state for every list: what happened, and the next thing to try. */
/* nothing found: a magnifier over an empty route */
export function NotFound({ title, body, action, compact }: { title: string; body: string; action?: React.ReactNode; compact?: boolean }) {
  return (
    <div style={{ display: "grid", justifyItems: "center", textAlign: "center", padding: compact ? "28px 16px 12px" : "44px 16px 20px" }}>
      <svg width="168" height="128" viewBox="0 0 168 128" aria-hidden>
        <ellipse cx="84" cy="70" rx="76" ry="52" fill="#EEF3FF" />
        <path d="M22 96 C 44 70, 60 104, 82 78 S 120 52, 146 70" fill="none" stroke="#B9CCFF" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 9" />
        <circle cx="22" cy="96" r="5" fill="#fff" stroke="#B9CCFF" strokeWidth="3" />
        <path d="M146 58 c-6 0 -10 4.4 -10 9.6 c0 7 10 15.4 10 15.4 s10 -8.4 10 -15.4 c0 -5.2 -4 -9.6 -10 -9.6z" fill="#fff" stroke="#B9CCFF" strokeWidth="3" />
        <rect x="96" y="80" width="12" height="34" rx="6" transform="rotate(-42 102 97)" fill="#0040C1" />
        <circle cx="76" cy="56" r="30" fill="#fff" stroke="#0054FB" strokeWidth="7" />
        <path d="M66 46 l20 20 M86 46 l-20 20" stroke="#9DB6F5" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <p className="h2" style={{ marginTop: 18 }}>{title}</p>
      <p className="meta" style={{ marginTop: 6, lineHeight: 1.5, maxWidth: 270 }}>{body}</p>
      {action}
    </div>
  );
}

