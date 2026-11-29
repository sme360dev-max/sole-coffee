import type { CSSProperties, ReactNode } from "react";

/** The niche photos' own LED line, measured on the 801×1216 arch crop (scripts/build-images.mjs). */
export const NICHE = { ratio: 801 / 1216, inset: (18 / 801) * 100, bottom: (1196 / 801) * 100 } as const;

type Props = {
  /** width / height of the arch box */
  ratio?: number;
  /** the LED edge-line shows at rest */
  lit?: boolean;
  /** "hover": the light runs round once on hover/focus; "running": it is running now */
  run?: "hover" | "none";
  running?: boolean;
  /** how far inside the edge the LED line sits, in % of the width (to sit on a photo's own LED) */
  inset?: number;
  /** where the line stops at the bottom, in % of the width (defaults to the bottom edge) */
  bottom?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  /** extra layers above the mask (e.g. a label) */
  overlay?: ReactNode;
  testId?: string;
};

/**
 * The venue's arch: a frame rounded at the top, its content masked to it, with
 * the thin warm LED edge-line along it (an SVG path in the arch's own units, so
 * it never distorts). The light can run round it once (stroke-dashoffset).
 */
export function Arch({ ratio = 2 / 3, lit = false, run = "none", running = false, inset = 0.9, bottom, className = "", style, children, overlay, testId }: Props) {
  const w = 100;
  const h = w / ratio;
  const r = w / 2 - inset;
  const end = bottom ?? h;
  const d = `M${inset} ${end}V${w / 2}A${r} ${r} 0 0 1 ${w - inset} ${w / 2}V${end}`;
  return (
    <span
      className={`arch ${className}`.trim()}
      style={{ ["--ratio" as string]: `${ratio}`, ...style }}
      data-lit={lit || undefined}
      data-run={run}
      data-running={running || undefined}
      data-testid={testId}
    >
      <span className="arch-mask">{children}</span>
      <svg className="arch-led" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
        <path className="arch-led-fall" d={d} pathLength={1} transform={`translate(0 1.2)`} />
        <path className="arch-led-base" d={d} pathLength={1} />
        <path className="arch-led-run" d={d} pathLength={1} />
      </svg>
      {overlay}
    </span>
  );
}
