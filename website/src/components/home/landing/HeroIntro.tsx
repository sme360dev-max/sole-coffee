"use client";

import { useLayoutEffect } from "react";

/**
 * The hero's "lights on" entrance plays once per session. The entrance itself is plain CSS
 * (the page's default state); once it has been seen, a small style sheet switches the entrance
 * off so the hero opens straight on its final state.
 *  - a full page load: the inline script runs before the hero is parsed, so there is no flash;
 *  - a client-side visit (a link back home): the layout effect runs before the first paint.
 * Reduced motion never sees the entrance at all (the CSS), so it needs nothing here.
 */
const KEY = "sole-hero-intro";
const STYLE_ID = "sole-hero-seen";

type IntroWindow = Window & { __soleHeroDoc?: boolean };

const script = (css: string) =>
  `(function(){try{window.__soleHeroDoc=true;if(sessionStorage.getItem(${JSON.stringify(KEY)})){var s=document.createElement("style");s.id=${JSON.stringify(STYLE_ID)};s.textContent=${JSON.stringify(css)};document.head.appendChild(s)}else sessionStorage.setItem(${JSON.stringify(KEY)},"1")}catch(e){}})()`;

export function HeroIntro({ seenCss }: { seenCss: string }) {
  useLayoutEffect(() => {
    const hero = document.querySelector<HTMLElement>("[data-hero]");
    if (!hero || hero.hasAttribute("data-intro-checked")) return;
    hero.setAttribute("data-intro-checked", "");
    const w = window as IntroWindow;
    // the first hero of a full load: the inline script has already decided
    if (w.__soleHeroDoc) {
      w.__soleHeroDoc = false;
      return;
    }
    try {
      if (!sessionStorage.getItem(KEY)) return sessionStorage.setItem(KEY, "1");
    } catch {
      return;
    }
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = seenCss;
    document.head.appendChild(style);
  }, [seenCss]);

  return <script dangerouslySetInnerHTML={{ __html: script(seenCss) }} />;
}
