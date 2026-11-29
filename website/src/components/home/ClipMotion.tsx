"use client";

import { useEffect } from "react";
import { input, onTick } from "@/lib/ticker";

/** smootherstep: zero speed and zero acceleration at both ends, no linear stretch */
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
/** the share of the gap closed per 60fps frame; made frame-rate independent below */
const FOLLOW = 0.12;

/**
 * Drives the clip stage from one value. The scroll target (0 → 1 over about a
 * screen of scrolling, half a screen on phones) is followed with a lerp, so
 * quick wheel ticks glide instead of stepping; the eased result is written to
 * --p on the pinned stage, and the CSS moves every cup, sticker and line from
 * it with transform/opacity only. On fine pointers the cups drift with the
 * pointer (--mx/--my, 10px at most). One rAF loop (lib/ticker), only while the
 * stage is on screen and still moving: once settled it sleeps until the next
 * scroll. [data-moving] (and with it will-change) is on only while it moves.
 * Reduced motion: no in-between, the stage switches at the halfway point.
 */
export function ClipMotion() {
  useEffect(() => {
    const stage = document.getElementById("clip");
    const pin = stage?.querySelector<HTMLElement>(".clip-pin");
    if (!stage || !pin) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = window.matchMedia("(pointer: fine)").matches && !reduced;
    const spanFor = () => Math.max(1, window.innerHeight * (window.innerWidth < 768 ? 0.55 : 0.95));
    let span = spanFor();
    const target = () => Math.max(0, Math.min(1, input.scrollY / span));
    let raw = target();
    let lastP = -1;
    const smooth = { x: 0, y: 0 };
    let lastX = 9;
    let lastY = 9;
    let moving = false;

    const write = (p: number) => {
      if (Math.abs(p - lastP) < 0.0002) return;
      lastP = p;
      pin.style.setProperty("--p", p.toFixed(4));
      pin.toggleAttribute("data-sauce", p > 0.55);
      // the cups stop turning from the first scroll, so the charcoal cup leaves from where it is
      pin.toggleAttribute("data-scrolled", p > 0.0005);
    };
    const setMoving = (on: boolean) => {
      if (on === moving) return;
      moving = on;
      pin.toggleAttribute("data-moving", on);
    };

    const tick = (_now: number, dt: number) => {
      const goal = target();
      let busy = false;
      if (reduced) {
        write(goal > 0.5 ? 1 : 0);
      } else {
        const k = 1 - Math.pow(1 - FOLLOW, dt / 16.67);
        raw += (goal - raw) * k;
        if (Math.abs(goal - raw) < 0.0005) raw = goal;
        else busy = true;
        write(ease(raw));
        setMoving(busy || (raw > 0 && raw < 1 && Math.abs(goal - raw) > 0));
      }
      if (pointer) {
        const kp = 1 - Math.pow(1 - 0.07, dt / 16.67);
        smooth.x += (input.px - smooth.x) * kp;
        smooth.y += (input.py - smooth.y) * kp;
        if (Math.abs(smooth.x - lastX) > 0.002 || Math.abs(smooth.y - lastY) > 0.002) {
          lastX = smooth.x;
          lastY = smooth.y;
          pin.style.setProperty("--mx", smooth.x.toFixed(3));
          pin.style.setProperty("--my", smooth.y.toFixed(3));
          busy = true;
        }
      }
      if (!busy) setMoving(false);
      return busy;
    };

    let stop: (() => void) | null = null;
    const observer = new IntersectionObserver(([entry]) => {
      stage.toggleAttribute("data-offscreen", !entry.isIntersecting);
      if (entry.isIntersecting && !stop) stop = onTick(tick);
      else if (!entry.isIntersecting && stop) {
        stop();
        stop = null;
        setMoving(false);
      }
    });
    observer.observe(stage);
    const resize = () => {
      span = spanFor();
    };
    window.addEventListener("resize", resize, { passive: true });
    write(reduced ? (raw > 0.5 ? 1 : 0) : ease(raw));
    return () => {
      stop?.();
      observer.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);
  return null;
}
