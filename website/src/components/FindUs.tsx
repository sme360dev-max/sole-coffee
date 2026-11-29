"use client";

import { useEffect, useRef, useState } from "react";
import map from "@/data/map-stclair.json";
import { crew, findUs } from "@/lib/content";
import { Demo } from "@/components/Demo";
import { Picture } from "@/components/Picture";

/** 1. St Clair: the illustrated map; the ŚOLE pin drops onto the area (the exact spot is not confirmed yet) */
function MapScene() {
  const { area } = map;
  // a square crop round St Clair
  const size = 1100;
  const vb = `${area.x - size / 2} ${area.y - size / 2} ${size} ${size}`;
  return (
    <svg className="fu-svg fu-map" viewBox={vb} aria-hidden="true">
      <rect className="pmap-paper" x={area.x - size} y={area.y - size} width={size * 2} height={size * 2} />
      <path className="pmap-parks" d={map.parks} />
      <path className="pmap-minor" d={map.minor} />
      <path className="pmap-rail" d={map.rail} />
      {map.major.map((d, i) => (
        <path key={i} className="pmap-major-line" d={d} />
      ))}
      <circle className="fu-area" cx={area.x} cy={area.y} r="150" />
      <g className="fu-pin" style={{ transformOrigin: `${area.x}px ${area.y}px` }}>
        <ellipse className="fu-pin-shadow" cx={area.x} cy={area.y + 6} rx="40" ry="10" />
        <path className="fu-pin-body" d={`M${area.x - 46} ${area.y}v-80a46 46 0 0 1 92 0v80z`} />
        <text className="fu-pin-s" x={area.x} y={area.y - 36} textAnchor="middle">
          Ś
        </text>
      </g>
    </svg>
  );
}

/** 2. The shopfront: floor-to-ceiling windows and the deep burgundy wall; the lines draw in, the wall fills, the lights come on */
function ShopScene() {
  return (
    <svg className="fu-svg fu-shop" viewBox="0 0 400 400" aria-hidden="true">
      <rect className="fu-sky" width="400" height="400" />
      {/* the wall fills with burgundy once the lines are in */}
      <rect className="fu-wall-fill" x="40" y="90" width="320" height="250" />
      {/* the interior light, behind the glass */}
      <g className="fu-glow">
        <rect x="70" y="128" width="78" height="212" />
        <rect x="161" y="128" width="78" height="212" />
        <rect x="252" y="128" width="78" height="212" />
      </g>
      <g className="fu-lines">
        <path pathLength={1} d="M20 340H380" />
        <path pathLength={1} d="M40 340V90H360V340" />
        <path pathLength={1} d="M30 90H370V74H30Z" />
        <path pathLength={1} d="M70 340V128H148V340M161 340V128H239V340M252 340V128H330V340" />
        <path pathLength={1} d="M109 128V340M200 128V340M291 128V340" />
        <path pathLength={1} d="M70 160H148M161 160H239M252 160H330" />
      </g>
      {/* the lamps inside, small and warm */}
      <g className="fu-lamps">
        <circle cx="109" cy="180" r="5" />
        <circle cx="200" cy="180" r="5" />
        <circle cx="291" cy="180" r="5" />
      </g>
    </svg>
  );
}

/** 3. Inside: the white fluted counter under the lit arches, a cup of the crew behind it waving */
function InsideScene() {
  return (
    <div className="fu-inside">
      <svg className="fu-svg" viewBox="0 0 400 400" aria-hidden="true">
        <rect className="fu-room" width="400" height="400" />
        {/* three arches in the burgundy wall, their LED edge-lines lighting one by one */}
        {[70, 200, 330].map((x, i) => (
          <g key={x} className="fu-arch" style={{ ["--a" as string]: i }}>
            <path className="fu-arch-niche" d={`M${x - 46} 250V120A46 46 0 0 1 ${x + 46} 120V250Z`} />
            <path className="fu-arch-led" pathLength={1} d={`M${x - 46} 250V120A46 46 0 0 1 ${x + 46} 120V250`} />
          </g>
        ))}
        <rect className="fu-floor" y="330" width="400" height="70" />
      </svg>
      <span className="fu-barista">
        <Picture image={crew("sand", "wave")} sizes="(max-width: 899px) 30vw, 140px" alt="" />
      </span>
      <svg className="fu-svg fu-counter-svg" viewBox="0 0 400 400" aria-hidden="true">
        {/* the white fluted counter: a marble top, vertical ribbing */}
        <rect className="fu-counter" x="40" y="262" width="320" height="86" />
        <path className="fu-flutes" d={Array.from({ length: 21 }, (_, k) => `M${50 + k * 15} 274V344`).join("")} />
        <rect className="fu-counter-top" x="32" y="254" width="336" height="10" rx="2" />
      </svg>
    </div>
  );
}

const SCENES = [MapScene, ShopScene, InsideScene];

/**
 * Visit, how to find us: a walk in, in three steps. Desktop: the steps on the left (01, 02, 03,
 * large, with a line that fills as you go; the current one full, the others faded) and a sticky
 * picture on the right that moves in like a camera: St Clair on the map, then the shopfront, then
 * inside. Phones: each step with its own picture above it, drawn in as it scrolls into view.
 * Reduced motion: all drawn, no movement.
 */
export function FindUs() {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState<number[]>([]);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const steps = [...root.querySelectorAll<HTMLElement>("[data-step]")];
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const n = Number((entry.target as HTMLElement).dataset.step);
          setActive(n);
          setSeen((list) => (list.includes(n) ? list : [...list, n]));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    steps.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="fu" style={{ ["--p" as string]: (active + 1) / 3 }} data-testid="find-steps">
      <ol className="fu-steps">
        <span className="fu-line" aria-hidden="true">
          <i />
        </span>
        {findUs.value.map((line, i) => {
          const Scene = SCENES[i];
          return (
            <li key={line} className="fu-step" data-step={i} data-active={i === active || undefined} data-seen={seen.includes(i) || undefined}>
              <div className="fu-pic fu-pic--inline" aria-hidden="true">
                <Scene />
              </div>
              <span className="fu-num cond" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="fu-text">
                <Demo demo={findUs.demo}>{line}</Demo>
              </p>
            </li>
          );
        })}
      </ol>
      <div className="fu-panel" aria-hidden="true">
        <div className="fu-frame">
          {SCENES.map((Scene, i) => (
            <div key={i} className="fu-pic" data-scene={i} data-active={i === active || undefined} data-before={i < active || undefined}>
              <Scene />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
