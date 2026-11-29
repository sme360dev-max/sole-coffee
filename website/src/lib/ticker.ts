/**
 * The one requestAnimationFrame loop for pointer- and scroll-driven motion.
 * Anything that moves per frame subscribes here. The scroll listener only
 * raises a flag; scrollY is read once at the start of a frame. A tick returns
 * false once it has settled: when every tick has, the loop sleeps until the
 * next scroll or pointer move (and always while the tab is hidden).
 */
type Tick = (now: number, dt: number) => boolean | void;

const subscribers = new Set<Tick>();
let frame = 0;
let last = 0;
let scrolled = true;

export const input = { scrollY: 0, px: 0, py: 0, vw: 1, vh: 1 };

function loop(now: number) {
  frame = 0;
  // a frame's worth of time, capped so a wake-up after a sleep doesn't jump
  const dt = last ? Math.min(64, now - last) : 16.7;
  last = now;
  if (scrolled) {
    scrolled = false;
    input.scrollY = window.scrollY;
  }
  let busy = false;
  for (const tick of subscribers) if (tick(now, dt) !== false) busy = true;
  if (busy && !document.hidden) frame = requestAnimationFrame(loop);
  else last = 0;
}

/** wake the loop up (after a scroll, a pointer move or a subscriber coming back on screen) */
export function wake() {
  if (!frame && subscribers.size && typeof document !== "undefined" && !document.hidden) frame = requestAnimationFrame(loop);
}

let listening = false;
function listen() {
  if (listening) return;
  listening = true;
  const size = () => {
    input.vw = window.innerWidth;
    input.vh = window.innerHeight;
  };
  size();
  input.scrollY = window.scrollY;
  window.addEventListener("resize", size, { passive: true });
  window.addEventListener(
    "scroll",
    () => {
      scrolled = true;
      wake();
    },
    { passive: true },
  );
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      input.px = (event.clientX / input.vw) * 2 - 1;
      input.py = (event.clientY / input.vh) * 2 - 1;
      wake();
    },
    { passive: true },
  );
  document.addEventListener("visibilitychange", wake);
}

/** Subscribe a per-frame function; returns the unsubscribe. */
export function onTick(tick: Tick) {
  listen();
  subscribers.add(tick);
  wake();
  return () => {
    subscribers.delete(tick);
  };
}
