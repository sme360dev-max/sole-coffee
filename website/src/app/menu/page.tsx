import "./menu.css";
import type { Metadata } from "next";
import Link from "next/link";
import { business, menu, menuIsDemo, opening, site } from "@/lib/content";
import { MenuApp } from "@/components/MenuApp";
import { Wordmark } from "@/components/home/landing/Wordmark";
import { IconArrowUpRight } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Menu",
  description: `${site.menu.sub} at ${business.fullName}, ${business.suburb.value}.`,
  alternates: { canonical: "/menu/" },
};

/** The menu: a serif header, then the menu itself as a book (components/MenuApp), then functions. */
export default function MenuPage() {
  const { kicker, headline, line } = site.menu.intro;
  return (
    <main className="mpage editorial" id="main-content" tabIndex={-1}>
      <header className="menu-intro container">
        <p className="kicker">{kicker}</p>
        <h1 className="headline">
          {headline[0]} <em>{headline[1]}</em>
        </h1>
        <p>{line}</p>
        {opening.menuPreview && <p className="note" data-testid="menu-preview">{opening.menuPreview}</p>}
        {business.orderUrl && (
          <a className="cta" href={business.orderUrl} target="_blank" rel="noreferrer" data-testid="order-link">
            Order online <IconArrowUpRight size={15} />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </header>

      <MenuApp groups={menu} wordmark={<Wordmark className="menu-wordmark" foil={{ sheenClassName: "menu-sheen" }} />} />

      <aside className="menu-host container" aria-label="Functions and catering">
        <div className="menu-host-in">
          <div>
            <p className="kicker">{site.menu.hostQuestion}</p>
            <h2 className="headline">{site.menu.hostAnswer}</h2>
          </div>
          <Link href="/book/?type=function" className="cta cta--line" data-testid="menu-host">Plan a gathering</Link>
        </div>
        {menuIsDemo && opening.shop && <p className="note">The cart on this site is a demo: nothing is ordered or charged.</p>}
      </aside>
    </main>
  );
}
