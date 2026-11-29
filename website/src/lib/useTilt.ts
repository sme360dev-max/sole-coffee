"use client";

import { type RefObject, useEffect } from "react";
import { onTick } from "@/lib/ticker";

/**
 * A small tilt towards the pointer (desktop, fine pointers, no reduced motion):
 * writes --rx / --ry (degrees) and --sx / --sy (0–1, where the pointer is) on
 * the element, eased on the shared rAF loop, only while the pointer is over it
 * and until it has settled back; [data-tilting] marks that time. The CSS
 * applies them with a transform.
 */
export function useTilt(ref: RefObject<HTMLElement | null>, max = 3) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let box = el.getBoundingClientRect();
    const target = { x: 0, y: 0, sx: 0.5, sy: 0.5 };
    const now = { x: 0, y: 0, sx: 0.5, sy: 0.5 };
    let stop: (() => void) | null = null;
    const tick = () => {
      now.x += (target.x - now.x) * 0.1;
      now.y += (target.y - now.y) * 0.1;
      now.sx += (target.sx - now.sx) * 0.1;
      now.sy += (target.sy - now.sy) * 0.1;
      el.style.setProperty("--rx", `${(-now.y * max).toFixed(3)}deg`);
      el.style.setProperty("--ry", `${(now.x * max).toFixed(3)}deg`);
      el.style.setProperty("--sx", now.sx.toFixed(3));
      el.style.setProperty("--sy", now.sy.toFixed(3));
      if (Math.abs(target.x - now.x) < 0.002 && Math.abs(target.y - now.y) < 0.002 && target.x === 0 && target.y === 0) {
        stop?.();
        stop = null;
        // at rest: no transform at all (a transform would trap fixed-position children such as bottom sheets)
        el.removeAttribute("data-tilting");
      }
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      target.sx = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
      target.sy = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));
      target.x = target.sx * 2 - 1;
      target.y = target.sy * 2 - 1;
      el.setAttribute("data-tilting", "");
      if (!stop) stop = onTick(tick);
    };
    const enter = () => {
      box = el.getBoundingClientRect();
    };
    const leave = () => {
      target.x = 0;
      target.y = 0;
      target.sx = 0.5;
      target.sy = 0.5;
      if (!stop) stop = onTick(tick);
    };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave);
    return () => {
      stop?.();
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [ref, max]);
}
