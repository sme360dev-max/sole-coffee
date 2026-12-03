import type { CSSProperties } from "react";
import { Star } from "./Star";

/**
 * The hero's luxe layer (LANDING-HERO-LUXE.md): the art-deco gold frame with its corner labels,
 * the spotlight beam, the gold dust drifting in it, and the diagonal ribbon. All of them are
 * drawn in CSS/SVG and moved by transform and opacity only; the timings live in the CSS.
 */
type S = Readonly<Record<string, string>>;
const vars = (values: Record<string, string | number>) => values as CSSProperties;

/** a stepped art-deco corner (two hairlines, 5px apart, as the frame), a fan and a diamond */
function Corner({ s, at }: { s: S; at: "tl" | "tr" | "bl" | "br" }) {
  return (
    <svg className={s.frameCorner} data-at={at} viewBox="0 0 28 28" aria-hidden="true">
      <path d="M28 .5H12v4H4.5V12H.5v16" pathLength={1} strokeWidth="1" />
      <path d="M28 5.5H17v4H9.5V17h-4v11" pathLength={1} strokeWidth="0.5" />
      <path d="M22.5 9.5A13 13 0 0 1 9.5 22.5" pathLength={1} strokeWidth="0.5" />
      <path className={s.frameDiamond} d="M14.2 11.6l2.6 2.6-2.6 2.6-2.6-2.6z" />
    </svg>
  );
}

/** one stretch of the double line; it draws in from its corner end ("start" or "end") */
function Rail({ s, from, fixed }: { s: S; from: "start" | "end"; fixed?: boolean }) {
  return <span className={s.frameRail} data-from={from} data-fixed={fixed || undefined} />;
}

export type FrameLabels = { tl: string; tr: string; bl: string; br: string };

/**
 * A thin double gold frame inset from the hero's edges, with stepped corners, and a small label
 * on the line at each corner (the line breaks where the label sits).
 */
export function Frame({ s, labels }: { s: S; labels: FrameLabels }) {
  return (
    <div className={s.frame} aria-hidden="true" data-frame="">
      <Corner s={s} at="tl" />
      <Corner s={s} at="tr" />
      <Corner s={s} at="bl" />
      <Corner s={s} at="br" />
      <div className={s.frameEdge} data-edge="top">
        <Rail s={s} from="start" fixed />
        <span className={s.frameLabel}>{labels.tl}</span>
        <Rail s={s} from="start" />
        <Rail s={s} from="end" />
        <span className={s.frameLabel} data-phone-hide="">{labels.tr}</span>
        <Rail s={s} from="end" fixed />
      </div>
      <div className={s.frameEdge} data-edge="bottom">
        <Rail s={s} from="start" fixed />
        <span className={s.frameLabel} data-phone-hide="">{labels.bl}</span>
        <Rail s={s} from="start" />
        <Rail s={s} from="end" />
        <span className={s.frameLabel}>{labels.br}</span>
        <Rail s={s} from="end" fixed />
      </div>
      <div className={s.frameEdge} data-edge="left">
        <Rail s={s} from="start" />
        <Rail s={s} from="end" />
      </div>
      <div className={s.frameEdge} data-edge="right">
        <Rail s={s} from="start" />
        <Rail s={s} from="end" />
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

/** the cream ribbon across the hero's lower third: behind the cup, in front of the letters */
export function Ribbon({ s, words }: { s: S; words: string[] }) {
  const run = (rep: number) => (
    <span className={s.ribbonRun} key={rep}>
      {[0, 1, 2, 3, 4, 5].map((r) =>
        words.map((word) => (
          <span key={`${r}-${word}`} className={s.ribbonWord}>
            {word}
            <Star className={s.ribbonStar} />
          </span>
        )),
      )}
    </span>
  );
  return (
    <div className={s.ribbon} aria-hidden="true">
      <div className={s.ribbonTrack}>
        {run(0)}
        {run(1)}
      </div>
    </div>
  );
}
