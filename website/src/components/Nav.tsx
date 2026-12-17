"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { business, opening } from "@/lib/content";
import { NAV_MAIN } from "@/lib/nav";
import { useSession } from "@/lib/auth";
import { AccountMenu } from "@/components/AccountMenu";
import { CartButton } from "@/components/CartButton";
import { IconClose } from "@/components/Icons";
import { LangSwitch } from "@/components/LangSwitch";
import { SPANISH_ON } from "@/lib/i18n";

/**
 * The site's header, as the café had it before 13 Dec 2026 (SOLE-NAV-RESTORE.md): the official wordmark,
 * the links in normal case, cart, Sign in and "Book a table". Phones get a full-screen sheet.
 */
const bookLabel = opening.book === "list" ? "Opening list" : "Book a table";

const current = (path: string, href: string) => path.replace(/\/$/, "") === href.replace(/\/$/, "");

export function Nav() {
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const close = useCallback(() => setOpenOn(null), []);

  return (
    <>
      <a className="site-skip" href="#main-content">Skip to content</a>
      <header className="nav" data-testid="site-nav">
        <div className="nav-inner">
          <Link href="/" className="nav-logo" aria-label={`${business.fullName} home`} data-testid="nav-logo">
            <span className="nav-wordmark" aria-hidden="true" />
          </Link>
          <nav className="nav-links" aria-label="Main">
            {NAV_MAIN.map(({ href, label }) => (
              <Link key={href} href={href} className="nav-link" aria-current={current(path, href) ? "page" : undefined}>{label}</Link>
            ))}
          </nav>
          <div className="nav-end">
            {SPANISH_ON && <LangSwitch className="nav-lang" />}
            {opening.shop && <CartButton />}
            <AccountMenu />
            <Link href="/book/" className="nav-book" data-testid="nav-book">{bookLabel}</Link>
            <button type="button" className="nav-menu-btn" aria-expanded={open} aria-controls={open ? "nav-sheet" : undefined} onClick={() => setOpenOn(path)} data-testid="menu-button" aria-label="Open navigation">
              <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path d="M4 8h16M4 16h16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
          </div>
        </div>
      </header>
      {open && <Sheet path={path} onClose={close} />}
    </>
  );
}

function Sheet({ path, onClose }: { path: string; onClose: () => void }) {
  const session = useSession();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    const lastFocus = document.activeElement as HTMLElement | null;
    const items = Array.from(panel.querySelectorAll<HTMLElement>("button, a[href]"));
    const first = items[0];
    const last = items.at(-1);
    first?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 900px)");
    const closeOnDesktop = () => { if (desktop.matches) onClose(); };
    desktop.addEventListener("change", closeOnDesktop);
    document.addEventListener("keydown", onKey);
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = overflow;
      lastFocus?.focus({ preventScroll: true });
    };
  }, [onClose]);

  return (
    <div className="sheet" id="nav-sheet" role="dialog" aria-modal="true" aria-label="Site navigation" ref={ref} data-testid="nav-sheet">
      <div className="sheet-top">
        <span className="nav-wordmark" role="img" aria-label="ŚOLE Coffee House &amp; Bar" />
        <button type="button" className="sheet-close" onClick={onClose}><IconClose size={18} /> Close</button>
      </div>
      <nav aria-label="Mobile">
        <ul className="sheet-links">
          {NAV_MAIN.map(({ href, label }) => (
            <li key={href}><Link href={href} className="sheet-link" onClick={onClose} aria-current={current(path, href) ? "page" : undefined}>{label}</Link></li>
          ))}
          <li><Link href="/book/" className="sheet-link" onClick={onClose} aria-current={current(path, "/book/") ? "page" : undefined} data-testid="sheet-book">{bookLabel}</Link></li>
        </ul>
      </nav>
      <div className="sheet-foot">
        <Link href={session ? "/account/" : "/login/"} onClick={onClose}>{session ? "Your account" : "Sign in"}</Link>
        <Link href="/book/?type=function" onClick={onClose}>Functions</Link>
        {SPANISH_ON && <LangSwitch className="sheet-lang" />}
      </div>
    </div>
  );
}
