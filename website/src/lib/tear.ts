/**
 * The torn-paper line used at every reveal seam (the home intro, the journey):
 * the real torn edge of _reference/v2-images/paper-tear-edge.png, traced by
 * scripts/build-images.mjs into src/data/tear.json, so the clip-paths here and
 * the photographic paper lips (tear-lip-l / tear-lip-r) follow the same line.
 *
 * Coordinates: x is the offset from the middle of the element in units of the
 * tear's height (the CSS variable --th, e.g. 100svh), y is 0–1 down.
 * Shapes are CSS clip-path polygons; `--open` widens the tear (phones).
 */
import tear from "@/data/tear.json";

type Point = [number, number];
const points = tear.points as Point[];

/** width of a lip image as a fraction of the tear height, and where the line sits in it (0–1) */
export const LIP_BAND = tear.band;
export const LIP_MID = tear.mid;

const x = (k: number, extra = "") => `calc(50% + ${k} * var(--th)${extra})`;
const y = (t: number) => `${(t * 100).toFixed(2)}%`;

/** the part of the element left of the tear */
export const tearLeft = `polygon(-5% -1%, ${points.map(([k, t]) => `${x(k)} ${y(t)}`).join(", ")}, -5% 101%)`;
/** the part right of it */
export const tearRight = `polygon(105% -1%, ${points.map(([k, t]) => `${x(k)} ${y(t)}`).join(", ")}, 105% 101%)`;
