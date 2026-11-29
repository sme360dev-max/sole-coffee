"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { business, hasDemoContent, site } from "@/lib/content";
import { adelaideNow, daysOf, openState } from "@/lib/hours";
import { DEMO_NOTE_ID, Demo } from "@/components/Demo";
import { IconInstagram } from "@/components/Icons";
import { RoundMark } from "@/components/graphic/RoundMark";

/** the painted shopfront's widths (public/img/footer, from npm run footer-art) */
const WIDE = [1280, 1920, 2560, 3072];
const TALL = [480, 768, 1080];

const reducedMotion = {
  subscribe: (listener: () => void) => {
    const list = window.matchMedia("(prefers-reduced-motion: reduce)");
    list.addEventListener("change", listener);
    return () => list.removeEventListener("change", listener);
  },
  get: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
};

/**
 * The footer on every page, on deep burgundy under a brass hairline. Top left, about half the
 * width: the ŚOLE mark large, the motto big in the serif, "St Clair" small. Top right,
 * two columns: Explore, and Visit (hours, the live open/closed line in Adelaide time, Instagram,
 * directions). Then a full-bleed band: the real shop at St Clair Village, painted. Then
 * the small print and back to top, and the demo note. Brass small-caps headings, cream links
 * whose underline draws in on hover; nothing else moves. Phones: the mark block, Explore and Visit
 * side by side, the band, the small print stacked.
 */
export function Footer() {
  const reduced = useSyncExternalStore(reducedMotion.subscribe, reducedMotion.get, () => false);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(adelaideNow());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  const f = site.footer;
  const rows = business.hours.value;
  const state = now ? openState(rows, now) : null;
  const status = state ? state.line : " ";
  const toTop = () => window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });

  return (
    <footer className="ft" data-testid="footer">
      {/* a fine paper grain over the burgundy */}
      <span className="ft-grain" aria-hidden="true" />
      <div className="ft-in ft-in--top">
        <div className="ft-top">
          <div className="ft-brand">
            <Link href="/" className="ft-logo" aria-label={`${business.fullName}: home`} data-no-tr="">
              <RoundMark className="ft-logo-mark" size={84} compact />
              <span className="mark mark-wordmark ft-logo-word" />
            </Link>
            <p className="ft-motto">
              {/* one sentence a line */}
              {f.motto.split(/(?<=\.) /).map((line, i) => (
                <span key={line}>
                  {i > 0 && " "}
                  {line}
                </span>
              ))}
            </p>
            <p className="ft-place">{f.place}</p>
          </div>

          <div className="ft-cols">
            <nav className="ft-col ft-explore" aria-label="Explore">
              <h2 className="ft-h">Explore</h2>
              <ul className="ft-list">
                {f.explore.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="ft-link" data-testid={item.href === "/book/?type=function" ? "footer-functions" : undefined}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <section className="ft-col ft-visit" aria-labelledby="ft-visit" data-testid="footer-visit">
              <h2 id="ft-visit" className="ft-h">
                Visit
              </h2>
              <address className="ft-addr" aria-label={business.address.value}>
                {f.addressLines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </address>
              <dl className="ft-hours">
                {rows.map((row) => (
                  <div key={row.days} data-today={(state && daysOf(row.days).includes(state.today)) || undefined}>
                    <dt>{row.days}</dt>
                    <dd>
                      <Demo demo={business.hours.demo}>
                        {row.open} – {row.close}
                      </Demo>
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="ft-status" data-open={state?.open || undefined} data-testid="footer-status">
                {status}
              </p>
              <ul className="ft-list ft-follow">
                <li>
                  <a href={business.instagramUrl} target="_blank" rel="noreferrer" className="ft-link ft-handle">
                    <IconInstagram size={18} />
                    <span data-no-tr="">{business.instagramHandle}</span>
                    <span className="sr-only"> on Instagram (opens in a new tab)</span>
                  </a>
                </li>
                <li>
                  <a href={business.mapsUrl} target="_blank" rel="noreferrer" className="ft-link" data-testid="footer-directions">
                    {f.directions}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </div>

      {/* the shopfront, painted, edge to edge: 3:1 from 768px up, 3:2 on phones; the whole painting, never cropped */}
      <div className="ft-band" aria-hidden="true" data-testid="footer-art">
        <picture>
          <source media="(min-width: 768px)" type="image/avif" srcSet={WIDE.map((w) => `/img/footer/sole-footer-real-3x1-${w}.avif ${w}w`).join(", ")} sizes="100vw" />
          <source media="(min-width: 768px)" type="image/webp" srcSet="/img/footer/sole-footer-real-3x1-1920.webp" />
          <source type="image/avif" srcSet={TALL.map((w) => `/img/footer/sole-footer-real-3x2-${w}.avif ${w}w`).join(", ")} sizes="100vw" />
          <source type="image/webp" srcSet={TALL.map((w) => `/img/footer/sole-footer-real-3x2-${w}.webp ${w}w`).join(", ")} sizes="100vw" />
          <img className="ft-band-img" src="/img/footer/sole-footer-real-3x2-1080.webp" width={1536} height={1024} alt="" loading="lazy" decoding="async" />
        </picture>
      </div>

      <div className="ft-in ft-in--bottom">
        <div className="ft-bottom">
          <p className="ft-small">
            © {now?.getFullYear() ?? 2026} {f.copyright}
            {f.legal.map((l) => (
              <span key={l}> · {l}</span>
            ))}
          </p>
          <button type="button" className="ft-link ft-totop" onClick={toTop} data-testid="back-to-top">
            {f.backToTop}
          </button>
        </div>
        {hasDemoContent && (
          <p className="ft-demo" data-testid="footer-demo-note">
            {f.demo}
          </p>
        )}
      </div>
      <p id={DEMO_NOTE_ID} className="sr-only">
        Sample information
      </p>
    </footer>
  );
}
