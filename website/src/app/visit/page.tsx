import "./visit.css";
import type { Metadata } from "next";
import { business, findUs, opening, site } from "@/lib/content";
import { cmsImage } from "@/lib/cms";
import { Picture } from "@/components/Picture";
import { MapPanel } from "@/components/MapPanel";
import { VisitStatus } from "@/components/VisitStatus";
import { Button } from "@/components/Button";
import { IconInstagram } from "@/components/Icons";
import realMenu from "@/data/real-menu.json";

export const metadata: Metadata = {
  title: "Visit",
  description: `${business.fullName}: ${business.address.value}. Open ${business.hours.value.map((r) => `${r.days} ${r.open} – ${r.close}`).join(", ")}.`,
  alternates: { canonical: "/visit/" },
};

/** "Kitchen closes at 3pm" on the printed menu → "3:00pm", written like the opening hours */
const kitchenTime = realMenu.footnotes.kitchen.match(/(\d{1,2})(?::(\d{2}))?\s?([ap]m)/i);
const kitchenCloses = kitchenTime ? `${kitchenTime[1]}:${kitchenTime[2] ?? "00"}${kitchenTime[3].toLowerCase()}` : null;

/** the real shop, painted (the footer's 3:2 painting), in the arch */
const PHOTO = [480, 768, 1080];
/** or the café's own photo, from the admin */
const ownPhoto = cmsImage("visit-photo");

/**
 * Visit, after Lumi Lane's Visit page: the arrival (a kicker, the big title with one italic accent, a
 * deck line, the facts in ruled rows: address, hours with the live open/closed line, Instagram; Book a
 * table and Get directions), the shop in an arch beside it with a caption; then the illustrated St Clair
 * map with the pin on 408 Cheltenham Parade; then how to find us, and get in touch.
 */
export default function VisitPage() {
  const v = site.visit;
  return (
    <main className="vsl">
      <section className="vsl-arrival container" aria-labelledby="visit-title">
        <div className="vsl-intro">
          <p className="vsl-kicker">{v.kicker}</p>
          <h1 className="vsl-title" id="visit-title">
            {v.heading[0]} <em>{v.heading[1]}</em>
          </h1>
          <p className="vsl-deck">{v.deck}</p>
          {opening.visitNotice && (
            <p className="vsl-opening" data-testid="visit-opening">
              {v.opening}{" "}
              <a href={business.instagramUrl} target="_blank" rel="noreferrer" className="vsl-link">
                {business.instagramHandle}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </p>
          )}
          <dl className="vsl-facts" data-testid="visit-facts">
            <div>
              <dt>{v.labels.address}</dt>
              <dd>
                <address data-testid="visit-address">{business.address.value}</address>
              </dd>
            </div>
            <div>
              <dt>{v.labels.hours}</dt>
              <dd>
                <ul className="vsl-hours">
                  {business.hours.value.map((row) => (
                    <li key={row.days}>
                      <span>{row.days}</span>
                      <span className="price">
                        {row.open} – {row.close}
                      </span>
                    </li>
                  ))}
                  {kitchenCloses && (
                    <li data-testid="visit-kitchen">
                      <span>Kitchen closes</span>
                      <span className="price">{kitchenCloses}</span>
                    </li>
                  )}
                </ul>
                <VisitStatus />
              </dd>
            </div>
            <div>
              <dt>{v.labels.follow}</dt>
              <dd>
                <a href={business.instagramUrl} target="_blank" rel="noreferrer" className="vsl-link vsl-ig">
                  <IconInstagram size={16} />
                  <span data-no-tr="">{business.instagramHandle}</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </dd>
            </div>
          </dl>
          <div className="vsl-actions">
            <Button href={business.mapsUrl} external target="_blank" rel="noreferrer" data-testid="visit-directions">
              {v.directions}
            </Button>
            <Button href="/book/" variant="secondary">
              {site.clip.book}
            </Button>
          </div>
        </div>
        <figure className="vsl-photo">
          <div className="vsl-arch">
            {ownPhoto ? (
              <Picture image={ownPhoto} sizes="(max-width: 899px) 92vw, 44vw" eager />
            ) : (
              <picture>
                <source type="image/avif" srcSet={PHOTO.map((w) => `/img/footer/sole-footer-real-3x2-${w}.avif ${w}w`).join(", ")} sizes="(max-width: 899px) 92vw, 44vw" />
                <source type="image/webp" srcSet={PHOTO.map((w) => `/img/footer/sole-footer-real-3x2-${w}.webp ${w}w`).join(", ")} sizes="(max-width: 899px) 92vw, 44vw" />
                <img src="/img/footer/sole-footer-real-3x2-1080.webp" width={1080} height={720} alt="The ŚOLE shopfront at St Clair Village, painted" />
              </picture>
            )}
          </div>
          <figcaption>{v.photoCaption}</figcaption>
        </figure>
      </section>

      <section className="vsl-map container" aria-labelledby="map-title">
        <h2 id="map-title" className="vsl-h2">
          {v.mapTitle}
        </h2>
        <MapPanel href={business.mapsUrl} label={business.address.value} />
        <div className="vsl-way" data-testid="visit-find">
          <h2 className="vsl-h2">
            {v.findTitle[0]} <em>{v.findTitle[1]}</em>
          </h2>
          <ol className="vsl-steps">
            {findUs.value.map((line, i) => (
              <li key={line}>
                <span className="vsl-step-n" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {line}
              </li>
            ))}
          </ol>
          <a href={business.mapsUrl} target="_blank" rel="noreferrer" className="vsl-link vsl-maps">
            {v.mapsLink}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </section>

      <section className="vsl-details container" aria-label={`${v.findTitle.join(" ")} · ${v.touchTitle.join(" ")}`}>
        <div className="vsl-touch">
          <h2 className="vsl-h2">
            {v.touchTitle[0]} <em>{v.touchTitle[1]}</em>
          </h2>
          <ul className="vsl-social">
            <li>
              <a href={business.instagramUrl} target="_blank" rel="noreferrer">
                <span>{v.labels.follow}</span>
                <span data-no-tr="">{business.instagramHandle}</span>
              </a>
            </li>
          </ul>
        </div>
      </section>
    </main>
  );
}
