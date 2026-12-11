import { useSyncExternalStore } from "react";

/* Planned sessions: what the person scheduled (Today's plan > Schedule), plus the sample member's
   regular week (an easy run on Thursdays, a long ride on Saturdays) so the calendar has plans in it.
   Kept for this visit only, like the rest of the prototype's data. */
export type Plan = {
  id: string;
  date: string;          // local day, yyyy-mm-dd
  activity: string;      // activity id
  name: string;
  place?: string;
  metric?: string;       // what it measures, e.g. "Distance"
  amount?: string;       // e.g. "6 km", "45 min", "10 reps"
  sample?: boolean;
};

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const fromKey = (k: string) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };

let scheduled: Plan[] = [];
const subs = new Set<() => void>();
export function addPlan(p: Omit<Plan, "id">) {
  scheduled = [...scheduled, { ...p, id: `plan-${Date.now()}` }];
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const usePlans = () => useSyncExternalStore(subscribe, () => scheduled);

const DAY = 864e5;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/* The sample week, from tomorrow to six days ahead */
function samplePlan(d: Date, today: Date): Plan | undefined {
  const ahead = (startOfDay(d).getTime() - startOfDay(today).getTime()) / DAY;
  if (ahead <= 0 || ahead > 6) return undefined;
  if (d.getDay() === 4) return { id: `sample-${dayKey(d)}`, date: dayKey(d), activity: "run", name: "Easy run", place: "Adyar river loop", metric: "Distance", amount: "6 km", sample: true };
  if (d.getDay() === 6) return { id: `sample-${dayKey(d)}`, date: dayKey(d), activity: "cycle", name: "Long ride", place: "Elliot's Beach road", metric: "Distance", amount: "40 km", sample: true };
  return undefined;
}

/* What is planned for a day: the person's own plan first, else the sample week (not for a new member) */
export function planFor(d: Date, today: Date, fresh?: boolean): Plan | undefined {
  const own = scheduled.find((p) => p.date === dayKey(d));
  return own ?? (fresh ? undefined : samplePlan(d, today));
}

/* Everything planned from today on, soonest first: the person's own plans and the sample week */
export function upcomingPlans(today: Date, fresh?: boolean, days = 90): { plan: Plan; date: Date }[] {
  const out: { plan: Plan; date: Date }[] = [];
  for (let n = 0; n <= days; n++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
    const own = scheduled.filter((p) => p.date === dayKey(d));
    own.forEach((plan) => out.push({ plan, date: d }));
    if (!own.length && !fresh) { const s = samplePlan(d, today); if (s) out.push({ plan: s, date: d }); }
  }
  return out;
}
