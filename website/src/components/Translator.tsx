"use client";

import { useEffect } from "react";
import { type Lang, langStore, tr, useLang } from "@/lib/i18n";

const ATTRS = ["aria-label", "placeholder", "alt", "title"] as const;
/** the English each node or attribute had, so switching back restores it exactly */
const textOf = new WeakMap<Text, string>();
const attrOf = new WeakMap<Element, Map<string, string>>();
let titleEn = "";

const skip = (el: Element | null) => !el || !!el.closest("script, style, [data-no-tr], textarea, input");

/** a text node's Spanish, as this file writes it: the words translated, the spaces round them kept */
const toEs = (en: string) => {
  const core = en.trim();
  return core ? en.replace(core, tr(core.replace(/\s+/g, " "), "es")) : en;
};

/** translate one text node, keeping its leading and trailing space */
function doText(node: Text, lang: Lang) {
  if (skip(node.parentElement)) return;
  const shown = node.nodeValue ?? "";
  let en = textOf.get(node);
  // React wrote something new since: that is the new English (our own Spanish of it, spaces kept, is not)
  if (en === undefined || (shown !== en && shown !== toEs(en))) {
    en = shown;
    textOf.set(node, en);
  }
  const core = en.trim();
  if (!core || !/[A-Za-z]/.test(core)) return;
  const out = lang === "en" ? en : en.replace(core, tr(core.replace(/\s+/g, " "), lang));
  if (out !== shown) node.nodeValue = out;
}
function doAttrs(el: Element, lang: Lang) {
  if (el.closest("script, style, [data-no-tr]")) return;
  let saved = attrOf.get(el);
  for (const a of ATTRS) {
    const shown = el.getAttribute(a);
    if (shown === null) continue;
    if (!saved) attrOf.set(el, (saved = new Map()));
    let en = saved.get(a);
    if (en === undefined || (shown !== en && shown !== tr(en, "es"))) {
      en = shown;
      saved.set(a, en);
    }
    const out = tr(en, lang);
    if (out !== shown) el.setAttribute(a, out);
  }
}
function walk(root: Node, lang: Lang) {
  if (root.nodeType === Node.TEXT_NODE) return doText(root as Text, lang);
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  doAttrs(root as Element, lang);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n: Node | null;
  while ((n = w.nextNode())) {
    if (n.nodeType === Node.TEXT_NODE) doText(n as Text, lang);
    else doAttrs(n as Element, lang);
  }
}

/**
 * Shows the site in the chosen language: walks the page's words (and aria-labels, placeholders,
 * alts, titles, the tab title) through the Spanish dictionary, and keeps up as React changes the
 * page. A switch crossfades: the page fades out, the words change, it fades back.
 */
export function Translator() {
  const lang = useLang();

  useEffect(() => {
    // the saved choice, on the first load
    document.documentElement.lang = langStore.get() === "es" ? "es" : "en-AU";
  }, []);

  useEffect(() => {
    const apply = () => {
      walk(document.body, lang);
      if (!titleEn || (document.title !== titleEn && document.title !== tr(titleEn, "es"))) titleEn = document.title;
      document.title = tr(titleEn, lang);
    };
    apply();
    let frame = 0;
    const pending = new Set<Node>();
    const observer = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "characterData") pending.add(r.target);
        else if (r.type === "attributes") pending.add(r.target);
        else r.addedNodes.forEach((n) => pending.add(n));
      }
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          observer.disconnect();
          pending.forEach((n) => n.isConnected && walk(n, lang));
          pending.clear();
          if (document.title !== tr(titleEn, lang)) apply();
          observe();
        });
    });
    const observe = () => observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
    observe();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [lang]);

  return null;
}

/** switch, with a short crossfade (none with reduced motion) */
export function switchLang(next: Lang) {
  if (next === langStore.get()) return;
  const html = document.documentElement;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return langStore.set(next);
  html.dataset.langFade = "out";
  window.setTimeout(() => {
    langStore.set(next);
    requestAnimationFrame(() => {
      html.dataset.langFade = "in";
      window.setTimeout(() => delete html.dataset.langFade, 260);
    });
  }, 180);
}
