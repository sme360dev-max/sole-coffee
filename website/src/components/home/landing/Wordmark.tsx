import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * The official ŚOLE wordmark (public/brand/wordmark-sole.svg), read at build time
 * and split into its four letters so they can rise in one by one. The outlines are
 * the asset's own, unchanged; only the colour (currentColor) and the crop differ.
 */
const svg = readFileSync(path.join(process.cwd(), "public", "brand", "wordmark-sole.svg"), "utf8");
const d = [...svg.matchAll(/\sd="([^"]+)"/g)].map((match) => match[1]).join("");
/** each letter starts with an absolute M; the accent and counters are relative moves inside it */
export const wordmarkLetters = d.split(/(?=M)/).filter(Boolean);
/** the outlines' bounds (measured): x 14.4–481, y 41.7–202.4 */
export const WORDMARK_VIEWBOX = "12 39 472 166";

/**
 * Where the hero cup sits over the wordmark on wide screens, in the wordmark's own units
 * (the stage sizes both from --W: the dish is 37% wide, 19% down; the wordmark 4% down).
 */
const CUP = { x: 160.7, y: 81.5, w: 174.6, h: 148.9 };
/**
 * The piece of the L that stands in front of the saucer: its stem below the handle and its
 * foot. The edge follows the cup's body and the underside of its handle (a hair outside them),
 * so the cup stays in front of the L and only the saucer's right rim passes behind it.
 */
const L_FRONT = "M268 189.7L277.4 189.7L286.1 184.1L291.3 178.9L295.2 172.3L298 168.8L309.1 162.1L384 162.1L384 206L268 206Z";
/**
 * The cup's cast shadow: the cut-out of its body and handle (the saucer is a flat plate and
 * throws nothing onto the letters), offset down-right (light from the upper left).
 * BODY_H: how far down the cut-out the body and handle reach, in the wordmark's units.
 */
const CAST = { dx: 13, dy: 12 };
const BODY_H = 87;

type Cast = { src: string; className: string };
/** the foil finish both layers share: the press (emboss) filter and the sheen's moving band */
type Foil = { sheenClassName: string };

/** the two halves of the curtain split on the way out: ŚO slides left, LE slides right */
const LEFT = wordmarkLetters.slice(0, 2).join("");
const RIGHT = wordmarkLetters.slice(2).join("");
export const halfOf = (i: number) => (i < 2 ? "l" : "r");

/** The cup's soft shadow: the cut-out, darkened and blurred; the caller clips it to letters. */
function CupCast({ cast }: { cast: Cast }) {
  const x = CUP.x + CAST.dx;
  const y = CUP.y + CAST.dy;
  return (
    <g className={cast.className} aria-hidden="true">
      <g filter="url(#sole-cast)">
        <image href={cast.src} x={x} y={y} width={CUP.w} height={CUP.h} clipPath="url(#sole-cup-body)" preserveAspectRatio="none" />
      </g>
    </g>
  );
}

/** the filter and the body crop, shared by both layers (the front layer comes later in the page) */
function CastDefs() {
  return (
    <>
      <filter id="sole-cast" x="-15%" y="-15%" width="130%" height="140%" colorInterpolationFilters="sRGB">
        {/* deep wine, at 30% of the cut-out's alpha, then softened */}
        <feColorMatrix type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.02  0 0 0 0 0.04  0 0 0 0.3 0" />
        <feGaussianBlur stdDeviation="3.6" />
      </filter>
      <clipPath id="sole-cup-body">
        <rect x={CUP.x + CAST.dx} y={CUP.y + CAST.dy} width={CUP.w} height={BODY_H} />
      </clipPath>
    </>
  );
}

/**
 * The foil press, shared by both layers: the letters pressed into heavy paper. Crisp, with no
 * blur: a light line inside the top edges, a warm shade inside the bottom edges (each the
 * letter's own shape minus itself moved a hair), and a fine shadow just under them.
 * The sheen: a narrow champagne band that sweeps across the letters (light from the upper left).
 */
function FoilDefs() {
  return (
    <>
      <filter id="sole-press" x="-4%" y="-6%" width="108%" height="114%" colorInterpolationFilters="sRGB">
        <feOffset in="SourceAlpha" dy="1.1" result="down" />
        <feComposite in="SourceAlpha" in2="down" operator="out" result="topEdge" />
        <feFlood floodColor="#fffaf0" floodOpacity="0.95" />
        <feComposite in2="topEdge" operator="in" result="hi" />
        <feOffset in="SourceAlpha" dy="-1.3" result="up" />
        <feComposite in="SourceAlpha" in2="up" operator="out" result="bottomEdge" />
        <feFlood floodColor="#9c7a3c" floodOpacity="0.6" />
        <feComposite in2="bottomEdge" operator="in" result="lo" />
        <feOffset in="SourceAlpha" dx="0.5" dy="1.4" result="drop" />
        <feComposite in="drop" in2="SourceAlpha" operator="out" result="under" />
        <feFlood floodColor="#1e040a" floodOpacity="0.4" />
        <feComposite in2="under" operator="in" result="shade" />
        <feMerge>
          <feMergeNode in="shade" />
          <feMergeNode in="SourceGraphic" />
          <feMergeNode in="lo" />
          <feMergeNode in="hi" />
        </feMerge>
      </filter>
      <linearGradient id="sole-foil" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#9c7a3c" stopOpacity="0" />
        <stop offset="0.28" stopColor="#9c7a3c" stopOpacity="0.55" />
        <stop offset="0.44" stopColor="#d9b77c" stopOpacity="0.95" />
        <stop offset="0.52" stopColor="#f3dfae" stopOpacity="1" />
        <stop offset="0.62" stopColor="#d9b77c" stopOpacity="0.9" />
        <stop offset="1" stopColor="#9c7a3c" stopOpacity="0" />
      </linearGradient>
    </>
  );
}

/** the sheen's band: one rect, moved by CSS (the same animation in both layers keeps them in step) */
function Sheen({ className }: { className: string }) {
  return <rect className={className} x="0" y="30" width="58" height="182" fill="url(#sole-foil)" data-sheen-band="" />;
}

/** The back layer: the whole wordmark, pressed in foil, with the cup's shadow falling on the letters. */
export function Wordmark({ className, letterClassName, cast, foil }: { className?: string; letterClassName?: string; cast?: Cast; foil?: Foil }) {
  return (
    <svg className={className} viewBox={WORDMARK_VIEWBOX} fill="currentColor" role="img" aria-label="ŚOLE">
      <defs>
        {/* the letters, by half, so the shadow and the sheen follow the curtain split */}
        <clipPath id="sole-letters">
          <path d={LEFT} data-half="l" />
          <path d={RIGHT} data-half="r" />
        </clipPath>
        {cast && <CastDefs />}
        {foil && <FoilDefs />}
      </defs>
      {wordmarkLetters.map((letter, i) => (
        <path key={i} d={letter} className={letterClassName} data-half={halfOf(i)} filter={foil ? "url(#sole-press)" : undefined} style={{ ["--i" as string]: i }} />
      ))}
      {cast && (
        <g clipPath="url(#sole-letters)">
          <CupCast cast={cast} />
        </g>
      )}
      {foil && (
        <g clipPath="url(#sole-letters)" aria-hidden="true">
          <Sheen className={foil.sheenClassName} />
        </g>
      )}
    </svg>
  );
}

/**
 * The front layer: the same official L outline, clipped to the piece the saucer passes behind.
 * It rises in with the back L (same letter, same delay), so the two always line up. The cup's
 * handle shades the top of this piece too, so the shadow runs on across both layers; the press
 * and the sheen run on across it as well, and it slides with the right half of the curtain.
 */
export function WordmarkFront({ className, letterClassName, cast, foil }: { className?: string; letterClassName?: string; cast?: Cast; foil?: Foil }) {
  return (
    <svg className={className} viewBox={WORDMARK_VIEWBOX} fill="currentColor" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="sole-l-front">
          <path d={L_FRONT} />
        </clipPath>
        <clipPath id="sole-l">
          <path d={wordmarkLetters[2]} />
        </clipPath>
      </defs>
      <g clipPath="url(#sole-l-front)" data-half="r">
        <path d={wordmarkLetters[2]} className={letterClassName} filter={foil ? "url(#sole-press)" : undefined} style={{ ["--i" as string]: 2 }} />
        {cast && (
          <g clipPath="url(#sole-l)">
            <CupCast cast={cast} />
          </g>
        )}
        {foil && (
          <g clipPath="url(#sole-l)">
            <Sheen className={foil.sheenClassName} />
          </g>
        )}
      </g>
    </svg>
  );
}

/** The Ś on its own, from the same official outlines (the emblem in the badge and the accents). */
export const S_VIEWBOX = "14 39 76 166";
export function Emblem({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={S_VIEWBOX} fill="currentColor" aria-hidden="true">
      <path d={wordmarkLetters[0]} />
    </svg>
  );
}
