import { useId } from "react";
import { image } from "@/lib/content";

const wax = image("wax-seal");
const srcSet = (ext: string) => wax.widths.map((w) => `${wax.file}-${w}.${ext} ${w}w`).join(", ");

/**
 * A burgundy wax seal with ŚOLE's Ś pressed into it. The wax is a photo of a
 * blank seal; the letter is live SVG, raised out of the wax by a highlight on
 * its upper-left edges and a shadow on its lower-right ones (the light comes
 * from the upper left, as everywhere on the site). `pressing` plays the press
 * once: down onto the paper with a small squash.
 */
export function WaxSeal({
  tilt = 0,
  pressing = false,
  size,
  sizes = "72px",
  className = "",
  testId,
}: {
  tilt?: number;
  pressing?: boolean;
  /** CSS width of the seal; by default it fills its box */
  size?: string;
  sizes?: string;
  className?: string;
  testId?: string;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <span
      className={`wax ${pressing ? "wax--press" : ""} ${className}`.trim()}
      style={{ ["--tilt" as string]: `${tilt}deg`, ...(size ? { width: size } : {}) }}
      data-testid={testId}
      data-seal=""
    >
      <span className="wax-shadow" aria-hidden="true" />
      <picture>
        <source type="image/avif" srcSet={srcSet("avif")} sizes={sizes} />
        <img src={`${wax.file}-${wax.widths.at(-1)}.webp`} width={wax.width} height={wax.height} alt="" decoding="async" draggable={false} />
      </picture>
      <svg className="wax-letter" viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8e2536" />
            <stop offset="1" stopColor="#5e1020" />
          </linearGradient>
          <filter id={`${id}-f`} x="-10%" y="-10%" width="120%" height="120%">
            <feOffset in="SourceAlpha" dx="1.1" dy="1.3" result="down" />
            <feFlood floodColor="#1c0408" floodOpacity="0.7" />
            <feComposite in2="down" operator="in" result="shade" />
            <feOffset in="SourceAlpha" dx="-0.8" dy="-0.9" result="up" />
            <feFlood floodColor="#ffd6dc" floodOpacity="0.42" />
            <feComposite in2="up" operator="in" result="light" />
            <feMerge>
              <feMergeNode in="shade" />
              <feMergeNode in="light" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <text x="50" y="68" textAnchor="middle" fontSize="54" fill={`url(#${id}-g)`} filter={`url(#${id}-f)`}>
          Ś
        </text>
      </svg>
    </span>
  );
}
