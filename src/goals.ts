import { useSyncExternalStore } from "react";
import { otherGoals, type OtherGoal } from "./data";

/* The member's goals besides the primary one. New goals join the front of the list.
   Kept for this visit only, like the rest of the prototype's data. */
let goals: OtherGoal[] = otherGoals;
const subs = new Set<() => void>();
export function addGoal(g: Omit<OtherGoal, "id">) {
  goals = [{ ...g, id: `g-${Date.now()}` }, ...goals];
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useGoals = () => useSyncExternalStore(subscribe, () => goals);
