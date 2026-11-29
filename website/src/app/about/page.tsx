import "./about.css";
import type { Metadata } from "next";
import { business, clipImages, image, moments, site } from "@/lib/content";
import { Picture } from "@/components/Picture";
import { Pill } from "@/components/graphic/Pill";
import { Button } from "@/components/Button";

export const metadata: Metadata = {
  title: "About",
  description: business.story.paragraphs[0],
  alternates: { canonical: "/about/" },
};

const BAND_STICKERS = { coffee: "moka", brunch: "croissant", deli: "arch", bar: "spritz" } as const;

/**
 * About: the condensed opening (the headline split over two lines, an image
 * pill, the first lines of the story beside it); an asymmetric photo mosaic;
 * the journey of ŚOLE as an editorial column with a pull quote; a burgundy band
 * for the four moments of the day; a row of details; and the close.
 */
export default function AboutPage() {
  const [first, second, third, fourth] = business.story.paragraphs;
  const [lineA, lineB] = site.hero.headline.replace(/\.$/, "").split(", ");
  return (
    <main className="ab">
      <header className="split-head split-head--stack container ab-open" data-testid="about-hero">
        <div>
          <p className="label">{business.story.headline}</p>
          <h1 className="cond cond-xl ab-title">
            <span className="ab-line">
              {lineA} <Pill image={clipImages.pills.latte} eager />
            </span>{" "}
            <span className="ab-line tone-sand">{lineB}</span>
          </h1>
        </div>
        <p className="split-intro ab-lead">{first}</p>
      </header>

      {/* the mosaic: one large, one tall, offset */}
      <section className="ab-mosaic container" aria-label="The café" data-testid="about-mosaic">
        <figure className="ab-mosaic-big">
          <Picture image={image("about-hero-land")} sizes="(max-width: 767px) 100vw, 62vw" priority />
        </figure>
        <figure className="ab-mosaic-tall">
          <Picture image={image("about-detail-pendant")} sizes="(max-width: 767px) 60vw, 30vw" />
        </figure>
      </section>

      <article className="ab-story container" aria-label="Our story" data-testid="about-story">
        <h2 className="cond cond-l ab-story-title">{site.about.title}</h2>
        <div className="ab-text">
          <p>{second}</p>
          <blockquote className="ab-quote">
            <p>{site.about.quote}</p>
          </blockquote>
          <p>{third}</p>
          <p>{fourth}</p>
          <p className="ab-closing">{business.story.closing}</p>
          <p className="ab-signoff">{site.about.signoff}</p>
        </div>
      </article>

      {/* the burgundy band: the four moments of the day */}
      <section className="ab-band on-dark" aria-label="Coffee, brunch, deli and bar" data-testid="about-band">
        <ul className="container ab-band-row">
          {moments.map((moment) => {
            const key = moment.key as keyof typeof BAND_STICKERS;
            const sticker = clipImages.stickers[BAND_STICKERS[key]];
            return (
              <li key={moment.key} className="ab-band-col">
                <span className="ab-band-sticker" aria-hidden="true">
                  <Picture image={sticker} sizes="64px" alt="" />
                </span>
                <h3 className="cond ab-band-title">{moment.label.split(" · ")[1]}</h3>
                <p>{moment.line}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="ab-details container" aria-label="Details from the café" data-testid="about-grid">
        {[
          [image("about-detail-cups"), site.about.captions[1]],
          [image("about-detail-hands"), site.about.captions[2]],
          [image("about-detail-counter"), site.about.captions[3]],
        ].map(([img, caption]) => (
          <figure key={caption as string} className="ab-detail">
            <Picture image={img as ReturnType<typeof image>} sizes="(max-width: 767px) 100vw, 32vw" />
            <figcaption className="label">{caption as string}</figcaption>
          </figure>
        ))}
      </section>

      <section className="ab-close container" aria-labelledby="ab-close-title">
        <h2 id="ab-close-title" className="cond cond-xl ab-close-title">
          {site.about.close.replace(/\.$/, "")}
        </h2>
        <div className="ab-close-ctas">
          <Button href="/visit/">
            Visit
          </Button>
          <Button variant="secondary" href="/book/">
            Book a table
          </Button>
        </div>
      </section>
    </main>
  );
}
