"use client";

import { useEffect, useRef, useState } from "react";
import { cartTotalCents, countItems, formatCents, toCents } from "@/lib/cart";
import { STAMPS_FOR_REWARD } from "@/lib/society";
import { business, menuItem, site } from "@/lib/content";
import { cart, cartDrawer, placeOrder, priceOf, useCart, useCartDrawer, useLiveMenu } from "@/lib/store";
import { live } from "@/lib/api";
import { useSession } from "@/lib/auth";
import { IconArrowUpRight, IconCheck, IconClose, IconMinus, IconPlus } from "@/components/Icons";
import { Picture } from "@/components/Picture";
import { Button } from "@/components/Button";

/**
 * The cart: an ivory slide-over with a gold hairline. No payment is taken online.
 * Demo: placing the order adds a stamp and nothing is sent. Live: a pickup order goes to the café
 * (signed-in members only), priced by the server and paid at the counter.
 */
export function CartDrawer() {
  const open = useCartDrawer();
  const lines = useCart();
  const liveMenu = useLiveMenu();
  const session = useSession();
  const [placed, setPlaced] = useState<null | { stamped: boolean; stamps: number; reference?: string; totalCents?: number }>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") cartDrawer.close();
    };
    document.addEventListener("keydown", onKey);
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = overflow;
      lastFocus.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const close = () => {
    setPlaced(null);
    setFailed("");
    cartDrawer.close();
  };

  const total = cartTotalCents(lines, (id) => priceOf(liveMenu, id));
  const count = countItems(lines);
  const soldOut = lines.filter((line) => liveMenu[line.id]?.available === false);
  const mustSignIn = live && !session;

  const place = async () => {
    if (busy) return;
    setBusy(true);
    setFailed("");
    const result = await placeOrder(lines);
    setBusy(false);
    if (!result.ok) {
      setFailed(result.error);
      return;
    }
    setPlaced(result);
  };
  const signInHref = () => `/login/?next=${encodeURIComponent(typeof window === "undefined" ? "/menu/" : window.location.pathname)}`;

  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-label="Your order" data-testid="cart-drawer">
      <button type="button" className="drawer-scrim" onClick={close} aria-label="Close your order" tabIndex={-1} />
      <div className="drawer-panel" ref={panelRef} tabIndex={-1}>
        <div className="drawer-head">
          <div>
            <h2 className="drawer-title">Your order</h2>
            <p className="note" data-testid="cart-demo-note">
              {live ? "Order ahead, pick up at the counter. You pay when you collect." : site.cart.demoNote}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={close} aria-label="Close" data-testid="cart-close">
            <IconClose size={20} />
          </button>
        </div>

        {placed ? (
          <div className="drawer-body" data-testid="order-placed">
            <div className="drawer-placed">
              <span className="drawer-placed-icon">
                <IconCheck size={24} />
              </span>
              <h3 className="drawer-title">{live ? "Order sent" : "Demo order placed"}</h3>
              <p>
                {live
                  ? `The café has your order${placed.reference ? ` (${placed.reference})` : ""}. Pay ${placed.totalCents !== undefined ? formatCents(placed.totalCents) : ""} at the counter when you pick it up.`
                  : "This is a browser-only demo, so no order reached the café and nothing was charged."}
                {placed.stamped
                  ? ` One visit, one stamp: your Society card now has ${placed.stamps} of ${STAMPS_FOR_REWARD}.`
                  : " Your Society card is already full: redeem your coffee to start a new card."}
              </p>
              <Button href="/society/" onClick={close}>
                See your card
              </Button>
            </div>
          </div>
        ) : lines.length === 0 ? (
          <div className="drawer-body">
            <div className="drawer-placed" data-testid="cart-empty">
              <h3 className="drawer-title">Nothing here yet</h3>
              <p>Add a coffee, something from brunch or a focaccia.</p>
              <Button href="/menu/" onClick={close}>
                See the menu
              </Button>
            </div>
          </div>
        ) : (
          <>
            <ul className="drawer-body drawer-lines" data-testid="cart-lines">
              {lines.map((line) => {
                const item = menuItem(line.id);
                if (!item) return null;
                const price = priceOf(liveMenu, line.id) ?? item.price;
                const out = liveMenu[line.id]?.available === false;
                return (
                  <li key={line.id} className="drawer-line" data-testid={`cart-line-${line.id}`}>
                    <div className="drawer-thumb">
                      {item.tile ? <Picture image={item.tile} sizes="56px" alt="" /> : <span aria-hidden="true">{item.name.charAt(0)}</span>}
                    </div>
                    <div className="drawer-line-main">
                      <p className="drawer-line-name">{item.name}</p>
                      <p className="price note">{out ? "Sold out today" : `${formatCents(toCents(price))} each`}</p>
                      <div className="drawer-line-tools">
                        <div className="qty">
                          <button type="button" onClick={() => cart.setQty(line.id, line.qty - 1)} aria-label={`One fewer ${item.name}`} data-testid={`qty-minus-${line.id}`}>
                            <IconMinus size={14} />
                          </button>
                          <span className="price" aria-label={`Quantity ${line.qty}`} data-testid={`qty-${line.id}`}>
                            {line.qty}
                          </span>
                          <button type="button" onClick={() => cart.setQty(line.id, line.qty + 1)} aria-label={`One more ${item.name}`} data-testid={`qty-plus-${line.id}`}>
                            <IconPlus size={14} />
                          </button>
                        </div>
                        <button type="button" className="drawer-remove text-link" onClick={() => cart.remove(line.id)} data-testid={`remove-${line.id}`}>
                          Remove
                        </button>
                      </div>
                    </div>
                    <p className="price drawer-line-total">{formatCents(toCents(price) * line.qty)}</p>
                  </li>
                );
              })}
            </ul>

            <div className="drawer-foot">
              <div className="drawer-total">
                <span>
                  Total ({count} {count === 1 ? "item" : "items"})
                </span>
                <span className="price drawer-total-value" data-testid="cart-total">
                  {formatCents(total)}
                </span>
              </div>
              {failed && (
                <p className="field-error" role="alert" data-testid="order-error">
                  {failed}
                </p>
              )}
              {mustSignIn ? (
                <Button className="drawer-place" href={signInHref()} onClick={close} data-testid="order-sign-in">
                  Sign in to order
                </Button>
              ) : (
                <Button className="drawer-place" onClick={() => void place()} disabled={busy || soldOut.length > 0} data-testid="place-order">
                  {live ? (busy ? "Sending…" : "Place pickup order") : "Place demo order"}
                </Button>
              )}
              {business.orderUrl && (
                <Button external variant="secondary" className="drawer-place" href={business.orderUrl} target="_blank" rel="noreferrer">
                  Order online <IconArrowUpRight size={15} />
                </Button>
              )}
              <p className="note">
                {live
                  ? soldOut.length > 0
                    ? "Remove what is sold out to place the order."
                    : "Paid at the counter. Each order adds one stamp to your ŚOLE Society card."
                  : "Sample prices. A demo order adds one stamp to your ŚOLE Society card."}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
