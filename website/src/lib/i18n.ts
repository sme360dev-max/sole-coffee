"use client";

import { useSyncExternalStore } from "react";
import es from "@/data/i18n/es.json";
import { cmsSpanish } from "@/lib/cms";

/**
 * The site in two languages, English and Spanish, switched in the page (no reload).
 *
 * English is the source: every string lives once, in src/data/*.json (or, for the few interface
 * words, in the components), and src/data/i18n/es.json is the Spanish dictionary for all of it:
 * `strings` maps each English string to its Spanish, `patterns` handles the lines with numbers
 * or names in them ("3 stamps to go." → "Faltan 3 sellos."). Components that split a line into
 * letters or words (the hero, the handwriting) translate it first with `useT`; everything else is
 * translated where it is shown by <Translator /> (components/Translator), which also restores the
 * English exactly when you switch back. The choice is saved in this browser.
 */
export type Lang = "en" | "es";
export const LANGS: { id: Lang; label: string }[] = [
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
];
const KEY = "sole.lang";
/** Spanish is off for now: the EN / ES switch is not shown and a saved "es" is ignored. Set to true to bring both back. */
export const SPANISH_ON: boolean = false;

type Dict = { strings: Record<string, string>; patterns: [string, string][] };
const BASE = es as unknown as Dict;
// the Spanish typed in the admin comes first
const ES: Dict = { ...BASE, strings: { ...BASE.strings, ...cmsSpanish() } };
const PATTERNS = ES.patterns.map(([from, to]) => [new RegExp(`^${from}$`), to] as const);

const listeners = new Set<() => void>();
let current: Lang | null = null;
const read = (): Lang => {
  if (!SPANISH_ON) return "en";
  if (current) return current;
  try {
    current = window.localStorage.getItem(KEY) === "es" ? "es" : "en";
  } catch {
    current = "en";
  }
  return current;
};

export const langStore = {
  get: read,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  set(lang: Lang) {
    current = lang;
    try {
      window.localStorage.setItem(KEY, lang);
    } catch {
      /* storage blocked: the choice lasts this visit */
    }
    document.documentElement.lang = lang === "es" ? "es" : "en-AU";
    listeners.forEach((l) => l());
  },
};

export const useLang = (): Lang => useSyncExternalStore(langStore.subscribe, langStore.get, () => "en");

/** an English string in the given language (unchanged when there is no Spanish for it) */
export function tr(text: string, lang: Lang): string {
  if (lang === "en" || !text) return text;
  const hit = ES.strings[text];
  if (hit !== undefined) return hit;
  for (const [re, to] of PATTERNS) {
    const m = text.match(re);
    if (m) return to.replace(/\$(\d)/g, (_, n) => tr(m[Number(n)] ?? "", lang));
  }
  return text;
}

/** a string with a key of its own, for an English word that means two things ("Menu": the food, or the site's menu button) */
export function useTk() {
  const lang = useLang();
  return (key: string, en: string) => (lang === "en" ? en : (ES.strings[key] ?? en));
}

/** for components that split their words or letters: translate first, then split */
export function useT() {
  const lang = useLang();
  return (text: string) => tr(text, lang);
}
