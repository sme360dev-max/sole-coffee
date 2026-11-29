"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { type MenuItem, formatPrice } from "@/lib/content";
import { MAX_QTY, formatCents, toCents } from "@/lib/cart";
import { cart, useLiveItem } from "@/lib/store";
import { NicheArch } from "@/components/NicheArch";
import { IconClose, IconMinus, IconPlus } from "@/components/Icons";
import { Button } from "@/components/Button";

/**
 * Item detail: a drawer from the right on desktop, a bottom sheet on phones.
 * The arch (photo, or the typographic niche) zooms out of the tile that was
 * clicked into the drawer (a FLIP transform); then the name, description,
 * price, a quantity stepper and "Add to order". Escape or the scrim closes it;
 * focus stays inside.
 */
export function ItemSheet({ item, from, onClose }: { item: MenuItem; from?: DOMRect; onClose: () => void }) {
  const [qty, setQty] = useState(1);
  const liveItem = useLiveItem(item.id, item.price);
  const panelRef = useRef<HTMLDivElement>(null);
  const archRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  // FLIP: start the drawer's arch where the tile's arch was, then let it settle
  useLayoutEffect(() => {
    const el = archRef.current;
    if (!el || !from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = el.getBoundingClientRect();
    if (!to.width || !to.height) return;
    const sx = from.width / to.width;
    const sy = from.height / to.height;
    el.style.transformOrigin = "0 0";
    el.style.transform = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${sx}, ${sy})`;
    el.getBoundingClientRect();
    el.style.transition = "transform 0.62s cubic-bezier(0.16, 1, 0.3, 1)";
    el.style.transform = "none";
    const done = () => {
      el.style.transition = "";
      el.style.transformOrigin = "";
    };
    el.addEventListener("transitionend", done, { once: true });
    return () => el.removeEventListener("transitionend", done);
  }, [from]);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const panel = panelRef.current;
    const lastFocus = document.activeElement as HTMLElement | null;
    panel?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const focusable = [...panel.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input, select, textarea")];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const current = document.activeElement;
      if (event.shiftKey && (current === first || current === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = overflow;
      lastFocus?.focus?.({ preventScroll: true });
    };
  }, []);

  const add = () => {
    cart.add(item.id, qty);
    onClose();
  };

  return (
    <div className="isheet" role="dialog" aria-modal="true" aria-labelledby="item-sheet-title" data-testid="item-sheet">
      <button type="button" className="isheet-scrim" onClick={onClose} aria-label="Close" tabIndex={-1} />
      <div className="isheet-panel" ref={panelRef} tabIndex={-1}>
        <button type="button" className="icon-btn isheet-close" onClick={onClose} aria-label="Close" data-testid="item-close">
          <IconClose size={18} />
        </button>
        <div className="isheet-photo" ref={archRef} data-flip={from ? "" : undefined}>
          <NicheArch item={item} sizes="(max-width: 767px) 52vw, 300px" eager />
        </div>
        <div className="isheet-body">
          <p className="isheet-cat caps caps--gold">{item.section}</p>
          <div className="isheet-head">
            <h2 id="item-sheet-title" className="isheet-title">
              {item.name}
            </h2>
            <span className="isheet-price price">{formatPrice(liveItem.price)}</span>
          </div>
          {item.description && <p className="isheet-desc">{item.description}</p>}
        </div>
        <div className="isheet-foot">
          <div className="qty" role="group" aria-label="Quantity">
            <button type="button" onClick={() => setQty((n) => Math.max(1, n - 1))} disabled={qty <= 1} aria-label="One fewer" data-testid="item-qty-minus">
              <IconMinus size={14} />
            </button>
            <span className="price" aria-live="polite" data-testid="item-qty">
              {qty}
            </span>
            <button type="button" onClick={() => setQty((n) => Math.min(MAX_QTY, n + 1))} disabled={qty >= MAX_QTY} aria-label="One more" data-testid="item-qty-plus">
              <IconPlus size={14} />
            </button>
          </div>
          {liveItem.available ? (
            <Button className="isheet-add" onClick={add} data-testid="item-add">
              Add to order · {formatCents(toCents(liveItem.price) * qty)}
            </Button>
          ) : (
            <p className="isheet-soldout note" data-testid="item-sold-out">
              Sold out today
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
