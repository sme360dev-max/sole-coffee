"use client";

import { useEffect, useState } from "react";
import data from "@/data/book-frames.json";

/**
 * The Book page's scenes, pre-rendered (scripts/build-book-frames.mjs): one finished picture per guest count,
 * composited from the slot maps exactly as Codex's proofs. +1 / −1 crossfades to the next picture (220ms,
 * the new one rising 6px). Only the frames either side of the current one are preloaded.
 *   table 0–8 · function 0–18, then "+N more" · catering: a 12-person queue, a box on the counter every
 *   5 people (to 40), "+N more" for the people not shown.
 */
export type SceneKind = "table" | "function" | "catering";
const F = data.frames as Record<SceneKind, { file: string; min: number; max: number }>;
const CAPS = data.caps as Record<SceneKind, number>;
const [SMALL, LARGE] = data.widths;

const frameOf = (kind: SceneKind, count: number) => Math.max(F[kind].min, Math.min(F[kind].max, count));
const src = (kind: SceneKind, n: number, ext: string) => `${F[kind].file}-${n}-${SMALL}.${ext} ${SMALL}w, ${F[kind].file}-${n}-${LARGE}.${ext} ${LARGE}w`;

function Frame({ kind, n, eager }: { kind: SceneKind; n: number; eager?: boolean }) {
  return (
    <picture>
      <source type="image/avif" srcSet={src(kind, n, "avif")} sizes="(max-width: 899px) 100vw, 50vw" />
      <source type="image/webp" srcSet={src(kind, n, "webp")} sizes="(max-width: 899px) 100vw, 50vw" />
      <img src={`${F[kind].file}-${n}-${LARGE}.webp`} width={data.canvas.width} height={data.canvas.height} alt="" loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} />
    </picture>
  );
}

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
  const n = frameOf(kind, count);
  // the picture going out sits under the one coming in until the crossfade is done
  const [prev, setPrev] = useState<{ kind: SceneKind; n: number } | null>(null);
  const [shown, setShown] = useState({ kind, n });
  if (shown.kind !== kind || shown.n !== n) {
    setPrev(shown.kind === kind ? shown : null);
    setShown({ kind, n });
  }
  useEffect(() => {
    if (!prev) return;
    const id = window.setTimeout(() => setPrev(null), 240);
    return () => window.clearTimeout(id);
  }, [prev]);
  // preload the next and the previous picture
  useEffect(() => {
    for (const m of [n - 1, n + 1]) {
      if (m < F[kind].min || m > F[kind].max) continue;
      const img = new Image();
      img.src = `${F[kind].file}-${m}-${window.innerWidth < 900 ? SMALL : LARGE}.webp`;
    }
  }, [kind, n]);
  const people = kind === "catering" ? Math.min(count, CAPS.catering) : n;
  const more = Math.max(0, count - (kind === "catering" ? CAPS.catering : F[kind].max));
  return (
    <figure className="pscene pscene--frames" role="img" aria-label={label} data-testid={testId} data-kind={kind} data-shown={people} data-frame={n} data-done={done || undefined} data-bump={bump ? (bump % 2 ? "a" : "b") : undefined}>
      <div className="pscene-stage">
        {prev && (
          <div key={`p${prev.n}`} className="pscene-frame pscene-frame--out">
            <Frame kind={prev.kind} n={prev.n} />
          </div>
        )}
        <div key={`f${kind}-${n}`} className={`pscene-frame${prev ? " pscene-frame--in" : ""}`}>
          <Frame kind={kind} n={n} eager />
        </div>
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
