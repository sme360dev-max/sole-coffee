"use client";

import { formatPrice, printPrice } from "@/lib/content";
import { useLiveItem } from "@/lib/store";

/** A menu price: the admin's in live mode (once the menu has loaded), else menu.json's. `print`: as on the
 *  printed menu, with one decimal. */
export function LivePrice({ id, price, className, print }: { id: string; price: number; className?: string; print?: boolean }) {
  const live = useLiveItem(id, price);
  return <span className={className}>{(print ? printPrice : formatPrice)(live.price)}</span>;
}
