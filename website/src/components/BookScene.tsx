"use client";

import { memo, useEffect, useRef, useState } from "react";
import data from "@/data/book-layers.json";

/**
 * The Book page's scenes, on Le Bon's model: the painted room (the base) stays mounted and never changes;
 * on top, one full-canvas transparent layer per guest (Codex's painted layers, scripts/build-book-layers.mjs),
 * all rendered once, hidden, and loaded right after the base. The count only switches layers on and off:
 * +1 fades the next one in (260ms, a 6px rise), −1 fades the last one out (200ms). Nothing remounts, no src
 * changes, so nothing flashes.
 *   table 1–8 · function to 18, then "+N more" · catering: the queue to 12, a prop on the counter every
 *   5 people (8 at most), "+N more" for the people not shown.
 * Switching tab mounts the other scene (that is the only time the base changes). Reduced motion: instant.
 */
export type SceneKind = "table" | "function" | "catering";
type Scene = { base: string; people: string[]; props: string[] };
const SCENES = data.scenes as Record<SceneKind, Scene>;
const [SMALL, LARGE] = data.widths;
const SIZES = "(max-width: 899px) 100vw, 50vw";
const set = (file: string, ext: string) => `${file}-${SMALL}.${ext} ${SMALL}w, ${file}-${LARGE}.${ext} ${LARGE}w`;

/** one picture, the same size as the stage; memoised so a count change never touches it */
const Layer = memo(function Layer({ file, eager, onLoad }: { file: string; eager?: boolean; onLoad?: () => void }) {
  return (
    <picture>
      <source type="image/avif" srcSet={set(file, "avif")} sizes={SIZES} />
      <source type="image/webp" srcSet={set(file, "webp")} sizes={SIZES} />
      <img src={`${file}-${LARGE}.webp`} width={data.canvas.width} height={data.canvas.height} alt="" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "low"} decoding="async" draggable={false} onLoad={onLoad} />
    </picture>
  );
});

export function BookScene({
  kind,
  count,
  done = false,
  bump = 0,
  caption,
  label,
  testId,
}: {
  kind: SceneKind;
  count: number;
  done?: boolean;
  occasion?: string;
  bump?: number;
  method?: "pick-up" | "delivery";
  caption?: string;
  label: string;
  testId?: string;
}) {
  const scene = SCENES[kind];
  const cap = scene.people.length;
  const people = Math.max(kind === "table" ? 1 : 0, Math.min(cap, count));
  const props = kind === "catering" ? Math.min(scene.props.length, Math.floor(count / 5)) : 0;
  const more = kind === "table" ? 0 : Math.max(0, count - cap);

  // the layers load once the base has: the room first, then everyone, hidden
  const baseRef = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (baseRef.current?.querySelector("img")?.complete) setArmed(true);
  }, []);

  return (
    <figure
      className="pscene pscene--layers"
      role="img"
      aria-label={label}
      data-testid={testId}
      data-kind={kind}
      data-shown={people}
      data-props={props}
      data-done={done || undefined}
      data-bump={bump ? (bump % 2 ? "a" : "b") : undefined}
    >
      <div className="pscene-stage">
        <div ref={baseRef} className="pscene-base-layer">
          <Layer file={scene.base} eager onLoad={() => setArmed(true)} />
        </div>
        {scene.props.map((file, i) => (
          <div key={file} className="pscene-l pscene-l--prop" data-on={i < props || undefined}>
            {armed && <Layer file={file} />}
          </div>
        ))}
        {scene.people.map((file, i) => (
          <div key={file} className="pscene-l" data-on={i < people || undefined} data-person={i < people || undefined} data-slot={i}>
            {armed && <Layer file={file} />}
          </div>
        ))}
      </div>
      {more > 0 && (
        <p className="pscene-more" data-testid="scene-more">
          +{more} more
        </p>
      )}
      {caption && (
        <figcaption className="pscene-caption" aria-hidden="true" data-testid="scene-caption">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
