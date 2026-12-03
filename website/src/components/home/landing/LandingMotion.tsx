"use client";

import { useEffect } from "react";
import { createRipple, type Ripple } from "./ripple";
import { createThrowables, type Throwables } from "./throwables";

/**
 * The homepage's motion, in one place, on one rAF loop that only runs while something
 * is still moving (passive listeners; layout is read only when measuring, never in the loop):
 *  - pointer parallax in the hero and the hero's scroll-out (--px, --py, --hp on the hero): the
 *    layers (wall, soft floats, letters and the cup's shadow on them, sharp floats, cup, the
 *    front piece of the L, big floats, depth-of-field beans) each move at their own depth in CSS;
 *  - a soft warm light follows a fine pointer across the hero, easing behind it;
 *  - the sharp floats near the pointer drift away a little (--rx, --ry on each float);
 *  - the hero cup travels down to the menu title as a fixed layer, scrubbed by scroll
 *    (data-cup on the root: hero / travel / landed). It shrinks and moves out to the right
 *    gutter first, goes down behind the stamps, and is kept clear of the intro statement
 *    by a hard rule; phones and reduced motion skip it;
 *  - the wordmark's curtain split on the way out (--cv on the hero, in the wordmark's own units):
 *    ŚO slides left and LE right, scrubbed by the scroll over the first 70% of the hero;
 *    the cup comes a little toward the viewer (1.06, in CSS) and the journey starts from there;
 *  - the intro statement fills word by word as it scrolls up (opacity on each word);
 *  - the photo stickers, the ending's tiles and its table drift at their own speed (--sy, --sr);
 *  - the custom cursor (fine pointers only);
 *  - fine pointers only: the latte ripple over the cup's foam (WebGL, made once the page is idle),
 *    the steam leaning with the pointer, throwable floats (DRAG), and the tickets' 3D tilt
 *    and foil sheen (a spring per ticket);
 *  - the intro's doodled underline draws once the fill reaches the last word;
 *  - the marquee's speed follows the scroll speed (playbackRate);
 *  - scroll reveals ([data-reveal] gets data-in), and loops pause off screen.
 * Reduced motion: everything in its final state, no loops, no cursor, no travel.
 */
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** the wordmark's viewBox width (WORDMARK_VIEWBOX in Wordmark.tsx, which only runs on the server) */
const WORDMARK_UNITS = 472;
/** how far each half of the wordmark slides on the way out: 18vw, 6vw on phones */
const CURTAIN = { wide: 0.18, phone: 0.06 };
/** the hero cup's scale as the journey starts (it grows to this in CSS over the first 10%) */
const CUP_LIFT = 1.06;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function LandingMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-landing]");
    const hero = root?.querySelector<HTMLElement>("[data-hero]");
    if (!root || !hero) return;
    const html = document.documentElement;

    const reveals = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) {
      reveals.forEach((el) => el.setAttribute("data-in", ""));
      return;
    }
    root.setAttribute("data-motion", "");

    /* ── reveals, and loops that pause off screen ── */
    const revealer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-in", "");
          revealer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 },
    );
    reveals.forEach((el) => revealer.observe(el));

    const visible = new Set<Element>();
    const pauser = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        entry.target.toggleAttribute("data-paused", !entry.isIntersecting);
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
    });
    root.querySelectorAll("[data-loops]").forEach((el) => pauser.observe(el));
    const tracks = Array.from(root.querySelectorAll<HTMLElement>("[data-marquee]")).flatMap((el) => el.getAnimations());

    /* ── measured layout (document coordinates) ── */
    const dish = root.querySelector<HTMLElement>("[data-dish]");
    const slot = root.querySelector<HTMLElement>("[data-cup-slot]");
    const clone = root.querySelector<HTMLElement>("[data-cup-travel]");
    const floats = Array.from(hero.querySelectorAll<HTMLElement>("[data-float]")).map((el) => ({ el, x: 0, y: 0, rx: 0, ry: 0 }));
    const wide = window.matchMedia("(min-width: 700px)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const m = { heroH: hero.offsetHeight, heroTop: 0, vh: window.innerHeight, vw: window.innerWidth, unit: 1, travel: false, d: { x: 0, y: 0, w: 1, h: 1 }, s: { x: 0, y: 0, w: 1 } };
    const title = hero.querySelector<HTMLElement>("h1");
    let curtain = -1;
    const fill = root.querySelector<HTMLElement>("[data-fill]");
    const words = fill ? Array.from(fill.querySelectorAll<HTMLElement>("[data-word]")).map((el) => ({ el, v: -1 })) : [];
    const fillAt = { top: 0, bottom: 0, right: 0 };
    const stickerEls = Array.from(root.querySelectorAll<HTMLElement>("[data-sticker]")).map((el) => ({ el, f: Number(el.dataset.sticker) || 0.2, y: 0, last: NaN }));

    function measure() {
      const sy = window.scrollY;
      m.heroH = hero!.offsetHeight;
      m.heroTop = hero!.getBoundingClientRect().top + sy;
      m.vh = window.innerHeight;
      m.vw = window.innerWidth;
      // the wordmark's units per CSS pixel (its layout width, without the scroll-out scale)
      m.unit = WORDMARK_UNITS / Math.max(1, title?.offsetWidth ?? 1);
      for (const f of floats) {
        const r = f.el.getBoundingClientRect();
        f.x = r.left + r.width / 2;
        f.y = r.top + sy + r.height / 2;
      }
      if (fill) {
        const r = fill.getBoundingClientRect();
        fillAt.top = r.top + sy;
        fillAt.bottom = r.bottom + sy;
        fillAt.right = r.right;
      }
      for (const st of stickerEls) {
        // the sticker's resting place: its parent's box plus its own offset (its transform excluded)
        const r = st.el.getBoundingClientRect();
        const current = Number.parseFloat(st.el.style.getPropertyValue("--sy")) || 0;
        st.y = r.top + sy + r.height / 2 - current;
      }
      m.travel = Boolean(wide.matches && dish && slot && clone);
      if (m.travel) {
        const d = dish!.getBoundingClientRect();
        const s = slot!.getBoundingClientRect();
        m.d = { x: d.left + d.width / 2, y: d.top + sy + d.height / 2, w: d.width, h: d.height };
        m.s = { x: s.left + s.width / 2, y: s.top + sy + s.height / 2, w: slot!.offsetWidth };
        clone!.style.width = `${d.width}px`;
      } else {
        setCup(null);
      }
      throwables?.measure();
      schedule();
    }

    let cupState: string | null = null;
    function setCup(state: "hero" | "travel" | "landed" | null) {
      if (state === cupState) return;
      cupState = state;
      if (state) root!.setAttribute("data-cup", state);
      else root!.removeAttribute("data-cup");
    }

    /* ── the cursor ── */
    const cursor = root.querySelector<HTMLElement>("[data-cursor-el]");
    const cursorLabel = cursor?.querySelector<HTMLElement>("[data-cursor-label]");
    const cursorOn = Boolean(cursor && fine.matches);
    if (cursorOn) html.setAttribute("data-landing-cursor", "");
    let cursorMode = "";
    function setMode(mode: string, label = "") {
      if (!cursor || mode + label === cursorMode) return;
      cursorMode = mode + label;
      cursor.dataset.mode = mode;
      if (cursorLabel) cursorLabel.textContent = label;
    }
    const onOver = (event: PointerEvent) => {
      if (!cursorOn || event.pointerType !== "mouse") return;
      const target = event.target as Element | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return setMode("hidden");
      if (throwables && target?.closest("[data-drag]")) return setMode("label", "Drag");
      const ring = target?.closest("[data-cursor='ring']");
      if (ring) return setMode("ring");
      const action = target?.closest<HTMLElement>("a[href], button, [role='button']");
      if (action) {
        const named = action.dataset.cursor;
        const href = action.getAttribute("href") ?? "";
        return setMode("label", named ?? (href.startsWith("/book") ? "Book" : "Go"));
      }
      setMode("dot");
    };
    const onLeave = () => setMode("hidden");

    /* ── fine pointers: throwable floats, the latte ripple, the steam's lean, the tickets' tilt ── */
    const keepClear = Array.from(hero.querySelectorAll<HTMLElement>("[data-keep-clear]"));
    const throwables: Throwables | null = fine.matches && wide.matches ? createThrowables(hero, floats.map((f) => f.el), keepClear, () => schedule()) : null;

    const dishHost = dish?.querySelector<HTMLElement>("[data-ripple-host]");
    const dishImg = dishHost?.querySelector<HTMLImageElement>("img");
    let ripple: Ripple | null = null;
    let rippleState: "none" | "making" | "ready" | "failed" = "none";
    let rippleLive = false;
    let lastDish: { x: number; y: number } | null = null;
    const makeRipple = () => {
      if (rippleState !== "none" || !fine.matches || !dishHost || !dishImg) return;
      rippleState = "making";
      const build = () =>
        createRipple(dishHost, dishImg).then((made) => {
          ripple = made;
          rippleState = made ? "ready" : "failed";
          // a pointer already over the foam starts the ripple straight away
          if (made && lastDish && made.point(lastDish.x, lastDish.y)) {
            rippleLive = true;
            schedule();
          }
        });
      if (dishImg.complete) build();
      else dishImg.addEventListener("load", build, { once: true });
    };
    const onDish = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !fine.matches) return;
      lastDish = { x: event.clientX, y: event.clientY };
      if (rippleState === "none") return makeRipple();
      if (ripple && ripple.point(event.clientX, event.clientY)) {
        rippleLive = true;
        schedule();
      }
    };
    // build it ahead of the first hover: once the page has settled if the hero is still on screen
    // (never in the middle of a scroll further down), otherwise as soon as a pointer comes into the hero
    const makeIfHero = () => {
      if (window.scrollY < m.heroH * 0.8) makeRipple();
    };
    const hasIdle = "requestIdleCallback" in window;
    const idleId = !fine.matches ? 0 : hasIdle ? window.requestIdleCallback(makeIfHero, { timeout: 2500 }) : window.setTimeout(makeIfHero, 1200);
    if (fine.matches) hero.addEventListener("pointerenter", makeRipple, { passive: true });
    dish?.addEventListener("pointermove", onDish, { passive: true });

    const light = fine.matches ? hero.querySelector<HTMLElement>("[data-pointer-light]") : null;
    const lit = { x: 0, y: 0, on: false };

    const steam = hero.querySelector<HTMLElement>("[data-steam]");
    const lean = { v: 0, target: 0, lastX: NaN };

    type Tilt = { el: HTMLElement; box: DOMRect | null; tx: number; ty: number; x: number; y: number; vx: number; vy: number };
    const tilts: Tilt[] = fine.matches ? Array.from(root.querySelectorAll<HTMLElement>("[data-tilt]")).map((el) => ({ el, box: null, tx: 0, ty: 0, x: 0, y: 0, vx: 0, vy: 0 })) : [];
    const tiltOf = (event: PointerEvent) => tilts.find((t) => t.el === event.currentTarget);
    const onTiltEnter = (event: PointerEvent) => {
      const t = tiltOf(event);
      if (!t || event.pointerType !== "mouse") return;
      t.box = t.el.getBoundingClientRect();
      t.el.setAttribute("data-sheen", "");
    };
    const onTiltMove = (event: PointerEvent) => {
      const t = tiltOf(event);
      if (!t || !t.box || event.pointerType !== "mouse") return;
      const nx = clamp01((event.clientX - t.box.left) / t.box.width);
      const ny = clamp01((event.clientY - t.box.top) / t.box.height);
      t.tx = (0.5 - ny) * 16;
      t.ty = (nx - 0.5) * 16;
      t.el.style.setProperty("--sx", nx.toFixed(3));
      schedule();
    };
    const onTiltLeave = (event: PointerEvent) => {
      const t = tiltOf(event);
      if (!t) return;
      t.tx = t.ty = 0;
      t.box = null;
      t.el.removeAttribute("data-sheen");
      schedule();
    };
    for (const t of tilts) {
      t.el.addEventListener("pointerenter", onTiltEnter, { passive: true });
      t.el.addEventListener("pointermove", onTiltMove, { passive: true });
      t.el.addEventListener("pointerleave", onTiltLeave, { passive: true });
    }

    const underline = fill?.querySelector<HTMLElement>("[data-doodle]");

    /* ── the loop ── */
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, cx: -100, cy: -100, ex: -100, ey: -100, seen: false };
    let lastY = window.scrollY;
    let speed = 0;
    let rate = 1;
    let frame = 0;
    let lastT = performance.now();

    function schedule() {
      if (!frame) frame = requestAnimationFrame(tick);
    }

    function tick(now: number) {
      frame = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      const y = window.scrollY;
      const hp = clamp01(y / Math.max(1, m.heroH));
      speed += (Math.abs(y - lastY) - speed) * 0.2;
      lastY = y;
      let moving = speed > 0.05;

      // hero parallax
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;
      hero!.style.setProperty("--hp", hp.toFixed(4));
      if (hp < 1) {
        hero!.style.setProperty("--px", pointer.x.toFixed(4));
        hero!.style.setProperty("--py", pointer.y.toFixed(4));
      }
      moving ||= Math.abs(pointer.tx - pointer.x) > 0.001 || Math.abs(pointer.ty - pointer.y) > 0.001;

      // the curtain split: eased in and out, scrubbed both ways
      const cp = clamp01(hp / 0.7);
      const cv = Math.round(cp * cp * (3 - 2 * cp) * (wide.matches ? CURTAIN.wide : CURTAIN.phone) * m.vw * m.unit * 100) / 100;
      if (cv !== curtain) {
        curtain = cv;
        hero!.style.setProperty("--cv", String(cv));
      }

      // floats drift away from the pointer (120px radius, up to 18px)
      if (cursorOn && hp < 1) {
        for (const f of floats) {
          if (throwables?.busy(f.el)) continue;
          const dx = f.x - pointer.cx;
          const dy = f.y - y - pointer.cy;
          const dist = Math.hypot(dx, dy) || 1;
          const push = pointer.seen && dist < 120 ? (1 - dist / 120) * 18 : 0;
          const tx = (dx / dist) * push;
          const ty = (dy / dist) * push;
          const nx = f.rx + (tx - f.rx) * 0.12;
          const ny = f.ry + (ty - f.ry) * 0.12;
          if (Math.abs(nx - f.rx) > 0.02 || Math.abs(ny - f.ry) > 0.02) {
            f.rx = nx;
            f.ry = ny;
            f.el.style.setProperty("--rx", `${nx.toFixed(2)}px`);
            f.el.style.setProperty("--ry", `${ny.toFixed(2)}px`);
            moving = true;
          }
        }
      }

      // the intro statement fills word by word between 80% and 35% of the viewport, in reading order
      if (words.length) {
        const p = clamp01((m.vh * 0.8 - (fillAt.top - y)) / (m.vh * 0.45));
        const W = 4; // each word eases over a short window, so the fill reads as a sweep
        const n = words.length;
        for (let i = 0; i < n; i++) {
          const f = clamp01((p * (n + W) - i) / W);
          const v = Math.round((0.18 + 0.82 * f * f * (3 - 2 * f)) * 100) / 100;
          if (v !== words[i].v) {
            words[i].v = v;
            words[i].el.style.opacity = String(v);
          }
        }
        if (underline && words[n - 1].v >= 1 && !underline.hasAttribute("data-in")) underline.setAttribute("data-in", "");
      }

      // the stickers drift at their own speed and turn a little with the scroll
      for (const st of stickerEls) {
        const off = (st.y - y - m.vh / 2) * -st.f;
        if (Math.abs(off) > m.vh * 1.5 || Math.abs(off - st.last) < 0.3) continue;
        st.last = off;
        st.el.style.setProperty("--sy", `${off.toFixed(1)}px`);
        st.el.style.setProperty("--sr", `${(off * 0.04).toFixed(2)}deg`);
      }

      // the warm light follows the pointer across the hero, easing behind it
      if (light && pointer.seen && hp < 1) {
        const tx = pointer.cx;
        const ty = pointer.cy + y - m.heroTop;
        if (!lit.on) {
          lit.on = true;
          lit.x = tx;
          lit.y = ty;
          hero!.setAttribute("data-lit", "");
        }
        lit.x += (tx - lit.x) * 0.09;
        lit.y += (ty - lit.y) * 0.09;
        light.style.transform = `translate3d(${lit.x.toFixed(1)}px, ${lit.y.toFixed(1)}px, 0)`;
        moving ||= Math.abs(tx - lit.x) > 0.3 || Math.abs(ty - lit.y) > 0.3;
      }

      // the floats in flight
      if (throwables) moving = throwables.step(dt, now) || moving;

      // the latte ripple
      if (ripple && rippleLive) {
        rippleLive = ripple.frame(now);
        moving ||= rippleLive;
      }

      // the steam leans toward where the pointer is heading, then straightens
      if (steam) {
        lean.target *= 0.9;
        lean.v += (lean.target - lean.v) * 0.08;
        if (Math.abs(lean.v) > 0.02 || Math.abs(lean.target) > 0.02) {
          steam.style.transform = `rotate(${lean.v.toFixed(2)}deg)`;
          moving = true;
        }
      }

      // the tickets' tilt: a spring toward the pointer, a springy return on leave
      for (const t of tilts) {
        const ax = (t.tx - t.x) * 0.12;
        const ay = (t.ty - t.y) * 0.12;
        t.vx = (t.vx + ax) * 0.74;
        t.vy = (t.vy + ay) * 0.74;
        if (Math.abs(t.vx) < 0.002 && Math.abs(t.vy) < 0.002 && Math.abs(t.tx - t.x) < 0.01 && Math.abs(t.ty - t.y) < 0.01) {
          if (t.x !== t.tx || t.y !== t.ty) {
            t.x = t.tx;
            t.y = t.ty;
            t.el.style.transform = t.x || t.y ? `perspective(900px) rotateX(${t.x.toFixed(2)}deg) rotateY(${t.y.toFixed(2)}deg)` : "";
          }
          continue;
        }
        t.x += t.vx;
        t.y += t.vy;
        t.el.style.transform = `perspective(900px) rotateX(${t.x.toFixed(2)}deg) rotateY(${t.y.toFixed(2)}deg)`;
        moving = true;
      }

      // the cup's journey to the menu title
      if (m.travel) {
        const start = m.heroH * 0.1;
        const end = Math.max(start + 1, m.s.y - m.vh * 0.45);
        const p = clamp01((y - start) / (end - start));
        if (p <= 0) setCup("hero");
        else if (p >= 1) setCup("landed");
        else {
          setCup("travel");
          const t = easeInOut(p);
          const fromX = m.d.x + pointer.x * 10;
          const fromY = m.d.y - y + hp * 0.26 * m.vh;
          const toX = m.s.x;
          const toY = m.s.y - y;
          const vw = window.innerWidth;
          const small = m.s.w / m.d.w;
          // out to the right gutter (shrinking) → down behind the stamps → across to the slot
          const gx = (fillAt.right + vw) / 2;
          // it shrinks first (clear of the hero's buttons), then slides out to the gutter
          const a = clamp01(t / 0.32);
          const b = clamp01((t - 0.1) / 0.3);
          const c = clamp01((t - 0.8) / 0.2);
          const ease = (v: number) => v * v * (3 - 2 * v);
          let cx = c > 0 ? gx + (toX - gx) * ease(c) : fromX + (gx - fromX) * ease(b);
          // it starts at the hero cup's own lifted scale, so the hand-over has no jump
          const scale = CUP_LIFT + (small * 1.12 - CUP_LIFT) * ease(a) + (small - small * 1.12) * ease(c);
          // a soft little settle as it lands: dips a few px, then comes to rest
          const settle = p > 0.84 ? Math.sin(((p - 0.84) / 0.16) * Math.PI) * 7 : 0;
          const cy = fromY + (toY - fromY) * t + settle;
          // the hard rule: near the statement, the whole cup stays right of it
          const halfW = (m.d.w * scale) / 2;
          const halfH = (m.d.h * scale) / 2;
          const gap = Math.max(fillAt.top - y - (cy + halfH), cy - halfH - (fillAt.bottom - y), 0);
          const minX = fillAt.right + 24 + halfW;
          if (cx < minX) cx += (minX - cx) * clamp01(1 - gap / 80);
          clone!.style.transform = `translate3d(${(cx - m.d.w / 2).toFixed(1)}px, ${(cy - m.d.h / 2).toFixed(1)}px, 0) rotate(${(-12 * t).toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        }
      }

      // the cursor follows with gentle easing
      if (cursorOn && cursor && pointer.seen) {
        pointer.ex += (pointer.cx - pointer.ex) * 0.24;
        pointer.ey += (pointer.cy - pointer.ey) * 0.24;
        cursor.style.transform = `translate3d(${pointer.ex.toFixed(1)}px, ${pointer.ey.toFixed(1)}px, 0)`;
        moving ||= Math.abs(pointer.cx - pointer.ex) > 0.2 || Math.abs(pointer.cy - pointer.ey) > 0.2;
      }

      // the marquee's speed
      const target = 1 + Math.min(speed * 0.09, 2.6);
      rate += (target - rate) * 0.12;
      if (tracks.length && [...visible].some((el) => el.hasAttribute("data-marquee-band"))) {
        for (const animation of tracks) animation.playbackRate = rate;
      }
      moving ||= Math.abs(rate - 1) > 0.01;

      if (moving) schedule();
    }

    const hp0 = () => window.scrollY / Math.max(1, m.heroH);
    const onScroll = () => schedule();
    const onPointer = (event: PointerEvent) => {
      if (!fine.matches || event.pointerType !== "mouse") return;
      pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
      if (!Number.isNaN(lean.lastX) && hp0() < 1) lean.target = Math.max(-9, Math.min(9, lean.target + (event.clientX - lean.lastX) * 0.18));
      lean.lastX = event.clientX;
      pointer.cx = event.clientX;
      pointer.cy = event.clientY;
      if (!pointer.seen) {
        pointer.seen = true;
        pointer.ex = event.clientX;
        pointer.ey = event.clientY;
        if (cursorOn) setMode("dot");
      }
      schedule();
    };

    const resize = new ResizeObserver(() => measure());
    resize.observe(root);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    if (cursorOn) {
      document.addEventListener("pointerover", onOver, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave, { passive: true });
    }
    document.fonts?.ready.then(measure);
    window.addEventListener("load", measure);
    measure();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("load", measure);
      document.removeEventListener("pointerover", onOver);
      dish?.removeEventListener("pointermove", onDish);
      hero.removeEventListener("pointerenter", makeRipple);
      if (idleId && hasIdle) window.cancelIdleCallback(idleId);
      else if (idleId) window.clearTimeout(idleId);
      hero.removeAttribute("data-lit");
      hero.style.removeProperty("--cv");
      for (const t of tilts) {
        t.el.removeEventListener("pointerenter", onTiltEnter);
        t.el.removeEventListener("pointermove", onTiltMove);
        t.el.removeEventListener("pointerleave", onTiltLeave);
        t.el.style.transform = "";
      }
      throwables?.destroy();
      (ripple as Ripple | null)?.destroy();
      if (steam) steam.style.transform = "";
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
      revealer.disconnect();
      pauser.disconnect();
      resize.disconnect();
      html.removeAttribute("data-landing-cursor");
      root.removeAttribute("data-motion");
      root.removeAttribute("data-cup");
    };
  }, []);
  return null;
}
