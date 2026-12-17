import type { CSSProperties } from "react";

/**
 * The hero's luxe layer (LANDING-HERO-LUXE.md): the two corner labels,
 * the spotlight beam, and the gold dust drifting in it. All of them are
 * drawn in CSS/SVG and moved by transform and opacity only; the timings live in the CSS.
 */
type S = Readonly<Record<string, string>>;
const vars = (values: Record<string, string | number>) => values as CSSProperties;

export type FrameLabels = { tl: string; tr: string; bl: string; br: string };

/**
 * The two small labels at the hero's bottom corners. (The gold frame round the hero, its corner
 * ornaments and the two top labels are gone: the owner wants the hero without them.)
 */
export function Frame({ s, labels }: { s: S; labels: FrameLabels }) {
  return (
    <div className={s.frame} aria-hidden="true" data-frame="">
      <div className={s.frameEdge} data-edge="bottom">
        <span className={s.frameLabel} data-phone-hide="">{labels.bl}</span>
        <span className={s.frameGap} />
        <span className={s.frameLabel}>{labels.br}</span>
      </div>
    </div>
  );
}

/** a small seeded random, so the dust is the same on every build (and never a hydration diff) */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The gold dust: 36 motes (15 on phones), 1–3px, mostly inside the spotlight's cone,
 * each drifting slowly up and sideways on its own loop.
 */
const rand = seeded(408);
const motes = Array.from({ length: 36 }, () => {
  const y = 0.08 + rand() * 0.86; // down the beam (0 top, 1 at the cup)
  const inside = rand() < 0.86;
  const spread = (0.1 + 0.34 * y) * (inside ? 1 : 1.5); // the cone widens toward the cup
  const x = 0.5 + (rand() * 2 - 1) * spread * 0.5;
  const size = 1 + rand() * 2;
  return {
    x: +(x * 100).toFixed(2),
    y: +(y * 100).toFixed(2),
    size: +size.toFixed(2),
    o: +(0.2 + rand() * 0.4).toFixed(2),
    dx: Math.round((rand() * 2 - 1) * 26),
    dy: -Math.round(36 + rand() * 70),
    t: +(9 + rand() * 9).toFixed(1),
    delay: -+(rand() * 18).toFixed(1),
    soft: rand() < 0.2,
  };
});
export const DUST_PHONE = 15;

export function GoldDust({ s }: { s: S }) {
  return (
    <div className={s.dust} aria-hidden="true">
      {motes.map((m, i) => (
        <i
          key={i}
          className={s.mote}
          data-soft={m.soft || undefined}
          data-phone-hide={i >= DUST_PHONE || undefined}
          style={vars({ "--mx": m.x, "--my": m.y, "--ms": `${m.size}px`, "--mo": m.o, "--mdx": `${m.dx}px`, "--mdy": `${m.dy}px`, "--mt": `${m.t}s`, "--md": `${m.delay}s` })}
        />
      ))}
    </div>
  );
}

/** the spotlight: a soft cone of warm light from the top centre down to the cup */
export function Beam({ s }: { s: S }) {
  return (
    <div className={s.beamWrap} aria-hidden="true">
      <div className={s.beam} />
    </div>
  );
}
