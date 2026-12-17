"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { cartTotalCents, countItems, formatCents } from "@/lib/cart";
import { cartDrawer, priceOf, useCart, useLiveMenu } from "@/lib/store";
import { IconBag } from "@/components/Icons";

/** the count, re-mounted on every change so it bumps */
const Count = ({ count, testId }: { count: number; testId?: string }) => (
  <span className="cart-count" data-bump="" data-testid={testId}>
    {count}
  </span>
);

/** true while the homepage hero's buttons are on screen: the floating pill must not cover them */
function useHeroCtasInView() {
  const pathname = usePathname();
  // what the observer last saw, and on which page: it only counts on that page
  const [seen, setSeen] = useState({ path: "", inView: false });
  useEffect(() => {
    const ctas = document.querySelector("[data-hero] [data-testid=hero-menu]")?.parentElement;
    if (!ctas) return;
    const observer = new IntersectionObserver(([entry]) => setSeen({ path: pathname ?? "", inView: entry.isIntersecting }), { rootMargin: "0px 0px 96px 0px" });
    observer.observe(ctas);
    return () => observer.disconnect();
  }, [pathname]);
  return seen.inView && seen.path === (pathname ?? "");
}

/**
 * The cart button in the header; (floating) the way back to the order from anywhere but the menu,
 * a pill on desktop and a full-width bottom bar on phones; and (inline) the same in the menu's toolbar.
 * "View order · 2 items · $24.5"
 */
export function CartButton({ floating = false, inline = false, testId = "cart-button" }: { floating?: boolean; inline?: boolean; testId?: string }) {
  const lines = useCart();
  const liveMenu = useLiveMenu();
  const count = countItems(lines);
  const pathname = usePathname();
  const heroInView = useHeroCtasInView();
  const label = count === 0 ? "Open your order (empty)" : `Open your order (${count} ${count === 1 ? "item" : "items"})`;
  if (floating || inline) {
    // the menu has its own, in the toolbar by Prev / Next
    if (count === 0 || (floating && (pathname?.startsWith("/menu") || heroInView))) return null;
    const total = formatCents(cartTotalCents(lines, (id) => priceOf(liveMenu, id)));
    return (
      <button
        type="button"
        className={inline ? "cart-inline" : "cart-fab"}
        onClick={cartDrawer.open}
        aria-label={`${label}, ${total}`}
        data-testid={inline ? "cart-inline" : "cart-fab"}
      >
        <IconBag size={inline ? 18 : 20} />
        <span className="cart-fab-text" aria-hidden="true">
          View order <i>·</i> {count} {count === 1 ? "item" : "items"} <i>·</i> <b className="price">{total}</b>
        </span>
        {!inline && <Count key={count} count={count} />}
      </button>
    );
  }
  return (
    <button type="button" className="icon-btn cart-btn" onClick={cartDrawer.open} aria-label={label} data-testid={testId}>
      <IconBag size={20} />
      {count > 0 && <Count key={count} count={count} testId={testId === "cart-button" ? "cart-count" : undefined} />}
    </button>
  );
}
