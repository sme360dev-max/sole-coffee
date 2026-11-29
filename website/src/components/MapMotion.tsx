"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * The map's motion: [data-drawn] once it comes into view (the CSS draws the streets in and
 * drops the circle or pin), and a small follow of the pointer (8px at most) as --mx/--my, eased
 * on one rAF while the pointer moves over it. Nothing runs with reduced motion.
 */
export function MapMotion({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.setAttribute("data-drawn", "");
        observer.disconnect();
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    observer.observe(el);
    if (reduced || !window.matchMedia("(pointer: fine)").matches) return () => observer.disconnect();

    const target = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let frame = 0;
    const step = () => {
      now.x += (target.x - now.x) * 0.12;
      now.y += (target.y - now.y) * 0.12;
      el.style.setProperty("--mx", now.x.toFixed(2));
      el.style.setProperty("--my", now.y.toFixed(2));
      frame = Math.abs(target.x - now.x) + Math.abs(target.y - now.y) > 0.01 ? requestAnimationFrame(step) : 0;
    };
    const move = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      target.x = ((event.clientX - box.left) / box.width - 0.5) * 2;
      target.y = ((event.clientY - box.top) / box.height - 0.5) * 2;
      if (!frame) frame = requestAnimationFrame(step);
    };
    const leave = () => {
      target.x = 0;
      target.y = 0;
      if (!frame) frame = requestAnimationFrame(step);
    };
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);
  return (
    <span ref={ref} className="pmap-move" data-testid="map-motion">
      {children}
    </span>
  );
}
