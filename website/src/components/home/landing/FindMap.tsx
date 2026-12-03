import { findMap } from "@/lib/home-landing";

/**
 * Find us: the Visit page's illustrated St Clair map (the same OpenStreetMap drawing,
 * content/map-stclair.json), cropped round the café and recoloured for the homepage:
 * cream lines on wine and a yellow pin. When it comes into view the streets draw in
 * (stroke-dashoffset), then the pin drops on 408 Cheltenham Parade. The whole map opens
 * the directions in Google Maps.
 */
export function FindMap({ href, s }: { href: string; s: Record<string, string> }) {
  const { pin } = findMap;
  return (
    <a className={s.map} href={href} target="_blank" rel="noopener noreferrer" aria-label="Directions to ŚOLE in Google Maps (opens in a new tab)" data-reveal="" data-testid="find-map" data-cursor="Go">
      <svg className={s.mapSvg} viewBox={findMap.viewBox} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path className={s.mapMinor} d={findMap.minor} pathLength={1} />
        <path className={s.mapRail} d={findMap.rail} />
        <g className={s.mapMajor}>
          {findMap.major.map((d, i) => (
            <path key={i} d={d} pathLength={1} />
          ))}
        </g>
        {findMap.labels.map((l) => (
          <text
            key={l.text}
            className={s.mapLabel}
            x={l.x}
            y={l.y}
            transform={"angle" in l && l.angle ? `rotate(${l.angle} ${l.x} ${l.y})` : undefined}
            textAnchor="middle"
          >
            {l.text}
          </text>
        ))}
        <ellipse className={s.mapPinShadow} cx={pin.x} cy={pin.y + 2} rx="11" ry="3.5" />
        <g className={s.mapPin}>
          <path className={s.mapPinBody} d={`M${pin.x} ${pin.y}c-4-10-17-19-17-32a17 17 0 0 1 34 0c0 13-13 22-17 32z`} />
          <circle className={s.mapPinDot} cx={pin.x} cy={pin.y - 32} r="6.5" />
        </g>
      </svg>
      <span className={s.mapCredit}>© OpenStreetMap contributors</span>
    </a>
  );
}
