"use client";

import { useEffect, useRef, useState } from "react";
import { crew, site } from "@/lib/content";
import { Picture } from "@/components/Picture";

/** 1. Order: a cup of the crew slides along the counter */
const OrderArt = () => (
  <span className="sh-art sh-art--order">
    <svg className="sh-svg" viewBox="0 0 200 120" aria-hidden="true">
      <rect x="10" y="86" width="180" height="8" rx="2" fill="#ece6dd" />
      <path d="M18 94v20M182 94v20" stroke="#ece6dd" strokeWidth="2" />
      <path className="sh-flutes" d={Array.from({ length: 11 }, (_, k) => `M${28 + k * 15} 98v14`).join("")} />
    </svg>
    <span className="sh-cup">
      <Picture image={crew("sand", "stand")} sizes="64px" alt="" />
    </span>
  </span>
);

/** 2. Get sealed: a burgundy wax seal thunks onto the member card */
const SealArt = () => (
  <span className="sh-art sh-art--seal">
    <svg className="sh-svg" viewBox="0 0 200 120" aria-hidden="true">
      <rect x="38" y="22" width="124" height="80" rx="9" fill="#5b1220" stroke="#b08d57" strokeWidth="1.5" />
      <rect x="44" y="28" width="112" height="68" rx="6" fill="none" stroke="#b08d57" strokeWidth="0.8" opacity="0.7" />
      {[0, 1, 2, 3].map((k) => (
        <circle key={k} cx={66 + k * 22} cy="74" r="8" fill="none" stroke="#c9a56b" strokeWidth="1" opacity="0.6" />
      ))}
    </svg>
    <svg className="sh-wax" viewBox="0 0 60 60" aria-hidden="true">
      <path d="M30 4c6 0 7 4 12 5s9 4 9 9 4 7 4 12-3 8-5 12-3 9-9 10-7 4-11 4-8-3-12-4-9-4-10-9-5-7-5-12 4-8 5-12 5-9 10-10 6-5 12-5z" fill="#7a1a2c" />
      <circle cx="30" cy="31" r="15" fill="none" stroke="#3e0a14" strokeWidth="1.6" opacity="0.7" />
      <text x="30" y="37" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="600" fontSize="18" fill="#4a0c18">
        Ś
      </text>
    </svg>
    <span className="sh-ink" aria-hidden="true" />
  </span>
);

/** 3. The eighth: the cup pops its lid, a few brass strands fly */
const FreeArt = () => (
  <span className="sh-art sh-art--free">
    <svg className="sh-svg" viewBox="0 0 200 120" aria-hidden="true">
      <g className="sh-strands" stroke="#b08d57" strokeWidth="2" strokeLinecap="round" fill="none">
        <path d="M78 34q-8-10-4-20" />
        <path d="M100 26q2-12 10-16" />
        <path d="M122 34q10-8 16-4" />
        <path d="M88 22q-4-8 0-14" />
      </g>
      <path d="M80 50h40l-5 56H85z" fill="#d9b57a" />
      <path d="M84 70h32" stroke="#5b1220" strokeWidth="6" />
      <g className="sh-lid">
        <rect x="76" y="42" width="48" height="9" rx="3" fill="#f3ede2" />
        <rect x="86" y="37" width="28" height="6" rx="3" fill="#f3ede2" />
      </g>
    </svg>
  </span>
);

const ARTS = [OrderArt, SealArt, FreeArt];

/**
 * The Society, how it works: three steps in a row (a big outlined brass 01/02/03, a small drawing,
 * one line), joined by a dotted line a little cup walks along as you scroll. Under them, eight
 * stamp circles: as the section comes into view the first seven are stamped one by one and the
 * eighth turns into a free cup. Phones: the steps stacked, the circles in two rows of four.
 * Reduced motion: all shown, still.
 */
export function SocietyHow() {
  const ref = useRef<HTMLDivElement>(null);
  const walkerRef = useRef<HTMLSpanElement>(null);
  const [inView, setInView] = useState(false);
  const s = site.society;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setInView(true);
        io.disconnect();
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // the little cup walks the dotted line with the scroll (one rAF, passive listener, paused off-screen)
  useEffect(() => {
    const el = ref.current;
    const walker = walkerRef.current;
    if (!el || !walker || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let visible = false;
    const paint = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight + r.height * 0.4)));
      walker.style.setProperty("--walk", p.toFixed(3));
    };
    const onScroll = () => {
      if (visible && !frame) frame = requestAnimationFrame(paint);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      onScroll();
    });
    io.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div ref={ref} className="sh" data-in={inView || undefined} data-testid="society-how">
      <div className="sh-track" aria-hidden="true">
        <span ref={walkerRef} className="sh-walker">
          <span className="sh-walker-fig">
            <Picture image={crew("burgundy", "walk-a")} sizes="40px" alt="" />
          </span>
        </span>
      </div>
      <ol className="sh-steps" data-testid="society-steps">
        {s.steps.map((step, i) => {
          const Art = ARTS[i];
          return (
            <li key={step} className="sh-step" style={{ ["--i" as string]: i }}>
              <span className="sh-n" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <Art />
              <h3 className="sh-title cond">{step}</h3>
              <p className="sh-line">{s.stepLines[i]}</p>
            </li>
          );
        })}
      </ol>
      <ol className="sh-stamps" aria-label={`${s.stampsForReward} stamps, a ${s.reward}`} data-testid="society-stamps">
        {Array.from({ length: s.stampsForReward }, (_, i) => (
          <li key={i} className="sh-stamp" data-free={i === s.stampsForReward - 1 || undefined} style={{ ["--i" as string]: i }}>
            {i === s.stampsForReward - 1 ? (
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <path d="M13 14h14l-2 18H15z" fill="#d9b57a" />
                <rect x="11.5" y="10" width="17" height="4" rx="1.5" fill="#f3ede2" />
              </svg>
            ) : (
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <circle className="sh-wax-dot" cx="20" cy="20" r="14" />
                <text x="20" y="25" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="600" fontSize="14" fill="#4a0c18">
                  Ś
                </text>
              </svg>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
