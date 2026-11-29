import type { CSSProperties, ElementType, ReactNode } from "react";

type Props = {
  /** the element to render (a section, the page's main, a span inside a card) */
  as?: ElementType;
  /**
   * "stage": the dark burgundy stage itself (#1A0609 → #2A0A10, a faint plaster grain), with a
   * cone from above and a pool of light below. "object": only the cone and the pool, laid over
   * whatever is behind (a card, a cup).
   */
  variant?: "stage" | "object";
  /** draw the pool of light on the surface below */
  pool?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  [key: `data-${string}`]: string | boolean | undefined;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  id?: string;
};

/**
 * The gallery spotlight: one warm light from above, a soft vertical cone (ivory to clear, about
 * 15%), and a pool where it lands. No glow halos, no particles. Tuned per use with CSS variables
 * on the element: --cone-a (half the beam's angle), --cone-h, --cone-o (opacity), --cone-s
 * (horizontal squeeze, for a tighter beam), --pool-y / --pool-w (where the light lands).
 */
export function Spotlight({ as: Tag = "div", variant = "stage", pool = true, className = "", children, ...rest }: Props) {
  return (
    <Tag className={`spot spot--${variant} ${className}`.trim()} {...rest}>
      <span className="spot-cone" aria-hidden="true" />
      {pool && <span className="spot-pool" aria-hidden="true" />}
      {children}
    </Tag>
  );
}
