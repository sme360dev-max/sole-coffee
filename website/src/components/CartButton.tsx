"use client";

import { cartTotalCents, countItems, formatCents } from "@/lib/cart";
import { cartDrawer, priceOf, useCart, useLiveMenu } from "@/lib/store";
import { IconBag } from "@/components/Icons";

/**
 * The cart button in the header, and (floating) the way back to the order
 * from anywhere: a square button on desktop, a full-width bottom bar on phones
 * ("View order · 2 items · $24.50").
 */
export function CartButton({ floating = false, testId = "cart-button" }: { floating?: boolean; testId?: string }) {
  const lines = useCart();
  const liveMenu = useLiveMenu();
  const count = countItems(lines);
  if (floating && count === 0) return null;
  const label = count === 0 ? "Open your order (empty)" : `Open your order (${count} ${count === 1 ? "item" : "items"})`;
  if (floating) {
    const total = formatCents(cartTotalCents(lines, (id) => priceOf(liveMenu, id)));
    return (
      <button type="button" className="cart-fab" onClick={cartDrawer.open} aria-label={`${label}, ${total}`} data-testid="cart-fab">
        <IconBag size={20} />
        <span className="cart-fab-text" aria-hidden="true">
          View order <i>·</i> {count} {count === 1 ? "item" : "items"} <i>·</i> <b className="price">{total}</b>
        </span>
        <span className="cart-count">{count}</span>
      </button>
    );
  }
  return (
    <button type="button" className="icon-btn cart-btn" onClick={cartDrawer.open} aria-label={label} data-testid={testId}>
      <IconBag size={20} />
      {count > 0 && (
        <span className="cart-count" data-testid={testId === "cart-button" ? "cart-count" : undefined}>
          {count}
        </span>
      )}
    </button>
  );
}
