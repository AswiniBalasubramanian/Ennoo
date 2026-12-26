import { CalendarBlank, Star, Trophy, Bandaids, CloudRain, SunHorizon, Sun, SunDim, MoonStars, Tag, Target, Watch, Smiley, Users, MapPin, Sneaker, Bicycle } from "@phosphor-icons/react";
import { byId, locations } from "./data";
import { GEAR, PEOPLE, tagsFor } from "./entryData";
import { otherGoals, goal as primaryGoal } from "./data";

/*
  Browse: a year of activity records (made up, but stable from visit to visit) and the ways to slice them.
  Search > Browse by opens a category, a category lists its items with how many activities each has,
  and an item opens its own Overview, Analytics and Records.
*/

export type Rec = {
  id: string; date: Date; activity: string; title: string;
  km?: number; min: number; elev: number; place: string;
  gear: string[]; people: string[]; tags: string[]; feel: 1 | 2 | 3 | 4 | 5; marks: string[]; goal?: string;
  photos: string[]; videos: number;
  steps?: number; skips?: number; kg?: number; note?: string;
};

/* small seeded random, so every visit sees the same history */
function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pickW = <T,>(r: () => number, items: [T, number][]) => { let x = r() * items.reduce((s, [, w]) => s + w, 0); for (const [v, w] of items) { if ((x -= w) <= 0) return v; } return items[0][0]; };

const SPORTS: [string, number][] = [["run", 30], ["hillrun", 8], ["trail", 8], ["hike", 10], ["walk", 10], ["cycle", 12], ["swim", 8], ["yoga", 7], ["weights", 5], ["stairs", 2], ["skipping", 7], ["weightmgmt", 9]];
const PLACES: Record<string, string[]> = {
  run: ["Adyar river loop", "Salem Steel Plant Track", "Elliot's Beach"], hillrun: ["Chithra Kovil Hill"], trail: ["Guindy National Park", "Chithra Kovil Hill"],
  hike: ["Chithra Kovil Hill", "Guindy National Park"], walk: ["Guindy National Park", "Adyar river loop", "Elliot's Beach"], cycle: ["East Coast Road"],
  swim: ["Elliot's Beach"], yoga: ["Home"], weights: ["Home"], stairs: ["Tidel Park"], skipping: ["Home"], weightmgmt: ["Home"],
};
const KM: Record<string, [number, number, number]> = { // min km, max km, minutes per km
  run: [4, 14, 5.6], hillrun: [5, 12, 7.2], trail: [6, 18, 6.8], hike: [4, 17, 14], walk: [2, 7, 11], cycle: [20, 60, 2.2], swim: [0.8, 2.5, 22],
};
const TITLES: Record<string, string[]> = {
  run: ["Easy run", "Tempo run", "Long run", "Intervals"], hillrun: ["Hill repeats", "Hill run"], trail: ["Trail run", "Forest trail"], hike: ["Hill hike", "Sunrise hike"],
  walk: ["Evening walk", "Recovery walk"], cycle: ["ECR ride", "Coffee ride", "Long ride"], swim: ["Sea swim", "Open water"], yoga: ["Morning flow", "Evening flow"],
  weights: ["Strength", "Upper body"], stairs: ["Office stairs"], skipping: ["Rope session", "Skipping"], weightmgmt: ["Weigh-in"],
};
const PHOTO_POOL: Record<string, string[]> = {
  run: ["/img/w/run.webp", "/img/dawn.jpg", "/img/run-sq.jpg", "/img/places/loop.jpg", "/img/w/race.webp"],
  hillrun: ["/img/places/hill2.jpg", "/img/places/hill.jpg", "/img/w/trail.webp"], trail: ["/img/w/trail.webp", "/img/places/park.jpg", "/img/hike.jpg"],
  hike: ["/img/hike.jpg", "/img/w/hike.webp", "/img/places/hill.jpg", "/img/places/hill2.jpg"], walk: ["/img/places/park.jpg", "/img/places/road.jpg"],
  cycle: ["/img/ride.jpg", "/img/ride-sq.jpg", "/img/w/ride.webp"], swim: ["/img/swim.jpg", "/img/swim-sq.jpg"], yoga: ["/img/yoga.jpg", "/img/w/yoga.webp"],
  weights: ["/img/lift.jpg", "/img/w/barbell.webp"], stairs: ["/img/stairs.jpg", "/img/w/stairs.webp"], skipping: ["/img/w/jumprope.webp"], weightmgmt: [],
};
const GOAL_OF: Record<string, string> = { run: primaryGoal.title, hillrun: primaryGoal.title, trail: primaryGoal.title, swim: "1500 m freestyle", stairs: "Climb 110 floors", yoga: "40 yoga sessions", cycle: "Ride 600 km", hike: "12 hill hikes" };
export const WATCH = { id: "g-garmin", name: "Garmin Forerunner 265" };

function build(): Rec[] {
  const r = rng(2026);
  const out: Rec[] = [];
  const now = new Date(); now.setHours(0, 0, 0, 0);
  for (let d = 365; d >= 0; d--) {
    // about five sessions a week, sometimes two in a day
    const n = r() < 0.32 ? 0 : r() < 0.88 ? 1 : 2;
    for (let k = 0; k < n; k++) {
      const activity = pickW(r, SPORTS);
      const date = new Date(now.getTime() - d * 864e5);
      const weigh = activity === "weightmgmt";
      const hour = weigh ? 6 : pickW(r, [[6, 60], [13, 8], [18, 25], [21, 7]] as [number, number][]);
      date.setHours(hour, Math.floor(r() * 50), 0, 0);
      const km0 = KM[activity];
      const km = km0 ? Math.round((km0[0] + r() * (km0[1] - km0[0])) * 10) / 10 : undefined;
      const min = km0 && km ? Math.round(km * km0[2] * (0.88 + r() * 0.24)) : weigh ? 2 : activity === "skipping" ? Math.round(10 + r() * 20) : Math.round(25 + r() * 50);
      // what else the sport counts: steps on foot and stairs, skips with a rope, body weight at a weigh-in
      const has = byId(activity).metrics as string[];
      const steps = has.includes("steps") ? Math.round(km ? km * (activity === "hike" ? 1500 : 1350) * (0.95 + r() * 0.1) : min * (80 + r() * 20)) : undefined;
      const skips = has.includes("count") ? Math.round(min * (90 + r() * 30)) : undefined;
      const kg = weigh ? Math.round((74.5 - ((365 - d) / 365) * 3.6 + (r() - 0.5) * 0.9) * 10) / 10 : undefined;
      const hilly = ["hillrun", "trail", "hike"].includes(activity);
      const elev = hilly ? Math.round(200 + r() * 1600) : activity === "cycle" ? Math.round(100 + r() * 500) : activity === "run" ? Math.round(10 + r() * 70) : 0;
      const shoes = ["run", "hillrun", "trail", "walk", "hike"].includes(activity);
      const gear = [
        ...(shoes ? [pickW(r, [["g-pegasus", 5], ["g-nitro", 3], ["g-speedcross", activity === "run" ? 1 : 5]] as [string, number][])] : []),
        ...(activity === "cycle" ? [r() < 0.75 ? "g-domane" : "g-hybrid"] : []),
        ...(activity !== "yoga" && !weigh && r() < 0.7 ? [WATCH.id] : []),
      ];
      const people = !weigh && r() < 0.4 ? [pickW(r, PEOPLE.map((p) => [p.id, p.count] as [string, number]))] : [];
      if (people.length && r() < 0.25) { const p2 = pickW(r, PEOPLE.map((p) => [p.id, p.count] as [string, number])); if (!people.includes(p2)) people.push(p2); }
      const pool = tagsFor(activity);
      const tags = weigh ? [] : [...new Set(Array.from({ length: 1 + Math.floor(r() * 3) }, () => pool[Math.floor(r() * pool.length)]))];
      const feel = pickW(r, [[1, 2], [2, 4], [3, 10], [4, 34], [5, 30]] as [1 | 2 | 3 | 4 | 5, number][]);
      const marks = [r() < 0.1 ? "Favorite" : "", r() < 0.04 ? "Personal best" : "", r() < 0.02 ? "Injury" : "", feel <= 2 && r() < 0.5 ? "Bad day" : ""].filter(Boolean);
      const imgs = PHOTO_POOL[activity];
      const photos = imgs.length ? Array.from({ length: r() < 0.45 ? 0 : 1 + Math.floor(r() * 3) }, () => imgs[Math.floor(r() * imgs.length)]) : [];
      const titles = TITLES[activity];
      out.push({ id: `r${out.length}`, date, activity, title: titles[Math.floor(r() * titles.length)], km, min, elev, place: PLACES[activity][Math.floor(r() * PLACES[activity].length)],
        gear, people, tags, feel, marks, goal: GOAL_OF[activity], photos, videos: imgs.length && r() < 0.12 ? 1 : 0, steps, skips, kg });
    }
  }
  return out.reverse(); // newest first
}
export const RECORDS = build();
// a few records carry a short note, the way people write them
const NOTES = ["Good session. Cold morning, legs felt fresh.", "Kept it easy, heart rate low the whole way.", "Windy on the way back.", "Tough climb, worth the view.", "Felt slow today but finished strong.", "New shoes, no blisters.", "Great company, chatted the whole time."];
RECORDS.forEach((r, i) => { if (i % 4 === 1 && !r.kg) r.note = NOTES[i % NOTES.length]; });

/* ---------- categories ---------- */
export type Item = { key: string; label: string; count: number; img?: string; Icon?: typeof Tag; sport?: string; initial?: string; tint?: string; feelImg?: string; sub?: string };
export type CatId = "activities" | "locations" | "tags" | "gear" | "people" | "goals" | "marks" | "feel" | "time";
export const FEELS = [
  { v: 5, label: "Amazing", img: "/img/feel/excellent_active.png" }, { v: 4, label: "Good", img: "/img/feel/good_active.png" },
  { v: 3, label: "Okay", img: "/img/feel/natural_active.png" }, { v: 2, label: "Poor", img: "/img/feel/disappointed_active.png" },
  { v: 1, label: "Awful", img: "/img/feel/hate_active.png" },
];
export const MARKS = [{ key: "Favorite", Icon: Star }, { key: "Personal best", Icon: Trophy }, { key: "Injury", Icon: Bandaids }, { key: "Bad day", Icon: CloudRain }];
export const TIMES = [{ key: "Morning", Icon: SunHorizon }, { key: "Afternoon", Icon: Sun }, { key: "Evening", Icon: SunDim }, { key: "Night", Icon: MoonStars }];
export const timeOf = (d: Date) => { const h = d.getHours(); return h < 12 ? "Morning" : h < 16 ? "Afternoon" : h < 20 ? "Evening" : "Night"; };
const gearName = (id: string) => (id === WATCH.id ? WATCH.name : GEAR.find((g) => g.id === id)?.name ?? id);
const gearImg = (id: string) => (id === WATCH.id ? undefined : GEAR.find((g) => g.id === id)?.img);
const person = (id: string) => PEOPLE.find((p) => p.id === id);

// the order every list follows: Search's grid, Explore, the filter and an item's Overview
export const CATS: { id: CatId; label: string; one: string; Icon: typeof Tag; sport?: string }[] = [
  { id: "activities", label: "Activities", one: "Activity", Icon: Sneaker, sport: "run" },
  { id: "time", label: "Time of day", one: "Time of day", Icon: SunHorizon },
  { id: "locations", label: "Locations", one: "Location", Icon: MapPin },
  { id: "feel", label: "How you felt", one: "Mood", Icon: Smiley },
  { id: "marks", label: "Marked days", one: "Marked day", Icon: Star },
  { id: "tags", label: "Tags", one: "Tag", Icon: Tag },
  { id: "gear", label: "Gear", one: "Gear", Icon: Watch },
  { id: "people", label: "With whom", one: "Person", Icon: Users },
  { id: "goals", label: "Linked goals", one: "Goal", Icon: Target },
];
export const catOf = (id: CatId) => CATS.find((c) => c.id === id)!;

/* does a record belong to an item of a category */
export function matches(r: Rec, cat: CatId, key: string) {
  switch (cat) {
    case "activities": return r.activity === key;
    case "locations": return r.place === key;
    case "tags": return r.tags.includes(key);
    case "gear": return r.gear.includes(key);
    case "people": return r.people.includes(key);
    case "goals": return r.goal === key;
    case "marks": return r.marks.includes(key);
    case "feel": return String(r.feel) === key;
    case "time": return timeOf(r.date) === key;
  }
}

/* the items of a category found in a set of records, each with its count, busiest first */
export function itemsOf(cat: CatId, recs: Rec[] = RECORDS): Item[] {
  const n = new Map<string, number>();
  const add = (k: string) => n.set(k, (n.get(k) ?? 0) + 1);
  for (const r of recs) {
    if (cat === "activities") add(r.activity);
    else if (cat === "locations") { if (r.place !== "Home") add(r.place); }
    else if (cat === "tags") r.tags.forEach(add);
    else if (cat === "gear") r.gear.forEach(add);
    else if (cat === "people") r.people.forEach(add);
    else if (cat === "goals") { if (r.goal) add(r.goal); }
    else if (cat === "marks") r.marks.forEach(add);
    else if (cat === "feel") add(String(r.feel));
    else if (cat === "time") add(timeOf(r.date));
  }
  // fixed sets keep their natural order and show zeros
  if (cat === "feel") return [...FEELS].reverse().map((f) => ({ key: String(f.v), label: f.label, count: n.get(String(f.v)) ?? 0, feelImg: f.img }));
  if (cat === "marks") return MARKS.map((m) => ({ key: m.key, label: m.key, count: n.get(m.key) ?? 0, Icon: m.Icon }));
  if (cat === "time") return TIMES.map((t) => ({ key: t.key, label: t.key, count: n.get(t.key) ?? 0, Icon: t.Icon }));
  const list = [...n.entries()].map(([key, count]) => itemFor(cat, key, count));
  return list.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function itemFor(cat: CatId, key: string, count = RECORDS.filter((r) => matches(r, cat, key)).length): Item {
  switch (cat) {
    case "activities": { const a = byId(key); return { key, label: a.name, count, sport: key }; }
    case "locations": { const l = locations.find((x) => x.name === key); return { key, label: key, count, img: l?.img, sub: l?.area }; }
    case "tags": return { key, label: key, count, Icon: Tag };
    case "gear": return { key, label: gearName(key), count, img: gearImg(key), Icon: gearImg(key) ? undefined : key === WATCH.id ? Watch : Bicycle };
    case "people": { const p = person(key); return { key, label: p?.name ?? key, count, initial: (p?.name ?? key)[0], tint: p?.tint }; }
    case "goals": return { key, label: key, count, Icon: Target, sub: key === primaryGoal.title ? "Primary goal" : otherGoals.some((g) => g.title === key) ? "Other goal" : undefined };
    case "marks": return { key, label: key, count, Icon: MARKS.find((m) => m.key === key)?.Icon ?? Star };
    case "feel": { const f = FEELS.find((x) => String(x.v) === key)!; return { key, label: f.label, count, feelImg: f.img }; }
    case "time": return { key, label: key, count, Icon: TIMES.find((t) => t.key === key)?.Icon ?? CalendarBlank };
  }
}

/* ---------- where the Browse pages are, set before moving between them ---------- */
let at: { cat: CatId; key?: string; from?: "search" | "browse" } = { cat: "locations" };
export const openCategory = (cat: CatId) => { at = { cat }; };
export const openItem = (cat: CatId, key: string, from: "search" | "browse" = "browse") => { at = { cat, key, from }; rememberSearch(cat, key); };
export const browseAt = () => at;

/* recent searches: the items opened lately, newest first */
let recent: { cat: CatId; key: string }[] = [{ cat: "locations", key: "Chithra Kovil Hill" }, { cat: "activities", key: "hillrun" }, { cat: "gear", key: "g-pegasus" }];
export const recentSearches = () => recent;
export function rememberSearch(cat: CatId, key: string) { recent = [{ cat, key }, ...recent.filter((x) => !(x.cat === cat && x.key === key))].slice(0, 6); }
export const clearRecent = () => { recent = []; };

/* ---------- the outside filter: any of the picks within a category, every category at once ---------- */
export type Picks = Partial<Record<CatId, string[]>>;
export const pickCount = (f: Picks) => Object.values(f).reduce((n, v) => n + (v?.length ?? 0), 0);
export const fitsPicks = (r: Rec, f: Picks, skip?: CatId) =>
  (Object.entries(f) as [CatId, string[]][]).every(([c, keys]) => c === skip || !keys.length || keys.some((k) => matches(r, c, k)));

/* ---------- the six analytics metrics, and which sports count each (the activity list's own metrics) ---------- */
export type AMetric = "distance" | "duration" | "sessions" | "steps" | "skips" | "weight";
export const AMETRICS: { id: AMetric; label: string; unit: string; of: string; avg?: boolean }[] = [
  { id: "distance", label: "Distance", unit: "km", of: "distance" },
  { id: "duration", label: "Duration", unit: "h", of: "duration" },
  { id: "sessions", label: "Sessions", unit: "", of: "sessions" },
  { id: "steps", label: "Steps", unit: "steps", of: "steps" },
  { id: "skips", label: "Skips", unit: "skips", of: "count" },
  { id: "weight", label: "Body weight", unit: "kg", of: "weight", avg: true },
];
export const counts = (activity: string, m: AMetric) => (byId(activity).metrics as string[]).includes(AMETRICS.find((x) => x.id === m)!.of);
export function valueOf(r: Rec, m: AMetric) {
  switch (m) {
    case "distance": return r.km ?? 0;
    case "duration": return r.min / 60;
    case "sessions": return 1;
    case "steps": return r.steps ?? 0;
    case "skips": return r.skips ?? 0;
    case "weight": return r.kg ?? 0;
  }
}
