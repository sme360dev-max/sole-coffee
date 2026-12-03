import { Fragment, type CSSProperties } from "react";
import localFont from "next/font/local";
import Link from "next/link";
import { preload } from "react-dom";
import { Picture } from "@/components/Picture";
import { Badge } from "@/components/home/landing/Badge";
import { FindMap } from "@/components/home/landing/FindMap";
import { MenuTickets } from "@/components/home/landing/MenuTickets";
import { Doodle } from "@/components/home/landing/Doodles";
import { Beam, Frame, GoldDust, Ribbon } from "@/components/home/landing/HeroLuxe";
import { HeroIntro } from "@/components/home/landing/HeroIntro";
import { EndingCollage, EndingTable } from "@/components/home/landing/EndingScene";
import { LandingMotion } from "@/components/home/landing/LandingMotion";
import { OpenStatus } from "@/components/home/landing/OpenStatus";
import { ArrowIcon, PinIcon, Star } from "@/components/home/landing/Star";
import { Emblem, Wordmark, WordmarkFront } from "@/components/home/landing/Wordmark";
import { business, opening } from "@/lib/content";
import { aboutStamps, heroBokeh, heroDish, heroFloats, hoursLine, infoFacts, landingCopy as copy, menuTickets, stickers, type Bokeh, type Float } from "@/lib/home-landing";
import { preloadImage } from "@/lib/preload";
import s from "./home-landing.module.css";

/** the homepage's display face (Bricolage Grotesque, declared in home-landing.module.css) */
const DISPLAY_FONT = "/home-landing/fonts/bricolage-landing-latin.woff2";

// the handwritten labels over the big titles (homepage only), subset by scripts/build-fonts.mjs
const script = localFont({
  variable: "--font-script",
  display: "swap",
  src: [{ path: "./fonts/instrument-serif-italic.woff2", weight: "400", style: "italic" }],
  fallback: ["Georgia", "serif"],
});

const DISH_SIZES = "(max-width: 699px) 72vw, 36vw";

/** the intro statement, word by word; the last three ("stay a while.") get the doodled underline */
const introWords = copy.introStatement.split(" ");
const UNDERLINED = 3;

const vars = (values: Record<string, string | number>) => values as CSSProperties;

/** the cup's cut-out at its smallest width: the hero cup's shadow on the letters is drawn from it */
const CUP_CAST = { src: `${heroDish.image.file}-480.webp`, className: s.cast };
/** the foil finish on both layers of the wordmark (the press filter and the sheen) */
const FOIL = { sheenClassName: s.sheen };
/**
 * Once the "lights on" entrance has been seen this session (HeroIntro), the hero opens on its
 * final state: every entrance animation off, and the sheen's first sweep comes sooner.
 */
const INTRO_SEEN_CSS = `${[s.dimmer, s.beam, s.dust, s.dishIn, s.dishShadow, s.dishShadowCss, s.steam, s.letter, s.cast, s.floatIn, s.bokehIn, s.ribbon, s.frameRail, s.frameLabel, s.status, s.heroFoot, s.badge, s.scrollCue]
  .map((c) => `.${c}`)
  .join(",")},.${s.frameCorner} path,.${s.accentDoodle} path{animation:none!important}.${s.sheen}{animation-delay:.5s!important}`;
/** the hero's own words for the marquee under it, so the two bands never repeat each other */
const marqueeWords = [copy.badge[0], ...infoFacts.slice(0, 3)];

/** the oversized script on the hero's wall: one long line, shifted per row so each row starts elsewhere */
const wallLine = Array.from({ length: 3 }, () => copy.heroWall.join(" · ")).join(" · ");

/** three thin wisps of steam over the cup (SVG, softly blurred) */
function Steam() {
  return (
    <svg className={s.steam} viewBox="0 0 120 150" aria-hidden="true" data-steam="">
      <defs>
        <filter id="landing-steam-blur" x="-50%" y="-20%" width="200%" height="140%">
          <feGaussianBlur stdDeviation="2.6" />
        </filter>
      </defs>
      <g filter="url(#landing-steam-blur)" fill="none" stroke="#f5ece0" strokeLinecap="round">
        <path className={s.wisp} d="M40 148c-10-18 8-30-2-48s-12-30 2-48" pathLength={1} strokeWidth="7" style={vars({ "--w": 0 })} />
        <path className={s.wisp} d="M62 150c10-20-10-32 0-52s12-30-2-52" pathLength={1} strokeWidth="8" style={vars({ "--w": 1 })} />
        <path className={s.wisp} d="M84 148c-8-16 8-28 0-44s-10-28 4-46" pathLength={1} strokeWidth="6" style={vars({ "--w": 2 })} />
      </g>
    </svg>
  );
}

function FloatItem({ item, index }: { item: Float; index: number }) {
  // drift away from the centre on the way out
  const dx = item.x - 50;
  const dy = item.y - 50;
  const len = Math.hypot(dx, dy) || 1;
  // only the sharp ones (between and in front of the letters) can be thrown
  const sharp = item.layer !== "back";
  return (
    <div
      className={s.float}
      data-layer={item.layer}
      data-phone={item.phone || undefined}
      data-float={sharp ? "" : undefined}
      data-drag={sharp ? "" : undefined}
      style={vars({ "--x": item.x, "--y": item.y, "--w": item.w, "--d": item.d, "--r": `${item.r}deg`, "--bob": `${item.bob}px`, "--t": `${item.t}s`, "--n": index, "--ox": (dx / len).toFixed(3), "--oy": (dy / len).toFixed(3) })}
    >
      <div className={s.floatPar}>
        <div className={s.floatBob}>
          <div className={s.floatIn}>
            <Picture image={item.image} sizes="(max-width: 699px) 22vw, 11vw" alt="" eager />
          </div>
        </div>
      </div>
    </div>
  );
}

/** a big out-of-focus piece at the hero's edge (depth of field), partly cropped by it */
function BokehItem({ item, index }: { item: Bokeh; index: number }) {
  return (
    <div className={s.bokeh} data-side={item.side} aria-hidden="true" style={vars({ "--y": item.y, "--w": item.w, "--r": `${item.r}deg`, "--d": item.d, "--n": index })}>
      <div className={s.bokehPar}>
        <div className={s.bokehIn}>
          <Picture image={item.image} sizes="(max-width: 699px) 30vw, 16vw" alt="" eager />
        </div>
      </div>
    </div>
  );
}

/** a hero line, with the accent word ("soul") in yellow over a hand-drawn underline */
function HeroLine({ line }: { line: string }) {
  const at = line.toLowerCase().indexOf(copy.heroAccent);
  if (at < 0) return <span>{line}</span>;
  const end = at + copy.heroAccent.length;
  return (
    <span>
      {line.slice(0, at)}
      <span className={s.accent}>
        {line.slice(at, end)}
        <Doodle name="underline" className={s.accentDoodle} reveal={false} />
      </span>
      {line.slice(end)}
    </span>
  );
}

/** a small tilted photo sticker that drifts with the scroll (LandingMotion: --sy, --sr) */
function Sticker({ sticker, className }: { sticker: (typeof stickers)[keyof typeof stickers]; className: string }) {
  return (
    <div className={`${s.sticker} ${className}`} data-sticker={sticker.f} style={vars({ "--r": `${sticker.r}deg` })} aria-hidden="true">
      <div className={s.stickerInner}>
        <Picture image={sticker.image} sizes="160px" alt="" />
      </div>
    </div>
  );
}

/** a big title's handwritten label, then its lines rising from a mask (data-reveal) */
function ScriptLabel({ children, doodle }: { children: string; doodle?: React.ReactNode }) {
  return (
    <p className={s.script}>
      {children}
      {doodle}
    </p>
  );
}
function RiseLine({ children, i = 0 }: { children: React.ReactNode; i?: number }) {
  return (
    <span className={s.riseLine} style={vars({ "--l": i })}>
      <span>{children}</span>
    </span>
  );
}

function MarqueeRun({ words }: { words: string[] }) {
  return (
    <span className={s.run}>
      {[0, 1, 2].map((rep) =>
        words.map((word) => (
          <span key={`${rep}-${word}`} className={s.runWord}>
            {word}
            <Star className={s.runStar} />
          </span>
        )),
      )}
    </span>
  );
}

export default function HomePage() {
  preloadImage(heroDish.image, DISH_SIZES);
  preload(DISPLAY_FONT, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  const bookingLabel = opening.book === "list" ? "Join the opening list" : "Book a table";

  return (
    <main id="main-content" tabIndex={-1} className={`${s.landing} ${script.variable}`} data-landing="">
      <HeroIntro seenCss={INTRO_SEEN_CSS} />
      <LandingMotion />

      {/* the custom cursor (fine pointers only; LandingMotion moves it) */}
      <div className={s.cursor} data-cursor-el="" aria-hidden="true">
        <span className={s.cursorDisc} />
        <span className={s.cursorRing} />
        <Star className={s.cursorStar} />
        <span className={s.cursorLabel} data-cursor-label="" />
      </div>

      {/* the cup that travels from the hero down to the menu (a fixed layer, scrubbed by scroll) */}
      <div className={s.cupTravel} data-cup-travel="" aria-hidden="true">
        <Picture image={heroDish.image} sizes={DISH_SIZES} alt="" eager />
      </div>

      {/* 1 · hero */}
      <section className={s.hero} data-hero="" data-loops="" data-testid="landing-hero" aria-labelledby="landing-title">
        {/* the wall: oversized script lettering drifting very slowly, then the vignette and the pointer's warm light */}
        <div className={s.wall} aria-hidden="true">
          {[0, 1, 2].map((row) => (
            <p key={row} className={s.wallRow} style={vars({ "--row": row })}>
              {wallLine}
            </p>
          ))}
        </div>
        <div className={s.vignette} aria-hidden="true" />
        <div className={s.pointerLight} data-pointer-light="" aria-hidden="true" />
        <Frame s={s} labels={copy.frameLabels} />
        {/* "lights on": the hero starts nearly dark and brightens once the cup and the letters are lit */}
        <div className={s.dimmer} aria-hidden="true" />
        <OpenStatus className={s.status} testId="hero-status" />

        {/* back to front: light pool, the spotlight, soft floats, the wordmark (and the cup's shadow on it),
            the gold dust, the ribbon, sharp floats, the cup, the front piece of the L, the big floats,
            the depth-of-field beans */}
        <div className={s.stage}>
          <div className={s.pool} aria-hidden="true" />
          <Beam s={s} />
          <h1 id="landing-title" className={s.wordWrap} data-cursor="ring" data-keep-clear="">
            <Wordmark className={s.wordmark} letterClassName={s.letter} cast={CUP_CAST} foil={FOIL} />
            <span className="sr-only"> Coffee House &amp; Bar, St Clair</span>
          </h1>
          <GoldDust s={s} />
          <Ribbon s={s} words={copy.ribbon} />
          <div className={s.dish} data-testid="hero-dish" data-dish="">
            <div className={s.dishPar} data-dish-real="">
              {heroDish.shadow ? (
                <Picture image={heroDish.shadow} sizes={DISH_SIZES} alt="" className={s.dishShadow} eager />
              ) : (
                <span className={s.dishShadowCss} aria-hidden="true" />
              )}
              <div className={s.dishIn} data-ripple-host="">
                <Picture image={heroDish.image} sizes={DISH_SIZES} priority />
                {heroDish.shadow && <Steam />}
              </div>
            </div>
          </div>
          <div className={`${s.wordWrap} ${s.wordFront}`} data-word-front="" aria-hidden="true">
            <WordmarkFront className={s.wordmark} letterClassName={s.letter} cast={CUP_CAST} foil={FOIL} />
          </div>
          {heroFloats.map((item, i) => (
            <FloatItem key={item.image.id} item={item} index={i} />
          ))}
          {heroBokeh.map((item, i) => (
            <BokehItem key={item.image.id + item.side} item={item} index={i} />
          ))}
        </div>

        <Badge words={copy.badge} s={s} />

        <div className={s.heroFoot}>
          <p className={s.heroLines} data-keep-clear="">
            {copy.heroLines.map((line) => (
              <HeroLine key={line} line={line} />
            ))}
          </p>
          <div className={s.heroCtas} data-keep-clear="">
            <Link href="/menu/" className={s.pillYellow} data-testid="hero-menu">Explore the menu</Link>
            <Link href="/book/" className={s.pillOutline} data-testid="hero-book">{bookingLabel}</Link>
          </div>
        </div>
        <a href="#landing-marquee" className={s.scrollCue} aria-label="Scroll to the next section">
          <span>Scroll</span>
          <span className={s.scrollLine} aria-hidden="true" />
        </a>
      </section>

      {/* 2 · marquee */}
      <section id="landing-marquee" className={s.marquee} aria-label={marqueeWords.join(", ")}>
        <div className={`${s.band} ${s.bandFront}`} data-loops="" data-marquee-band="" aria-hidden="true">
          <div className={s.track} data-marquee="">
            <MarqueeRun words={marqueeWords} />
            <MarqueeRun words={marqueeWords} />
          </div>
        </div>
      </section>

      {/* 3 · intro */}
      <section className={s.intro} aria-labelledby="landing-intro">
        <Star className={s.introStar} />
        <div className={s.introCopy}>
          <h2 id="landing-intro" className={s.statement} data-fill="" data-testid="intro-statement">
            <span className="sr-only">{copy.introStatement}</span>
            <span aria-hidden="true">
              {introWords.slice(0, -UNDERLINED).map((word, i) => (
                <Fragment key={i}>
                  {i > 0 && " "}
                  <span className={s.word} data-word="">{word}</span>
                </Fragment>
              ))}{" "}
              {/* the closing words, underlined by hand once the fill reaches them */}
              <span className={s.underlined}>
                {introWords.slice(-UNDERLINED).map((word, i) => (
                  <Fragment key={i}>
                    {i > 0 && " "}
                    <span className={s.word} data-word="">{word}</span>
                  </Fragment>
                ))}
                <Doodle name="underline" className={s.underlineDoodle} reveal={false} />
              </span>
            </span>
          </h2>
          <Doodle name="arrow" className={s.introArrow} />
        </div>
        <div className={s.stamps} data-reveal="">
          {aboutStamps.map((stamp, i) => (
            <figure key={stamp.image.id} className={s.stamp} style={vars({ "--i": i })}>
              <div className={s.stampPaper}>
                {stamp.image ? <Picture image={stamp.image} sizes="(max-width: 699px) 60vw, 22vw" /> : <span className={s.stampFallback}>{stamp.fallback}</span>}
              </div>
            </figure>
          ))}
          <Emblem className={s.stampEmblem} />
          {/* in the stamps' free top-right corner (bottom-left on phones), clear of both stamps */}
          <Sticker sticker={stickers.intro} className={s.stickerIntro} />
        </div>
      </section>

      {/* 4 · menu highlights */}
      <section className={s.menu} data-loops="" aria-labelledby="landing-menu">
        <div className={s.titleBlock} data-reveal="">
        <ScriptLabel>{copy.labels.menu}</ScriptLabel>
        <h2 id="landing-menu" className={s.menuTitle}>
          <RiseLine>{copy.menuTitle[0]}</RiseLine>
          <span className={s.menuTitleSub}>
            <Star className={s.menuStar} />
            {copy.menuTitle[1]}
            <span className={s.cupSlot} data-cup-slot="" aria-hidden="true">
              <Picture image={heroDish.image} sizes="160px" alt="" />
            </span>
          </span>
        </h2>
        </div>
        <MenuTickets tickets={menuTickets} tryThis={copy.tryThis} />
        <Link href="/menu/" className={s.pillCream} data-testid="full-menu">
          See the full menu <ArrowIcon className={s.pillArrow} />
        </Link>
      </section>

      {/* 5 · info strip + find us */}
      <section className={s.strip} data-loops="" aria-label="At a glance">
        <ul className={s.facts}>
          {infoFacts.map((fact, i) => (
            <li key={fact}>
              {i > 0 && <Star className={s.factStar} />}
              <span>{fact}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={s.find} aria-labelledby="landing-find">
        <Sticker sticker={stickers.findBottom} className={s.stickerFindBottom} />
        <div className={s.findLead}>
          <Sticker sticker={stickers.findTop} className={s.stickerFindTop} />
          <div className={`${s.titleBlock} ${s.titleBlockStart}`} data-reveal="">
            <ScriptLabel doodle={<Doodle name="squiggle" className={s.squiggleDoodle} />}>{copy.labels.find}</ScriptLabel>
            <h2 id="landing-find" className={s.findTitle}>
              <RiseLine>
                <PinIcon className={s.pin} />
                Find us
              </RiseLine>
              <Doodle name="star" className={s.findStarDoodle} />
            </h2>
          </div>
          <FindMap href={business.mapsUrl} s={s} />
        </div>
        <div className={s.findBody}>
          <dl className={s.findList}>
            <div>
              <dt>Address</dt>
              <dd>{business.address.value}</dd>
            </div>
            <div>
              <dt>Hours</dt>
              <dd>
                {hoursLine}
                <OpenStatus className={s.findStatus} testId="find-status" />
              </dd>
            </div>
            <div>
              <dt>Instagram</dt>
              <dd>
                <a href={business.instagramUrl} target="_blank" rel="noopener noreferrer" className={s.findLink}>{business.instagramHandle}</a>
              </dd>
            </div>
          </dl>
          <div className={s.findCtas}>
            <a href={business.mapsUrl} target="_blank" rel="noopener noreferrer" className={s.pillYellow} data-testid="directions">Get directions</a>
            <Link href="/visit/" className={s.textLink}>Visit page <ArrowIcon className={s.pillArrow} /></Link>
          </div>
        </div>
      </section>

      {/* 6 · booking: the ending scene */}
      <section className={s.booking} data-ending="" aria-labelledby="landing-booking">
        <div className={s.heroTexture} aria-hidden="true" />
        <div className={s.endGlow} aria-hidden="true" />
        <EndingCollage s={s} />
        <div className={s.titleBlock} data-reveal="">
          <ScriptLabel doodle={<Doodle name="heart" className={s.heartDoodle} />}>{copy.labels.booking}</ScriptLabel>
          <h2 id="landing-booking" className={s.bookingTitle}>
            <RiseLine>{copy.bookingTitle[0]}</RiseLine>
            <RiseLine i={1}>{copy.bookingTitle[1]}</RiseLine>
          </h2>
        </div>
        <EndingTable s={s} />
        <div className={s.bookingCtas}>
          <Link href="/book/" className={s.pillYellow} data-testid="booking-book">{opening.book === "list" ? bookingLabel : copy.quickBook}</Link>
          <Link href="/book/?type=function" className={s.pillOutline} data-testid="booking-functions">Functions</Link>
        </div>
        <OpenStatus className={s.bookingStatus} testId="booking-status" lower />
      </section>
    </main>
  );
}
