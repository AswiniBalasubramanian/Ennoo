import { useSyncExternalStore } from "react";
import { athlete } from "./data";
import type { Gear } from "./entryData";

/* The member's own details (Profile > Edit profile) and the gear they have retired.
   Kept for this visit only, like the rest of the prototype's data. */
export type Me = { name: string; location: string; bio: string; photo?: string; since: string };

let me: Me = { name: `${athlete.first} ${athlete.last}`, location: `${athlete.city}, Tamil Nadu, India`, bio: "Keep moving.", since: athlete.since };
let retired: string[] = ["g-pegasus39", "g-kiprun"]; // the two old pairs in My gear
let deleted: string[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

export const useMe = () => useSyncExternalStore(subscribe, () => me);
export const saveMe = (m: Partial<Me>) => { me = { ...me, ...m }; emit(); };
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

export const useRetired = () => useSyncExternalStore(subscribe, () => retired);
export const useDeleted = () => useSyncExternalStore(subscribe, () => deleted);
export const retireGear = (id: string, on = true) => { retired = on ? [...new Set([...retired, id])] : retired.filter((x) => x !== id); emit(); };
export const deleteGear = (id: string) => { deleted = [...deleted, id]; retired = retired.filter((x) => x !== id); emit(); };

/* gear the member added or edited from My gear */
let added: Gear[] = [];
let edits: Record<string, { name?: string; notes?: string }> = {};
export const useAddedGear = () => useSyncExternalStore(subscribe, () => added);
export const useGearEdits = () => useSyncExternalStore(subscribe, () => edits);
export const addGear = (g: Gear) => { added = [...added, g]; emit(); };
/* a full edit from the gear form replaces the saved item */
let full: Record<string, Gear> = {};
export const useGearFull = () => useSyncExternalStore(subscribe, () => full);
export const saveGear = (g: Gear) => { if (added.some((x) => x.id === g.id)) added = added.map((x) => (x.id === g.id ? g : x)); else full = { ...full, [g.id]: g }; edits = { ...edits, [g.id]: {} }; emit(); };
export const editGear = (id: string, e: { name?: string; notes?: string }) => { edits = { ...edits, [id]: { ...edits[id], ...e } }; emit(); };
