import "./menu-sheet.css";
import "./menu.css";
import type { Metadata } from "next";
import Link from "next/link";
import { business, opening, site } from "@/lib/content";
import { MenuApp } from "@/components/MenuApp";
import { IconArrowUpRight } from "@/components/Icons";
import { WORDMARK_VIEWBOX, wordmarkLetters } from "@/components/home/landing/Wordmark";

export const metadata: Metadata = {
  title: "Menu",
  description: `${site.menu.sub} at ${business.fullName}, ${business.suburb.value}.`,
  alternates: { canonical: "/menu/" },
};

/** the official wordmark's own outlines, in the menu's copper ink */
const mark = (
  <svg className="pm-mark" viewBox={WORDMARK_VIEWBOX} fill="currentColor" role="img" aria-label="ŚOLE">
    <path d={wordmarkLetters.join("")} />
  </svg>
);

/** The café's printed menu, as a book on a table (components/MenuApp). */
export default function MenuPage() {
  return (
    <main className="mpage" id="main-content" tabIndex={-1}>
      <h1 className="sr-only">Menu</h1>
      {(opening.menuPreview || business.orderUrl) && (
        <div className="mb-notes">
          {opening.menuPreview && <p data-testid="menu-preview">{opening.menuPreview}</p>}
          {business.orderUrl && (
            <a href={business.orderUrl} target="_blank" rel="noreferrer" data-testid="order-link">
              Order online <IconArrowUpRight size={15} />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>
      )}
      <MenuApp mark={mark} />
      <aside className="mb-host" aria-label="Functions and catering">
        <p>{site.menu.hostQuestion}</p>
        <Link href="/book/?type=function" data-testid="menu-host">
          {site.menu.hostAnswer}
        </Link>
      </aside>
    </main>
  );
}
