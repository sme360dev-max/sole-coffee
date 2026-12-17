"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { business, site } from "@/lib/content";
import { adelaideNow, openState } from "@/lib/hours";
import { Demo } from "@/components/Demo";
import { IconInstagram } from "@/components/Icons";
import { FooterArtwork } from "@/components/FooterArtwork";

export function Footer() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(adelaideNow());
    const first = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
    };
  }, []);

  const f = site.footer;
  const rows = business.hours.value;
  const state = now ? openState(rows, now) : null;

  return (
    <footer className="ft" data-testid="footer">
      <FooterArtwork />
      <div className="container ft-in">
        <div className="ft-top">
          <div className="ft-brand">
            <Link href="/" className="ft-logo" aria-label={`${business.fullName} home`}>
              <span className="mark mark-wordmark" aria-hidden="true" />
            </Link>
            <p className="ft-motto">A little European charm.<br />A lot of soul.</p>
          </div>
          <nav className="ft-explore" aria-label="Footer">
            <h2>Explore</h2>
            <ul className="ft-list">
              {f.explore.map((item) => (
                <li key={item.href}><Link href={item.href} className="ft-link" data-testid={item.href === "/book/?type=function" ? "footer-functions" : undefined}>{item.label}</Link></li>
              ))}
            </ul>
          </nav>
          <section className="ft-visit" aria-labelledby="ft-visit" data-testid="footer-visit">
            <h2 id="ft-visit">Find us</h2>
            <address>
              {f.addressLines.map((line) => <span key={line}>{line}</span>)}
            </address>
            <dl className="ft-hours">
              {rows.map((row) => (
                <div key={row.days}><dt>{row.days}</dt><dd><Demo demo={business.hours.demo}>{row.open} – {row.close}</Demo></dd></div>
              ))}
            </dl>
            <p className="ft-status" data-open={state?.open || undefined} data-testid="footer-status">{state?.line}</p>
            <ul className="ft-list ft-contact">
              <li><a href={business.mapsUrl} target="_blank" rel="noreferrer" className="ft-link" data-testid="footer-directions">{f.directions}<span className="sr-only"> (opens in a new tab)</span></a></li>
              <li><a href={business.instagramUrl} target="_blank" rel="noreferrer" className="ft-link"><IconInstagram size={17} /><span>{business.instagramHandle}</span><span className="sr-only"> on Instagram (opens in a new tab)</span></a></li>
              {!business.phone.demo && <li><a href={`tel:${business.phone.value}`} className="ft-link">{business.phone.value}</a></li>}
              {!business.email.demo && <li><a href={`mailto:${business.email.value}`} className="ft-link">{business.email.value}</a></li>}
            </ul>
          </section>
        </div>
        <div className="ft-engraving" aria-hidden="true" />
        <div className="ft-bottom">
          <p>© {now?.getFullYear() ?? 2026} {f.copyright}{f.legal.map((label) => <span key={label}> · {label}</span>)}</p>
          <button type="button" className="ft-link" onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })} data-testid="back-to-top">{f.backToTop}</button>
        </div>
      </div>
    </footer>
  );
}
