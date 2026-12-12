import Link from "next/link";
import { LivePrice } from "@/components/LivePrice";
import { Picture } from "@/components/Picture";
import type { MenuTicket } from "@/lib/home-landing";
import s from "@/app/home-landing.module.css";

/** The menu preview: four dishes, each a cut-out on a blush circle, its name, a line and the price. */
export function MenuCards({ items }: { items: MenuTicket[] }) {
  return (
    <ul className={s.cards} data-testid="menu-tickets">
      {items.map((item) => (
        <li key={item.id}>
          <Link href="/menu/" className={s.card}>
            <span className={s.dish}>
              <Picture image={item.image} sizes="(max-width: 899px) 36vw, 210px" alt="" />
            </span>
            <span className={s.cardName}>{item.name}</span>
            {item.favourite && <span className={s.favourite}>House favourite</span>}
            <span className={s.cardDesc}>{item.description}</span>
            {/* the admin's price in live mode, menu.json's in the demo */}
            <LivePrice id={item.id} price={item.amount} className={s.price} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
