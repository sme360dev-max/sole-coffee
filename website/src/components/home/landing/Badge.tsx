import { S_VIEWBOX, wordmarkLetters } from "./Wordmark";

/**
 * The rotating circular badge, as a deep red wax seal with a raised gold-foil rim:
 * "COFFEE HOUSE & BAR ✱ ST CLAIR ✱" in gold round the official Ś in gold foil.
 * The words are fitted to their arcs (textLength) and the stars are drawn, so the ring
 * closes exactly in any font. Only the ring (and the glint on the rim) turns; the Ś stays upright.
 * The spin wrapper turns too, but only while hovered (fine pointers), so the ring speeds up
 * without a jump and slows back down where it is.
 */
const R = 76;
const C = 2 * Math.PI * R;
// arc lengths along the ring, clockwise from the top
const A = { start: 10, length: 0.52 * C };
const B = { start: A.start + A.length + 0.1 * C, length: 0.2 * C };
const starAt = (s: number) => {
  const t = s / R;
  return { x: 100 + (R + 5.6) * Math.sin(t), y: 100 - (R + 5.6) * Math.cos(t), deg: (t * 180) / Math.PI };
};
const stars = [starAt(A.start + A.length + 0.05 * C), starAt(B.start + B.length + (C - (B.start + B.length) + A.start) / 2)];

type BadgeStyles = Readonly<Record<string, string>>;

/** champagne foil: highlight, champagne, shadow, champagne */
function FoilStops() {
  return (
    <>
      <stop offset="0" stopColor="#f3dfae" />
      <stop offset="0.42" stopColor="#d9b77c" />
      <stop offset="0.7" stopColor="#9c7a3c" />
      <stop offset="1" stopColor="#d9b77c" />
    </>
  );
}

export function Badge({ words, s }: { words: [string, string] | string[]; s: BadgeStyles }) {
  return (
    <div className={s.badge} role="img" aria-label={`${words.join(", ")}`}>
      <span className={s.badgeDisc} aria-hidden="true" />
      <span className={s.badgeSpin} aria-hidden="true">
        <span className={s.badgeGlint} />
        <svg className={s.badgeRing} viewBox="0 0 200 200">
          <defs>
            <path id="landing-badge-ring" d={`M100 ${100 - R} a${R} ${R} 0 1 1 -0.01 0`} fill="none" />
            <linearGradient id="landing-badge-foil" x1="0" y1="0" x2="1" y2="1">
              <FoilStops />
            </linearGradient>
          </defs>
          <text fontSize="15.5" letterSpacing="1.5" fill="url(#landing-badge-foil)">
            <textPath href="#landing-badge-ring" startOffset={A.start} textLength={A.length} lengthAdjust="spacingAndGlyphs">{words[0].toUpperCase()}</textPath>
          </text>
          <text fontSize="15.5" letterSpacing="1.5" fill="url(#landing-badge-foil)">
            <textPath href="#landing-badge-ring" startOffset={B.start} textLength={B.length} lengthAdjust="spacingAndGlyphs">{words[1].toUpperCase()}</textPath>
          </text>
          {stars.map((star, i) => (
            <g key={i} transform={`translate(${star.x.toFixed(2)} ${star.y.toFixed(2)}) rotate(${star.deg.toFixed(1)}) scale(0.42)`} fill="#d9b77c">
              <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.6" />
              <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.6" transform="rotate(60)" />
              <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.6" transform="rotate(120)" />
            </g>
          ))}
        </svg>
      </span>
      {/* the official Ś, in gold foil (lit from the upper left) */}
      <svg className={s.badgeEmblem} viewBox={S_VIEWBOX} aria-hidden="true">
        <defs>
          <linearGradient id="landing-badge-s" x1="0" y1="0" x2="0.7" y2="1">
            <FoilStops />
          </linearGradient>
        </defs>
        <path d={wordmarkLetters[0]} fill="url(#landing-badge-s)" />
      </svg>
    </div>
  );
}
