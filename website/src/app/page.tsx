import type { CSSProperties } from "react";
import Link from "next/link";
import { Picture } from "@/components/Picture";
import { EndingTable } from "@/components/home/landing/EndingScene";
import { FindMap } from "@/components/home/landing/FindMap";
import { Frame } from "@/components/home/landing/HeroFrame";
import { LandingMotion } from "@/components/home/landing/LandingMotion";
import { MenuCards } from "@/components/home/landing/MenuCards";
import { OpenStatus } from "@/components/home/landing/OpenStatus";
import { ArrowIcon } from "@/components/home/landing/ArrowIcon";
import { Wordmark } from "@/components/home/landing/Wordmark";
import { business, opening } from "@/lib/content";
import { endingPhotos, heroFloats, hoursLine, infoFacts, introLines, introPhotos, landingCopy as copy, menuTickets } from "@/lib/home-landing";
import s from "./home-landing.module.css";

const vars = (values: Record<string, string | number>) => values as CSSProperties;

/** the foil finish on the wordmark (the press filter and the sheen) */
const FOIL = { sheenClassName: s.sheen };
/** the band under the hero: what the café does (the facts have their own row further down) */
const bandWords = [copy.badge[0], ...business.offer];

function BandRun() {
  return (
    <span className={s.run}>
      {[0, 1, 2].flatMap((rep) =>
        bandWords.map((word) => (
          <span key={`${rep}-${word}`} className={s.runWord}>
            {word}
          </span>
        )),
      )}
    </span>
  );
}

export default function HomePage() {
  const bookingLabel = opening.book === "list" ? "Join the opening list" : "Book a table";
  const [charm, soul, place] = copy.heroLines;

  return (
    <main id="main-content" tabIndex={-1} className={`${s.landing} editorial`} data-landing="">
      <LandingMotion />

      {/* 1 · hero */}
      <section className={`${s.hero} on-red`} data-hero="" data-loops="" data-testid="landing-hero" aria-labelledby="landing-title">
        <Frame s={s} labels={copy.frameLabels} />
        <OpenStatus className={s.status} testId="hero-status" lower />
        <div className={s.stage}>
          <h1 id="landing-title" className={s.wordWrap}>
            <Wordmark className={s.wordmark} foil={FOIL} />
            <span className="sr-only"> Coffee House &amp; Bar, St Clair</span>
          </h1>
          {heroFloats.map((item) => (
            <div key={item.image.id} className={s.float} style={vars({ "--x": item.x, "--y": item.y, "--w": item.w, "--r": `${item.r}deg`, "--bob": `${item.bob}px`, "--t": `${item.t}s` })}>
              <div className={s.floatBob}>
                <Picture image={item.image} sizes="(max-width: 699px) 18vw, 9vw" alt="" eager />
              </div>
            </div>
          ))}
        </div>
        <div className={s.heroFoot}>
          <p className={s.heroLine}>{place}</p>
          <div className={s.ctas}>
            <Link href="/menu/" className="cta" data-testid="hero-menu">Explore the menu</Link>
            <Link href="/book/" className="cta cta--line" data-testid="hero-book">{bookingLabel}</Link>
          </div>
        </div>
      </section>

      {/* 2 · the thin band */}
      <section id="landing-marquee" className={s.band} data-loops="" aria-label={bandWords.join(", ")}>
        <div className={s.track} aria-hidden="true">
          <BandRun />
          <BandRun />
        </div>
      </section>

      {/* 3 · intro */}
      <section className={`${s.wrap} ${s.intro}`} aria-labelledby="landing-intro">
        <div className={s.introCopy}>
          <p className="kicker">{copy.badge[0]}</p>
          <h2 id="landing-intro" className="headline" data-testid="intro-statement">
            {charm} <em>{soul}</em>
          </h2>
          <div className={s.introBody}>
            {introLines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <Link href="/about/" className={s.textLink}>
            Our story <ArrowIcon className={s.arrow} />
          </Link>
        </div>
        <div className={s.photos} data-reveal="">
          {introPhotos.map((photo) => (
            <div key={photo.id} className={s.photo}>
              <Picture image={photo} sizes="(max-width: 699px) 56vw, 330px" />
            </div>
          ))}
        </div>
      </section>

      {/* 4 · menu preview */}
      <section className={`${s.wrap} ${s.menu}`} aria-labelledby="landing-menu">
        <p className="kicker">{copy.labels.menu}</p>
        <h2 id="landing-menu" className="headline">{copy.menuTitle[0]}</h2>
        <MenuCards items={menuTickets} />
        <Link href="/menu/" className="cta cta--line" data-testid="full-menu">
          See the full menu <ArrowIcon className={s.arrow} />
        </Link>
      </section>

      {/* 5 · info strip + find us */}
      <section className={s.wrap} aria-label="At a glance">
        <ul className={s.facts}>
          {infoFacts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </section>

      <section className={`${s.wrap} ${s.find}`} aria-labelledby="landing-find">
        <FindMap href={business.mapsUrl} s={s} />
        <div className={s.findBody}>
          <p className="kicker">{copy.labels.find}</p>
          <h2 id="landing-find" className="headline">Find us</h2>
          <dl className={s.findList}>
            <div>
              <dt>Address</dt>
              <dd>{business.address.value}</dd>
            </div>
            <div>
              <dt>Hours</dt>
              <dd>
                {hoursLine}
                <OpenStatus className={s.findStatus} testId="find-status" lower />
              </dd>
            </div>
            <div>
              <dt>Instagram</dt>
              <dd>
                <a href={business.instagramUrl} target="_blank" rel="noopener noreferrer" className={s.findLink}>{business.instagramHandle}</a>
              </dd>
            </div>
          </dl>
          <div className={s.ctas}>
            <a href={business.mapsUrl} target="_blank" rel="noopener noreferrer" className="cta" data-testid="directions">Get directions</a>
            <Link href="/visit/" className={s.textLink}>Visit page <ArrowIcon className={s.arrow} /></Link>
          </div>
        </div>
      </section>

      {/* 6 · booking: the ending */}
      <section className={`${s.booking} on-red`} data-ending="" aria-labelledby="landing-booking">
        <div className={s.wrap}>
          <p className="kicker">{copy.labels.booking}</p>
          <h2 id="landing-booking" className="headline">{copy.bookingTitle.join(" ")}</h2>
          <div className={s.scene} data-reveal="">
            <Picture image={endingPhotos[0]} sizes="(max-width: 699px) 44vw, 250px" className={s.side} alt="" />
            <EndingTable s={s} />
            <Picture image={endingPhotos[1]} sizes="(max-width: 699px) 80vw, 460px" className={s.side} alt="" />
          </div>
          <div className={s.ctas}>
            <Link href="/book/" className="cta" data-testid="booking-book">{opening.book === "list" ? bookingLabel : copy.quickBook}</Link>
            <Link href="/book/?type=function" className="cta cta--line" data-testid="booking-functions">Functions</Link>
          </div>
          <OpenStatus className={s.bookingStatus} testId="booking-status" lower />
        </div>
      </section>
    </main>
  );
}
