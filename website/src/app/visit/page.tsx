import "./visit.css";
import type { Metadata } from "next";
import { business, clipImages, opening, site } from "@/lib/content";
import { Pill } from "@/components/graphic/Pill";
import { MapPanel } from "@/components/MapPanel";
import { VisitTicket } from "@/components/VisitTicket";
import { FindUs } from "@/components/FindUs";
import { Spotlight } from "@/components/graphic/Spotlight";
import { IconInstagram } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Visit",
  description: `Find ${business.fullName} in ${business.suburb.value}.`,
  alternates: { canonical: "/visit/" },
};

/** Visit: the condensed title with a pill; on the dark stage, the illustrated St Clair map in an arch window and the visit ticket (address, live hours, the stub to tear off for directions); how to find us. */
export default function VisitPage() {
  // "Find us in St Clair." over two lines
  const words = site.about.close.replace(/\.$/, "").split(" ");
  const findTitle = [words.slice(0, 2).join(" "), words.slice(2).join(" ")];
  return (
    <main className="vs">
      <header className="split-head container">
        <div>
          <p className="label">Visit</p>
          <h1 id="visit-title" className="cond cond-xl vs-title">
            <span className="vs-line">
              {findTitle[0]} <Pill image={clipImages.pills.beans} eager />
            </span>{" "}
            <span className="vs-line tone-sand">{findTitle[1]}</span>
          </h1>
        </div>
        {opening.visitNotice && (
          <p className="split-intro vs-opening" data-testid="visit-opening">
            {site.visit.opening}{" "}
            <a href={business.instagramUrl} target="_blank" rel="noreferrer" className="text-link vs-ig">
              <IconInstagram size={15} />
              {business.instagramHandle}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        )}
      </header>
      {/* the map and the ticket, on the dark stage under one light */}
      <Spotlight as="section" className="vs-stage" aria-label="Map, address and hours" pool={false}>
        <div className="vs-wall container">
          <MapPanel href={business.mapsUrl} label={site.visit.title} />
          <VisitTicket />
        </div>
      </Spotlight>

      <section className="vs-find container" aria-labelledby="find-title" data-testid="visit-find">
        <h2 id="find-title" className="cond cond-l vs-find-title">
          How to find us
        </h2>
        <FindUs />
      </section>
    </main>
  );
}
