"use client";

import { type ReactNode, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { menuItem } from "@/lib/content";
import { BACK_COVER, FIRST_PRINTED, pageLabels, pageOf, pageSlugs, printedPages } from "@/lib/menu-book";
import { ItemSheet } from "@/components/ItemSheet";
import { MenuToolbar } from "@/components/MenuToolbar";
import { BackPage, CoverPage, JourneyPage, PrintedPage } from "@/components/MenuPages";
import { CartButton } from "@/components/CartButton";

/** two pages side by side from here up; one page at a time below (menu.css uses the same width) */
const WIDE = "(min-width: 1280px)";
/** a page's turn, with the stagger of several pages turning together */
const TURN = 700;
const STAGGER = 45;
/** air between the sticky header and the top of the book or its toolbar */
const GAP = 12;
/** where the sticky header ends (0 if there is none) */
const navBottom = () => Math.max(0, document.querySelector(".nav")?.getBoundingClientRect().bottom ?? 0);

type Book = { page: number; from: number; turning: boolean; found: string };
const CLOSED: Book = { page: 0, from: 0, turning: false, found: "" };

/** which spread a page is on: 0 the closed cover, 1 The Journey and Breakfast, … 4 Bar and the back cover */
const spreadOf = (page: number) => Math.ceil(page / 2);
const SHEETS = Array.from({ length: spreadOf(BACK_COVER) + 1 }, (_, i) => i);

/** a press that starts on something to use is never a page turn */
const INTERACTIVE = "button, a, input, select, textarea, label, [role=button]";
const onControl = (target: EventTarget | null) => target instanceof Element && target.closest(INTERACTIVE) !== null;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const scrolling = () => (calm() ? "auto" : "smooth") as ScrollBehavior;

/** The open page, outside React so the URL (#breakfast) can be read once the page is in the browser. */
function createBook() {
  let state = CLOSED;
  let timer = 0;
  const listeners = new Set<() => void>();
  const set = (next: Partial<Book>) => {
    state = { ...state, ...next };
    listeners.forEach((listener) => listener());
  };
  return {
    get: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** the page in the address, without turning to it */
    fromUrl() {
      const page = pageOf(window.location.hash);
      if (page !== state.page) set({ page, from: page, turning: false, found: "" });
    },
    go(to: number, found: string) {
      if (to === state.page) return set({ found });
      const hash = pageSlugs[to] ? `#${pageSlugs[to]}` : "";
      window.history.replaceState(null, "", window.location.pathname + window.location.search + hash);
      set({ page: to, from: state.page, turning: !calm(), found });
      window.clearTimeout(timer);
      timer = window.setTimeout(() => set({ turning: false }), TURN + STAGGER * 4 + 40);
    },
  };
}

const onWide = (listener: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};

const Chevron = ({ back = false }: { back?: boolean }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={back ? "M14.5 5 7.5 12l7 7" : "m9.5 5 7 7-7 7"} />
  </svg>
);

/**
 * The menu as the café's printed booklet, lying on a table. Five sheets of paper turn on the spine;
 * each has a front and a back, so a turning page shows what is printed on its other side. On phones
 * the same pages are read one at a time.
 */
export function MenuApp({ mark }: { mark: ReactNode }) {
  const [store] = useState(createBook);
  const { page, from, turning, found } = useSyncExternalStore(store.subscribe, store.get, () => CLOSED);
  const wide = useSyncExternalStore(
    onWide,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
  const [openId, setOpenId] = useState("");
  const stageRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const spread = spreadOf(page);
  const fromSpread = spreadOf(from);

  useLayoutEffect(() => {
    store.fromUrl();
    window.addEventListener("hashchange", store.fromUrl);
    return () => window.removeEventListener("hashchange", store.fromUrl);
  }, [store]);

  // first load (a #page link, a reload, back): the browser may land a little way down, with the
  // search box half under the header. With the book already in view from the top, stay at the top;
  // otherwise put the toolbar whole, just under the header. Never once the reader has moved.
  useEffect(() => {
    let moved = false;
    const stop = () => {
      moved = true;
    };
    const settle = () => {
      const bar = barRef.current;
      const stage = stageRef.current;
      if (moved || !bar || !stage) return;
      const nav = navBottom();
      const barBox = bar.getBoundingClientRect();
      const cut = barBox.top < nav + GAP - 1 && barBox.bottom > nav;
      if (!window.location.hash && !cut) return;
      const stageTop = stage.getBoundingClientRect().top + window.scrollY;
      const target = stageTop < window.innerHeight * 0.6 ? 0 : Math.max(0, barBox.top + window.scrollY - nav - GAP);
      if (Math.abs(window.scrollY - target) >= 1) window.scrollTo({ top: target, behavior: "auto" });
    };
    const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    inputs.forEach((type) => window.addEventListener(type, stop, { passive: true, once: true }));
    // a #page link: this decides where the page lands, not the browser's own anchor jump or its
    // restored scroll, which may come after the first settle; so settle again after each of them
    const restoring = window.history.scrollRestoration;
    if (window.location.hash) window.history.scrollRestoration = "manual";
    let quiet = 0;
    const onScroll = () => {
      window.cancelAnimationFrame(quiet);
      quiet = window.requestAnimationFrame(settle);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const done = window.setTimeout(() => window.removeEventListener("scroll", onScroll), 1200);
    settle();
    const frame = window.requestAnimationFrame(settle);
    const later = [350, 900].map((ms) => window.setTimeout(settle, ms));
    window.addEventListener("load", settle);
    window.addEventListener("pageshow", settle);
    return () => {
      inputs.forEach((type) => window.removeEventListener(type, stop));
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(quiet);
      later.forEach((timer) => window.clearTimeout(timer));
      window.clearTimeout(done);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("load", settle);
      window.removeEventListener("pageshow", settle);
      window.history.scrollRestoration = restoring;
    };
  }, []);

  const goTo = (to: number, dish = "") => {
    store.go(to, dish);
    if (dish) return;
    // the page's top 12px under the header when it has scrolled under it (never further down), and
    // no toolbar left half under the header: it ends up either whole below it or wholly behind it
    const stage = stageRef.current?.getBoundingClientRect();
    const bar = barRef.current?.getBoundingClientRect();
    if (!stage || !bar) return;
    const nav = navBottom();
    const clear = nav + GAP;
    let by = 0;
    if (stage.top < clear - 1) {
      by = stage.top - clear;
      if (bar.bottom - by > nav) by = bar.top - clear;
    } else if (bar.top < clear - 1 && bar.bottom > nav) {
      by = bar.top - clear;
    }
    if (Math.abs(by) >= 1) window.scrollTo({ top: window.scrollY + by, behavior: scrolling() });
  };
  const atStart = page === 0;
  const atEnd = wide ? spread === spreadOf(BACK_COVER) : page === BACK_COVER;
  const next = () => {
    if (!atEnd) goTo(wide ? spread * 2 + 1 : page + 1);
  };
  const prev = () => {
    if (!atStart) goTo(wide ? Math.max(0, spread * 2 - 3) : page - 1);
  };

  const keys = useRef({ next, prev });
  useEffect(() => {
    keys.current = { next, prev };
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      if ((event.target as HTMLElement).closest?.("input, select, textarea") || document.querySelector("[role=dialog]")) return;
      if (event.key === "ArrowRight") keys.current.next();
      else if (event.key === "ArrowLeft") keys.current.prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // a dish found by the search: bring it into view once its page has turned
  useEffect(() => {
    if (!found || turning) return;
    stageRef.current?.querySelector("[data-found]")?.scrollIntoView({ block: "center", behavior: scrolling() });
  }, [found, turning]);

  const content = (n: number): ReactNode => {
    if (n === 0) return <CoverPage mark={mark} />;
    if (n === 1) return <JourneyPage mark={mark} />;
    if (n === BACK_COVER) return <BackPage mark={mark} />;
    return <PrintedPage page={printedPages[n - FIRST_PRINTED]} onOpen={setOpenId} found={found} />;
  };

  // two pages up: the open spread and, while turning, every page in between
  const low = turning ? Math.min(spread, fromSpread) : spread;
  const high = turning ? Math.max(spread, fromSpread) : spread;
  const face = (n: number, side: "front" | "back") => (
    <div
      className="mb-face"
      data-side={side}
      data-now={n === page || undefined}
      data-out={(turning && n === from && n !== page) || undefined}
      data-show={(n >= low * 2 - 1 && n <= high * 2) || undefined}
      inert={wide ? spreadOf(n) !== spread && n !== spread * 2 : n !== page}
      role="group"
      aria-label={pageLabels[n]}
      data-testid={`page-${pageSlugs[n] || "cover"}`}
    >
      {content(n)}
      <span className="mb-shade" aria-hidden="true" />
    </div>
  );

  const turner = (place: "top" | "bottom") => (
    <div className={`mb-turn mb-turn--${place}`}>
      <button type="button" onClick={prev} disabled={atStart} data-testid={`menu-prev-${place}`}>
        <Chevron back /> Prev
      </button>
      <button type="button" onClick={next} disabled={atEnd} data-testid={`menu-next-${place}`}>
        Next <Chevron />
      </button>
    </div>
  );

  const item = openId ? menuItem(openId) : undefined;
  const firstMoving = spread > fromSpread ? fromSpread : fromSpread - 1;

  return (
    <div className="mb">
      <div className="mb-bar" ref={barRef}>
        <MenuToolbar page={page} goTo={goTo} onPick={(entry) => goTo(entry.page, entry.key)} />
        <div className="mb-bar-end">
          {turner("top")}
          <CartButton inline />
        </div>
      </div>
      <p className="sr-only" role="status">
        {wide && spread > 0 ? `${pageLabels[spread * 2 - 1]} and ${pageLabels[spread * 2]}` : pageLabels[page]}
      </p>
      <div
        className="mb-stage"
        ref={stageRef}
        data-testid="menu-book"
        onTouchStart={(event) => {
          if (onControl(event.target)) {
            touch.current = null;
            return;
          }
          const finger = event.touches[0];
          touch.current = event.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null;
        }}
        onTouchEnd={(event) => {
          const start = touch.current;
          touch.current = null;
          if (!start || onControl(event.target)) return;
          const dx = event.changedTouches[0].clientX - start.x;
          const dy = event.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
          if (dx < 0) next();
          else prev();
        }}
      >
        <div className="mb-book" data-spread={spread} data-turning={turning || undefined} data-opening={(turning && fromSpread === 0) || undefined} data-dir={page >= from ? "next" : "prev"}>
          <span className="mb-shadow" aria-hidden="true" />
          <span className="mb-edge mb-edge--l" aria-hidden="true" style={{ ["--n" as string]: spread }} />
          <span className="mb-edge mb-edge--r" aria-hidden="true" style={{ ["--n" as string]: SHEETS.length - 1 - spread }} />
          {SHEETS.map((i) => {
            const turned = i < spread;
            const moving = turning && turned !== i < fromSpread;
            return (
              <div
                key={i}
                className="mb-sheet"
                data-turned={turned || undefined}
                data-moving={moving || undefined}
                style={{ ["--z" as string]: turned ? i + 1 : SHEETS.length - i, ["--wait" as string]: `${moving ? Math.abs(i - firstMoving) * STAGGER : 0}ms` }}
              >
                {face(i * 2, "front")}
                {i * 2 < BACK_COVER && face(i * 2 + 1, "back")}
              </div>
            );
          })}
          <span className="mb-staples" aria-hidden="true" />
          {page === 0 && <button type="button" className="mb-open" onClick={() => goTo(1)} aria-label="Open the menu" data-testid="menu-open" />}
        </div>
      </div>
      {turner("bottom")}
      {item && <ItemSheet item={item} onClose={() => setOpenId("")} />}
    </div>
  );
}
