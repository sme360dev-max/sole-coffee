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

type Foil = { sheenClassName: string };

/** the two halves of the curtain split on the way out: ŚO slides left, LE slides right */
const LEFT = wordmarkLetters.slice(0, 2).join("");
const RIGHT = wordmarkLetters.slice(2).join("");
export const halfOf = (i: number) => (i < 2 ? "l" : "r");

/**
 * The foil press: the letters pressed into heavy paper. Crisp, with no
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

/** the sheen's band: one rect, moved by CSS */
function Sheen({ className }: { className: string }) {
  return <rect className={className} x="0" y="30" width="58" height="182" fill="url(#sole-foil)" data-sheen-band="" />;
}

/** The whole wordmark, pressed in foil, with the sheen running across the letters. */
export function Wordmark({ className, letterClassName, foil }: { className?: string; letterClassName?: string; foil?: Foil }) {
  return (
    <svg className={className} viewBox={WORDMARK_VIEWBOX} fill="currentColor" role="img" aria-label="ŚOLE">
      <defs>
        {/* the letters, by half, so the sheen follows the curtain split */}
        <clipPath id="sole-letters">
          <path d={LEFT} data-half="l" />
          <path d={RIGHT} data-half="r" />
        </clipPath>
        {foil && <FoilDefs />}
      </defs>
      {wordmarkLetters.map((letter, i) => (
        <path key={i} d={letter} className={letterClassName} data-half={halfOf(i)} filter={foil ? "url(#sole-press)" : undefined} style={{ ["--i" as string]: i }} />
      ))}
      {foil && (
        <g clipPath="url(#sole-letters)" aria-hidden="true">
          <Sheen className={foil.sheenClassName} />
        </g>
      )}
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
