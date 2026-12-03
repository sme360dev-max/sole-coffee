/**
 * Hand-drawn doodles (2–3px round strokes, a slightly wobbly line). Each one draws itself in
 * once when it comes into view: its paths run pathLength 0→1 by stroke-dashoffset when the
 * svg gets data-in (LandingMotion's reveals, or the intro fill for the underline).
 * Yellow on wine, wine on cream: the colour comes from the class (currentColor).
 */
const DOODLES = {
  underline: { box: "0 0 300 24", paths: ["M4 15c36-7 78 5 118-2s82-8 122 1c22 4 40 2 52-5"] },
  arrow: { box: "0 0 120 90", paths: ["M6 72c12-30 44-42 54-20 8 18-18 24-16 6 3-24 34-34 64-30", "M95 19l14 10-12 11"] },
  circle: { box: "0 0 120 60", paths: ["M72 6C32 1 4 15 6 32c2 18 44 26 80 20 26-5 34-22 18-36C92 6 66 3 44 9"] },
  star: { box: "0 0 50 50", paths: ["M25 3l6 15 16 2-13 10 5 16-14-9.5L11 45l5.5-16L3.5 19l16-.5z"] },
  squiggle: { box: "0 0 140 16", paths: ["M3 9c10-7 18 6 28-1s18-6 28 1 18 7 28 0 18-6 28 1 16 4 22-3"] },
  steam: { box: "0 0 60 70", paths: ["M12 66c-8-12 8-20 0-32s-4-18 4-28", "M30 62c-8-12 8-20 0-32s-4-18 4-28", "M48 66c-8-12 8-20 0-32s-4-18 4-28"] },
  heart: { box: "0 0 30 28", paths: ["M15 25C4 17 1 10 4 6c3-5 9-4 11 2 2-6 9-7 12-2 3 5-2 12-12 19"] },
} as const;

export type DoodleName = keyof typeof DOODLES;

export function Doodle({ name, className, reveal = true }: { name: DoodleName; className?: string; /** false: something else sets data-in */ reveal?: boolean }) {
  const d = DOODLES[name];
  return (
    <svg className={className} viewBox={d.box} preserveAspectRatio={name === "underline" ? "none" : undefined} aria-hidden="true" focusable="false" data-doodle="" data-reveal={reveal ? "" : undefined}>
      {d.paths.map((path, i) => (
        <path key={i} d={path} pathLength={1} style={{ ["--p" as string]: i }} />
      ))}
    </svg>
  );
}
