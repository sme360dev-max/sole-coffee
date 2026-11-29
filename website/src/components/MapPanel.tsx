import map from "@/data/map-stclair.json";
import { business } from "@/lib/content";
import { MapMotion } from "@/components/MapMotion";

/** where a lat/lng falls on the drawing (the same projection as scripts/build-map.mjs) */
function project(lat: number, lng: number) {
  const { bbox, width, height } = map;
  const kx = width / (bbox.e - bbox.w);
  const ky = kx / Math.cos((((bbox.s + bbox.n) / 2) * Math.PI) / 180);
  return { x: (lng - bbox.w) * kx, y: height / 2 - (lat - (bbox.s + bbox.n) / 2) * ky };
}

/**
 * Visit: an illustrated postcard map of St Clair, drawn from OpenStreetMap data at build time
 * (scripts/build-map.mjs → src/data/map-stclair.json), nothing from Google inside. Ivory paper,
 * the streets in thin burgundy lines and Woodville, Torrens and Port Rd heavier, the rail line a
 * dashed brushed-gold line, the parks pale sage, the real places labelled in ŚOLE's type. Seen
 * through the arch window cut into a burgundy panel, with the warm LED line round it.
 *
 * The exact address isn't confirmed yet, so rather than a made-up pin it circles St Clair with a
 * handwritten "somewhere around here · exact spot soon". Once business.json has the location, the
 * ŚOLE arch pin stands there instead. The streets draw in as it comes into view, then the circle
 * (or the pin) drops in; it follows the pointer a little. A click opens Google Maps in a new tab.
 */
export function MapPanel({ href, label }: { href: string; label: string }) {
  const pin = business.location ? project(business.location.lat, business.location.lng) : null;
  return (
    <div className="map" data-testid="visit-map">
      <a className="map-arch" href={href} target="_blank" rel="noreferrer" aria-label={`${label}: open in Google Maps (new tab)`} data-testid="map-link">
        <MapMotion>
          <svg className="pmap" viewBox={`0 0 ${map.width} ${map.height}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Map of ${label}`} data-testid="map-svg">
            <rect className="pmap-paper" width={map.width} height={map.height} />
            {/* the streets and parks spread out from St Clair; the main roads draw along their length */}
            <g className="pmap-reveal" style={{ ["--ax" as string]: `${(map.area.x / map.width) * 100}%`, ["--ay" as string]: `${(map.area.y / map.height) * 100}%` }}>
              <path className="pmap-parks" d={map.parks} />
              <path className="pmap-minor" d={map.minor} />
              <path className="pmap-rail" d={map.rail} />
            </g>
            <g className="pmap-major">
              {map.major.map((d, i) => (
                <path key={i} className="pmap-draw" d={d} pathLength={1} />
              ))}
            </g>
            {map.labels.map((l) => (
              <text
                key={l.text}
                className={"road" in l && l.road ? "pmap-road" : "pmap-place"}
                x={l.x}
                y={l.y}
                transform={"angle" in l && l.angle ? `rotate(${l.angle} ${l.x} ${l.y})` : undefined}
                textAnchor="middle"
              >
                {l.text}
              </text>
            ))}
            {pin ? (
              <g className="pmap-drop" data-testid="map-pin">
                <path className="pmap-pin" d={`M${pin.x - 22} ${pin.y}v-34a22 22 0 0 1 44 0v34z`} />
                <text className="pmap-pin-s" x={pin.x} y={pin.y - 14} textAnchor="middle">
                  Ś
                </text>
              </g>
            ) : (
              <g className="pmap-drop" data-testid="map-area">
                <circle className="pmap-area" cx={map.area.x} cy={map.area.y} r="150" />
                <text className="pmap-note" x={map.area.x + 70} y={map.area.y + 188} textAnchor="middle">
                  <tspan x={map.area.x + 70}>somewhere around here</tspan>
                  <tspan x={map.area.x + 70} dy="34">
                    · exact spot soon ·
                  </tspan>
                </text>
              </g>
            )}
          </svg>
        </MapMotion>
        <svg className="map-wall" viewBox="0 0 400 500" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0H400V500H0Z M14 486V200A186 186 0 0 1 386 200V486Z" fillRule="evenodd" />
          <path className="map-led" d="M15.5 486V200A184.5 184.5 0 0 1 384.5 200V486" />
        </svg>
        <span className="map-credit">© OpenStreetMap contributors</span>
      </a>
    </div>
  );
}
