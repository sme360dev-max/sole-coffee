/**
 * The hero's floating ingredients, made throwable (fine pointers only): grab one, drag it and
 * let go. It keeps its release velocity, slows with friction, bounces off the hero's edges
 * with damping and spins a little with its travel. After 4s at rest (sooner if it came to
 * rest over the wordmark or the buttons) it eases home and resumes its idle float.
 * A small velocity loop, stepped from LandingMotion's single rAF; no physics engine.
 * Each float's offset from home is written as --dx / --dy / --dr on the float itself.
 */

type Box = { left: number; top: number; right: number; bottom: number };

type Body = {
  el: HTMLElement;
  /** home centre and half size, in hero coordinates (its offset excluded) */
  hx: number;
  hy: number;
  hw: number;
  hh: number;
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  mode: "home" | "drag" | "fly" | "return";
  restAt: number;
  grab: { px: number; py: number; x: number; y: number; t: number; id: number } | null;
};

const FRICTION = 1.6; // per second
const BOUNCE = 0.55;
const IDLE_MS = 4000;
const BLOCKED_IDLE_MS = 700;
const MAX_SPEED = 2600; // px/s

export type Throwables = {
  measure(): void;
  /** advance one frame; returns true while anything is moving */
  step(dt: number, now: number): boolean;
  /** true while this float is held or flying (the repel effect leaves it alone) */
  busy(el: Element): boolean;
  destroy(): void;
};

export function createThrowables(hero: HTMLElement, els: HTMLElement[], blockers: HTMLElement[], wake: () => void): Throwables {
  const bodies: Body[] = els.map((el) => ({ el, hx: 0, hy: 0, hw: 0, hh: 0, x: 0, y: 0, r: 0, vx: 0, vy: 0, mode: "home", restAt: 0, grab: null }));
  let bounds = { w: 0, h: 0 };
  let blocked: Box[] = [];

  const write = (b: Body) => {
    b.el.style.setProperty("--dx", `${b.x.toFixed(1)}px`);
    b.el.style.setProperty("--dy", `${b.y.toFixed(1)}px`);
    b.el.style.setProperty("--dr", `${b.r.toFixed(2)}deg`);
  };

  function measure() {
    const h = hero.getBoundingClientRect();
    bounds = { w: h.width, h: h.height };
    for (const b of bodies) {
      const r = b.el.getBoundingClientRect();
      // the rect includes the current offset: take it back out
      b.hx = r.left + r.width / 2 - h.left - b.x;
      b.hy = r.top + r.height / 2 - h.top - b.y;
      b.hw = r.width / 2;
      b.hh = r.height / 2;
    }
    blocked = blockers.map((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left - h.left, top: r.top - h.top, right: r.right - h.left, bottom: r.bottom - h.top };
    });
  }

  const onDown = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const b = bodies.find((body) => body.el === event.currentTarget);
    if (!b) return;
    event.preventDefault();
    b.el.setPointerCapture(event.pointerId);
    b.mode = "drag";
    b.vx = b.vy = 0;
    b.grab = { px: event.clientX, py: event.clientY, x: b.x, y: b.y, t: performance.now(), id: event.pointerId };
    b.el.setAttribute("data-thrown", "");
    b.el.setAttribute("data-grabbing", "");
    wake();
  };
  const onMove = (event: PointerEvent) => {
    const b = bodies.find((body) => body.el === event.currentTarget);
    if (!b || b.mode !== "drag" || !b.grab || event.pointerId !== b.grab.id) return;
    const now = performance.now();
    const nx = b.grab.x + event.clientX - b.grab.px;
    const ny = b.grab.y + event.clientY - b.grab.py;
    const dt = Math.max(8, now - b.grab.t) / 1000;
    // the release velocity: a short moving average of the drag
    b.vx += ((nx - b.x) / dt - b.vx) * 0.5;
    b.vy += ((ny - b.y) / dt - b.vy) * 0.5;
    b.x = nx;
    b.y = ny;
    b.grab.t = now;
    wake();
  };
  const onUp = (event: PointerEvent) => {
    const b = bodies.find((body) => body.el === event.currentTarget);
    if (!b || b.mode !== "drag") return;
    if (b.el.hasPointerCapture(event.pointerId)) b.el.releasePointerCapture(event.pointerId);
    // a drag that stopped before release keeps no stale velocity
    if (b.grab && performance.now() - b.grab.t > 90) b.vx = b.vy = 0;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > MAX_SPEED) {
      b.vx *= MAX_SPEED / speed;
      b.vy *= MAX_SPEED / speed;
    }
    b.mode = "fly";
    b.restAt = performance.now();
    b.grab = null;
    b.el.removeAttribute("data-grabbing");
    wake();
  };
  for (const b of bodies) {
    b.el.addEventListener("pointerdown", onDown);
    b.el.addEventListener("pointermove", onMove, { passive: true });
    b.el.addEventListener("pointerup", onUp);
    b.el.addEventListener("pointercancel", onUp);
  }

  const overBlocker = (b: Body) => {
    const cx = b.hx + b.x;
    const cy = b.hy + b.y;
    return blocked.some((k) => cx + b.hw * 0.6 > k.left && cx - b.hw * 0.6 < k.right && cy + b.hh * 0.6 > k.top && cy - b.hh * 0.6 < k.bottom);
  };

  function step(dt: number, now: number) {
    let moving = false;
    for (const b of bodies) {
      if (b.mode === "home") continue;
      moving = true;
      if (b.mode === "drag") {
        b.r += (b.vx * 0.012 - b.r) * 0.08;
        write(b);
        continue;
      }
      if (b.mode === "fly") {
        const decay = Math.exp(-FRICTION * dt);
        b.vx *= decay;
        b.vy *= decay;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        // the hero's edges, with damping
        const minX = b.hw - b.hx;
        const maxX = bounds.w - b.hw - b.hx;
        const minY = b.hh - b.hy;
        const maxY = bounds.h - b.hh - b.hy;
        if (b.x < minX) { b.x = minX; b.vx = Math.abs(b.vx) * BOUNCE; }
        if (b.x > maxX) { b.x = maxX; b.vx = -Math.abs(b.vx) * BOUNCE; }
        if (b.y < minY) { b.y = minY; b.vy = Math.abs(b.vy) * BOUNCE; }
        if (b.y > maxY) { b.y = maxY; b.vy = -Math.abs(b.vy) * BOUNCE; }
        // it spins with its travel
        b.r += b.vx * dt * 0.06;
        const speed = Math.hypot(b.vx, b.vy);
        if (speed > 30) b.restAt = now;
        const wait = overBlocker(b) ? BLOCKED_IDLE_MS : IDLE_MS;
        if (now - b.restAt > wait) b.mode = "return";
        write(b);
        continue;
      }
      // return: ease home (and upright), then hand back to the idle float
      b.x += (0 - b.x) * Math.min(1, dt * 5);
      b.y += (0 - b.y) * Math.min(1, dt * 5);
      b.r += (0 - b.r) * Math.min(1, dt * 5);
      if (Math.abs(b.x) < 0.5 && Math.abs(b.y) < 0.5 && Math.abs(b.r) < 0.2) {
        b.x = b.y = b.r = b.vx = b.vy = 0;
        b.mode = "home";
        b.el.removeAttribute("data-thrown");
      }
      write(b);
    }
    return moving;
  }

  return {
    measure,
    step,
    busy: (el) => bodies.some((b) => b.el === el && b.mode !== "home"),
    destroy() {
      for (const b of bodies) {
        b.el.removeEventListener("pointerdown", onDown);
        b.el.removeEventListener("pointermove", onMove);
        b.el.removeEventListener("pointerup", onUp);
        b.el.removeEventListener("pointercancel", onUp);
        b.el.removeAttribute("data-thrown");
        b.el.removeAttribute("data-grabbing");
        b.el.style.removeProperty("--dx");
        b.el.style.removeProperty("--dy");
        b.el.style.removeProperty("--dr");
      }
    },
  };
}
