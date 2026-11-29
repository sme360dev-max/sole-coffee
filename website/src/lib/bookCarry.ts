"use client";

import { useSyncExternalStore } from "react";

/**
 * What carries over between the Table, Function and Catering tabs on /book
 * (guests, day, time, name), plus what the spotlight object shows (the tab, the
 * occasion, pick-up or delivery, how many questions have been answered so far,
 * and whether the request has been made). In memory only, for this visit.
 */
export type BookKind = "table" | "function" | "catering";
export type Carry = {
  kind: BookKind;
  guests: number;
  date: string;
  time: string;
  name: string;
  occasion: string;
  method: "pick-up" | "delivery";
  /** questions answered on this tab (0–3): the marker writes one more line on the label for each */
  answered: number;
  /** the request has been made */
  done: boolean;
  lifted: number;
};

let state: Carry = { kind: "table", guests: 2, date: "", time: "", name: "", occasion: "", method: "pick-up", answered: 0, done: false, lifted: 0 };
const listeners = new Set<() => void>();

export const carry = {
  get: () => state,
  set: (patch: Partial<Carry>) => {
    const next = { ...state, ...patch };
    if (Object.keys(patch).every((key) => next[key as keyof Carry] === state[key as keyof Carry])) return;
    state = next;
    listeners.forEach((listener) => listener());
  },
  lift: () => carry.set({ lifted: state.lifted + 1 }),
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

const server = () => state;
export const useCarry = () => useSyncExternalStore(carry.subscribe, carry.get, server);

/** ask the tabs to switch (the 9th guest at a table makes it a function, and so on) */
export function switchKind(kind: BookKind) {
  window.dispatchEvent(new CustomEvent("sole:book-kind", { detail: kind }));
}

/** the guest limits per tab, and where a suggestion starts */
export const LIMITS = {
  table: { min: 1, max: 8, suggest: 6 },
  function: { min: 9, max: 40 },
  catering: { min: 10, max: 200 },
} as const;
