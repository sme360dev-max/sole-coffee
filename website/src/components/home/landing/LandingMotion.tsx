"use client";

import { useEffect } from "react";

/**
 * The homepage's little motion: the photos fade up once ([data-reveal] gets data-in), and the
 * loops (the drift, the sheen, the band) pause off screen ([data-loops] gets data-paused).
 * Reduced motion: everything in its final state (the CSS stops the loops).
 */
export function LandingMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-landing]");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.setAttribute("data-motion", "");

    const revealer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-in", "");
          revealer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
    );
    root.querySelectorAll("[data-reveal]").forEach((el) => revealer.observe(el));

    const pauser = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.toggleAttribute("data-paused", !entry.isIntersecting);
    });
    root.querySelectorAll("[data-loops]").forEach((el) => pauser.observe(el));

    return () => {
      revealer.disconnect();
      pauser.disconnect();
      root.removeAttribute("data-motion");
    };
  }, []);
  return null;
}
