"use client";

import { type MouseEvent, type SyntheticEvent, useEffect, useRef, useState } from "react";
import { cart, useLiveMenu } from "@/lib/store";
import { opening } from "@/lib/content";
import { IconCheck, IconPlus } from "@/components/Icons";

type Props = {
  id: string;
  name: string;
  /** "text" is the quiet "+ add" link; "round" is the compact + button. */
  variant?: "text" | "round";
  className?: string;
};

/** how long the ✓ shows; a second click inside it is the same tap, not a second dish */
const ADDED_MS = 800;

/** the book turns its pages on gestures: a press on a button is never one of them */
const keep = (event: SyntheticEvent) => event.stopPropagation();

export function AddButton({ id, name, variant = "text", className = "" }: Props) {
  const [added, setAdded] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const busy = useRef(false);

  const soldOut = useLiveMenu()[id]?.available === false;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const add = (event: MouseEvent) => {
    // a fast double click adds one, not two
    if (busy.current || event.detail > 1) return;
    busy.current = true;
    cart.add(id);
    setAdded(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      busy.current = false;
      setAdded(false);
    }, ADDED_MS);
  };

  // not open yet: the menu is a preview, nothing can be added
  if (!opening.shop) return null;
  // live mode: staff marked it sold out in the admin
  if (soldOut) {
    return (
      <span className={`add-soldout ${variant === "round" ? "add-soldout--round" : ""} ${className}`.trim()} data-soldout={id}>
        Sold out
      </span>
    );
  }

  const guard = { onPointerDown: keep, onMouseDown: keep, onTouchStart: keep, onTouchEnd: keep };
  if (variant === "round") {
    return (
      <button type="button" onClick={add} {...guard} className={`add-round ${className}`} aria-label={`Add ${name} to your order`} data-add={id} data-added={added || undefined}>
        {added ? <IconCheck size={18} /> : <IconPlus size={18} />}
      </button>
    );
  }
  return (
    <button type="button" onClick={add} {...guard} className={`add-text ${className}`} aria-label={`Add ${name} to your order`} data-add={id} data-added={added || undefined}>
      {added ? <IconCheck size={14} /> : <IconPlus size={14} />}
      <span aria-live="polite">{added ? "Added" : "Add"}</span>
    </button>
  );
}
