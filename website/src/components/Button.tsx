"use client";

import Link from "next/link";
import {
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ReactNode,
  useEffect,
  useRef,
} from "react";

type Common = {
  variant?: "primary" | "secondary";
  /** the arrow in a small circle on the right (primary buttons have it unless told not to) */
  arrow?: boolean;
  /** a key hint, e.g. "↵ Enter": a small chip inside the button */
  hint?: string;
  className?: string;
  children: ReactNode;
};
type AsButton = Common &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
    external?: undefined;
  };
type AsLink = Common &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    external?: boolean;
  };
type Props = AsButton | AsLink;

/** a slight pull towards the pointer while it is over the button (6px at most); fine pointers only, never with reduced motion */
function useMagnet(ref: React.RefObject<HTMLElement | null>, max = 6) {
  useEffect(() => {
    const el = ref.current;
    if (
      !el ||
      !window.matchMedia(
        "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      ).matches
    )
      return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const paint = () => {
      frame = 0;
      el.style.translate = `${x}px ${y}px`;
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      x = Math.max(-1, Math.min(1, dx)) * max;
      y = Math.max(-1, Math.min(1, dy)) * max * 0.6;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const leave = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      el.style.translate = "";
    };
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [ref, max]);
}

const Arrow = () => (
  <span className="btn-arrow" aria-hidden="true">
    <svg viewBox="0 0 16 16" width="14" height="14">
      <path
        d="M3 8h9M8.5 4.5 12 8l-3.5 3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </span>
);

/**
 * The one button on the site: a fully rounded pill. Primary: gold, burgundy caps, an arrow in a
 * small circle; on hover the arrow slides on, a cream fill sweeps in left to right under the
 * label and the button leans a touch towards the pointer; pressed, it gives a little. Secondary:
 * a thin outline in the text colour, filling on hover. A link when given an href (`external`
 * for a plain <a>, e.g. a download or another site).
 */
export function Button(props: Props) {
  const { variant = "primary", arrow, hint, className = "", children } = props;
  const ref = useRef<HTMLElement>(null);
  useMagnet(ref);
  const cls =
    `btn ${variant === "primary" ? "btn-primary" : "btn-ghost"} ${className}`.trim();
  const inner = (
    <>
      <span className="btn-sweep" aria-hidden="true" />
      <span className="btn-label">
        {children}
        {hint && (
          <span className="btn-hint" aria-hidden="true">
            {hint}
          </span>
        )}
      </span>
      {(arrow ?? variant === "primary") && <Arrow />}
    </>
  );

  if (props.href !== undefined) {
    const {
      variant: _v,
      arrow: _a,
      hint: _h,
      className: _c,
      children: _ch,
      external,
      href,
      ...rest
    } = props;
    void _v;
    void _a;
    void _h;
    void _c;
    void _ch;
    if (external) {
      return (
        <a
          ref={ref as React.RefObject<HTMLAnchorElement>}
          href={href}
          className={cls}
          {...rest}
        >
          {inner}
        </a>
      );
    }
    return (
      <Link
        ref={ref as React.RefObject<HTMLAnchorElement>}
        href={href}
        className={cls}
        {...rest}
      >
        {inner}
      </Link>
    );
  }
  const {
    variant: _v,
    arrow: _a,
    hint: _h,
    className: _c,
    children: _ch,
    href: _hr,
    external: _e,
    type = "button",
    ...rest
  } = props;
  void _v;
  void _a;
  void _h;
  void _c;
  void _ch;
  void _hr;
  void _e;
  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement>}
      type={type}
      className={cls}
      {...rest}
    >
      {inner}
    </button>
  );
}
