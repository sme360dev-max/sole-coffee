"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { business, clipImages, crew, image, opening, site } from "@/lib/content";
import { NAV_MAIN } from "@/lib/nav";
import { useSession } from "@/lib/auth";
import { AccountMenu } from "@/components/AccountMenu";
import { CartButton } from "@/components/CartButton";
import { RoundMark } from "@/components/graphic/RoundMark";
import { Picture } from "@/components/Picture";
import { LangSwitch } from "@/components/LangSwitch";
import { SPANISH_ON, useTk } from "@/lib/i18n";

const isCurrent = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname === href.slice(0, -1));

/** after this much scrolling the header becomes the slim glass bar */
const CAPSULE_AT = 120;
/** how long a link is hovered before its little card drops */
const PREVIEW_MS = 250;

/** the little card under each page's link: a picture of what is there (all from the site's own images, or drawn here) */
function Preview({ href }: { href: string }) {
  const sizes = "180px";
  switch (href) {
    case "/menu/":
      return <Picture image={image("niche-espresso")} sizes={sizes} alt="" imgClassName="nav-pv-img nav-pv-img--dish" />;
    case "/book/":
      return (
        <span className="nav-pv-crew">
          {(["burgundy", "sand", "terracotta"] as const).map((who) => (
            <Picture key={who} image={crew(who, "stand")} sizes="60px" alt="" />
          ))}
          <svg className="nav-pv-table" viewBox="0 0 200 40" aria-hidden="true">
            <ellipse cx="100" cy="12" rx="80" ry="10" fill="#ece6dd" />
            <path d="M96 20h8l2 18h-12z" fill="#9a7a4a" />
          </svg>
        </span>
      );
    case "/society/":
      return (
        <span className="nav-pv-card">
          <span className="nav-pv-card-t">The ŚOLE Society</span>
          <span className="nav-pv-card-dots">
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} data-on={i < 5 || undefined} />
            ))}
          </span>
        </span>
      );
    case "/about/":
      return <Picture image={image("about-detail-counter")} sizes={sizes} alt="" imgClassName="nav-pv-img" />;
    case "/visit/":
      return (
        <svg className="nav-pv-map" viewBox="0 0 180 130" aria-hidden="true">
          <rect width="180" height="130" fill="#f3ede2" />
          <path d="M0 96L180 20M-10 40L190 118M40 0L70 130M120 0L150 130M0 70H180" stroke="rgb(91 18 32 / 0.35)" strokeWidth="1.2" fill="none" />
          <path d="M0 106L180 30" stroke="#5b1220" strokeWidth="4" fill="none" />
          <path d="M10 0C50 50 120 70 180 96" stroke="#b08d57" strokeWidth="2.5" strokeDasharray="6 4" fill="none" />
          <circle cx="96" cy="66" r="22" fill="rgb(91 18 32 / 0.08)" stroke="#5b1220" strokeWidth="1.5" strokeDasharray="4 3" />
          <path d="M86 66v-14a10 10 0 0 1 20 0v14z" fill="#5b1220" />
        </svg>
      );
    default:
      return <Picture image={clipImages.cups.sand} sizes={sizes} alt="" imgClassName="nav-pv-img nav-pv-img--cup" />;
  }
}

/**
 * The top bar: the round mark and a small wordmark at the left, the pages in small caps in the
 * middle, EN · the cart · the account at the right; no bar over the page until you scroll.
 * The pages sit back at 55%; hovering (or focusing) one brings a soft beam of light down from the
 * top of the header onto it, with a few specks of dust in it. There is one beam: moving to
 * another page glides it across. The current page always keeps a dim beam. On desktop, a quarter
 * second into a hover a small polaroid of that page drops under it, tilted, and flips over to the
 * next page's picture as you move. After 120px of scrolling the header becomes a slim floating glass bar
 * (the logo, the pages, EN/ES, the cart, Sign in and a Book pill); back at the top it is the full header. Phones: the mark, the cart and "Menu", which opens a burgundy
 * full-screen menu with the pages in big condensed type, the current one in a spotlight.
 */
export function Nav() {
  const pathname = usePathname();
  const [solid, setSolid] = useState(false);
  const [capsule, setCapsule] = useState(false);
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  // the link in the light, and the one whose card is showing
  const [lit, setLit] = useState<string | null>(null);
  const [card, setCard] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);
  const linksRef = useRef<HTMLElement>(null);
  const beamRef = useRef<HTMLSpanElement>(null);
  const cardRef = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
    setLit(null);
    setCard(null);
  }

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setSolid(y > 12);
      setCapsule(y > CAPSULE_AT);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);


  // the beam (and the card) over a link: read its place once, on the event
  const current = NAV_MAIN.find(({ href }) => isCurrent(pathname, href))?.href ?? null;
  const target = lit ?? current;
  const place = useCallback((href: string | null) => {
    const links = linksRef.current;
    if (!links || !href) return;
    const a = links.querySelector<HTMLElement>(`[data-href="${href}"]`);
    if (!a) return;
    const x = a.offsetLeft + a.offsetWidth / 2;
    if (beamRef.current) beamRef.current.style.transform = `translate3d(${x}px, 0, 0)`;
    if (cardRef.current) cardRef.current.style.setProperty("--x", `${x}px`);
  }, []);
  useEffect(() => {
    place(target);
  }, [target, place]);
  useEffect(() => {
    const onResize = () => place(target);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [target, place]);

  const enter = (href: string) => {
    setLit(href);
    setArmed(true);
    window.clearTimeout(timer.current);
    if (card) setCard(href);
    else timer.current = window.setTimeout(() => setCard(href), PREVIEW_MS);
  };
  const leave = () => {
    window.clearTimeout(timer.current);
    setLit(null);
    setCard(null);
  };

  const tk = useTk();
  const menuLabel = tk("nav.menuButton", site.nav.menuButton);
  return (
    <>
      <header
        className="nav"
        data-solid={solid || undefined}
        data-glass={capsule || undefined}
        data-testid="site-nav"
      >
        <div className="nav-inner">
          <Link href="/" className="nav-logo" aria-label={`${business.fullName}: home`} data-testid="nav-logo">
            <RoundMark className="nav-logo-mark" size={46} compact />
            <span className="nav-logo-text" data-no-tr="">
              <span className="mark mark-wordmark" />
              <span className="nav-logo-sub">Coffee</span>
            </span>
          </Link>
          <nav ref={linksRef} className="nav-links" aria-label="Main" data-lit={lit ? "hover" : current ? "current" : undefined} onMouseLeave={leave} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && leave()}>
            {/* one beam of light, gliding from link to link */}
            <span ref={beamRef} className="nav-beam" aria-hidden="true" data-testid="nav-beam">
              <i />
              <i />
              <i />
            </span>
            {NAV_MAIN.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                data-href={href}
                className="nav-link"
                data-lit={target === href || undefined}
                aria-current={isCurrent(pathname, href) ? "page" : undefined}
                onMouseEnter={() => enter(href)}
                onFocus={() => setLit(href)}
              >
                {label}
              </Link>
            ))}
            {/* the polaroid under the hovered link (desktop; hidden from screen readers) */}
            <span ref={cardRef} className="nav-pv" aria-hidden="true" data-show={card || undefined} data-testid="nav-preview">
              {armed &&
                NAV_MAIN.map(({ href }) => (
                  <span key={href} className="nav-pv-face" data-on={card === href || undefined}>
                    <Preview href={href} />
                  </span>
                ))}
            </span>
          </nav>
          <div className="nav-end">
            {SPANISH_ON && <LangSwitch className="nav-lang" />}
            {opening.shop && <CartButton />}
            <AccountMenu />
            <Link href="/book/" className="nav-book" data-testid="nav-book">
              {site.nav.book}
            </Link>
            <button type="button" className="nav-menu-btn" aria-expanded={open} aria-controls="nav-sheet" onClick={() => setOpen(true)} data-testid="menu-button" data-no-tr="" aria-label={menuLabel}>
              <svg className="nav-burger" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <span className="sr-only">{menuLabel}</span>
            </button>
          </div>
        </div>
      </header>
      {open && <Sheet onClose={() => setOpen(false)} />}
    </>
  );
}

/** Phones: a burgundy full-screen menu, the pages in big condensed type, the current one in a spotlight. */
function Sheet({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const session = useSession();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const panel = ref.current;
    const lastFocus = document.activeElement as HTMLElement | null;
    panel?.querySelector<HTMLElement>("a, button")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>("a[href], button")];
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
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
  }, [onClose]);

  return (
    <div className="sheet on-dark" id="nav-sheet" role="dialog" aria-modal="true" aria-label="Menu" ref={ref} data-testid="nav-sheet">
      <div className="sheet-top">
        <RoundMark className="sheet-mark" size={40} />
        <button type="button" className="sheet-close" onClick={onClose}>
          Close
        </button>
      </div>
      <ul className="sheet-links">
        {NAV_MAIN.map(({ href, label }, i) => (
          <li key={href} style={{ ["--i" as string]: i }}>
            <Link href={href} className="sheet-link" onClick={onClose} aria-current={isCurrent(pathname, href) ? "page" : undefined}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="sheet-foot">
        {SPANISH_ON && <LangSwitch className="sheet-lang" />}
        <Link href={session ? "/account/" : "/login/"} className="sheet-small" onClick={onClose}>
          {session ? "Your account" : "Sign in"}
        </Link>
        <Link href="/book/?type=function" className="sheet-small" onClick={onClose}>
          {site.footer.functions}
        </Link>
        <a href={business.instagramUrl} target="_blank" rel="noreferrer" className="sheet-small">
          {business.instagramHandle}
          <span className="sr-only"> on Instagram (opens in a new tab)</span>
        </a>
      </div>
    </div>
  );
}
