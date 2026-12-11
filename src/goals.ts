import { useSyncExternalStore } from "react";
import { otherGoals, type OtherGoal } from "./data";

/* The member's goals besides the primary one. New goals join the front of the list.
   Kept for this visit only, like the rest of the prototype's data. */
let goals: OtherGoal[] = otherGoals;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export function addGoal(g: Omit<OtherGoal, "id">) { goals = [{ ...g, id: `g-${Date.now()}` }, ...goals]; emit(); }
export function updateGoal(id: string, g: Omit<OtherGoal, "id">) { goals = goals.map((x) => (x.id === id ? { ...g, id } : x)); emit(); }
export function removeGoal(id: string) { goals = goals.filter((x) => x.id !== id); emit(); }
export const getGoal = (id: string) => goals.find((x) => x.id === id);
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useGoals = () => useSyncExternalStore(subscribe, () => goals);

/* which goal the Edit goal page is open on, set just before going there */
let editing = "";
export const editGoalId = (id: string) => { editing = id; };
export const editingGoalId = () => editing;
