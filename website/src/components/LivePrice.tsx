"use client";

import { formatPrice } from "@/lib/content";
import { useLiveItem } from "@/lib/store";

/** A menu price: the admin's in live mode (once the menu has loaded), else menu.json's. */
export function LivePrice({ id, price, className }: { id: string; price: number; className?: string }) {
  const live = useLiveItem(id, price);
  return <span className={className}>{formatPrice(live.price)}</span>;
}
