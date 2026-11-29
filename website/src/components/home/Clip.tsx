import type { CSSProperties, ReactNode } from "react";
import { type ImageAsset, clipImages, image, site } from "@/lib/content";
import { tearLeft, tearRight } from "@/lib/tear";
import { TearLip } from "@/components/graphic/TearLip";
import { RoundMark } from "@/components/graphic/RoundMark";
import { ClipMotion } from "@/components/home/ClipMotion";
import { HeroStatus } from "@/components/home/HeroStatus";
import { HeroWords } from "@/components/home/HeroWords";
import { Button } from "@/components/Button";


/** How long the intro runs before the overlay is taken away for good (the CSS is done by then). */
export const INTRO_MS = 1800;

/**
 * Runs before anything is painted: plays the intro once per session (never with
 * reduced motion) and ends it when its time is up, or at once on any input.
 */
const DECIDE = `(function(){var d=document.documentElement,e=["pointerdown","keydown","wheel","touchmove"];try{if(sessionStorage.getItem("sole.intro")||matchMedia("(prefers-reduced-motion: reduce)").matches){d.dataset.intro="done";return}sessionStorage.setItem("sole.intro","1")}catch(x){d.dataset.intro="done";return}d.dataset.intro="play";function f(){if(d.dataset.intro!=="play")return;d.dataset.intro="done";e.forEach(function(n){removeEventListener(n,f)});dispatchEvent(new Event("sole:intro"))}e.forEach(function(n){addEventListener(n,f,{passive:true})});setTimeout(f,${INTRO_MS})})()`;

/** every cup can turn into the biggest slot, so all are sized for it; the front shot for Secret Sauce */
export const CUP_SIZES = {
  sand: "(max-width: 767px) 52vw, 36vw",
  front: "(max-width: 767px) 62vw, 44vw",
} as const;

function Img({ img, sizes, eager = false, high = false, alt = "", className }: { img: ImageAsset; sizes: string; eager?: boolean; high?: boolean; alt?: string; className?: string }) {
  const set = (ext: string) => img.widths.map((w) => `${img.file}-${w}.${ext} ${w}w`).join(", ");
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <img src={`${img.file}-${img.widths.at(-1)}.webp`} width={img.width} height={img.height} alt={alt} decoding="async" loading={eager ? "eager" : "lazy"} fetchPriority={high ? "high" : undefined} draggable={false} />
    </picture>
  );
}

/** A cup: placed (left/top/height), flown by the scroll, raised by the intro, floating, parallaxed, tilted. */
function Cup({ name, img, sizes, depth, high = false, children }: { name: string; img: ImageAsset; sizes: string; depth: number; high?: boolean; children?: ReactNode }) {
  return (
    <div className={`cup cup--${name}`} style={{ ["--ar" as string]: `${img.width / img.height}`, ["--d" as string]: depth }} data-testid={`cup-${name}`}>
      <div className="cup-fly">
        <div className="cup-in">
          <div className="cup-float">
            <div className="cup-tilt">
              <Img img={img} sizes={sizes} eager high={high} />
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Sticker({ name, img, i }: { name: string; img: ImageAsset; i: number }) {
  return (
    <span className={`sticker sticker--${name}`} style={{ ["--ar" as string]: `${img.width / img.height}`, ["--i" as string]: i }} data-testid={`sticker-${name}`}>
      <span className="sticker-pop">
        <Img img={img} sizes="(max-width: 767px) 22vw, 12vw" eager />
      </span>
    </span>
  );
}

function Pill({ img }: { img: ImageAsset }) {
  return (
    <span className="pill" aria-hidden="true">
      <Img img={img} sizes="(max-width: 767px) 22vw, 12vw" />
    </span>
  );
}

/**
 * Home, after the Lounge clip, in one pinned stage:
 *  1. the intro: a warm dark brown screen, the glowing bean; a jagged tear opens down its middle
 *     into a cream gap, the halves part (each with half the bean) and the sand cup rises through
 *     the gap; then the halves leave (≤ 1.8s, once per session, any input skips it);
 *  2. the hero: cream with soft window light, four ŚOLE cups placed as in the clip and slowly
 *     turning through their four places, stickers popping in, three small stats top right, the
 *     compact title and "Shop now" bottom left;
 *  3. scrolling: the charcoal cup is the shared element: it moves to the middle, straightens and
 *     grows while the other cups fly out and the stickers fade, and "Secret Sauce" builds round it.
 * Everything is 2D images moved by transform/opacity from one scroll value (ClipMotion).
 */
export function Clip() {
  const { cups, stickers, pills } = clipImages;
  const [first, ...rest] = site.hero.headline.split(", ");
  const second = rest.join(", ");
  const { sauce } = site.clip;
  return (
    <section className="clip" id="clip" aria-labelledby="hero-title" data-testid="hero">
      <script dangerouslySetInnerHTML={{ __html: DECIDE }} />
      <div className="clip-pin" style={{ ["--p" as string]: 0 } as CSSProperties}>
        {/* the stats, top right */}
        <dl className="clip-stats" data-testid="hero-stats">
          {site.clip.stats.map((stat) => (
            <div key={stat.label}>
              <dt>{stat.value}</dt>
              <dd>{stat.label}</dd>
            </div>
          ))}
        </dl>

        {/* section 2: Secret Sauce (built round the charcoal cup as the hero scrolls away) */}
        <div className="sauce" data-testid="sauce" aria-hidden="false">
          <p className="sauce-label">{sauce.label}</p>
          <p className="sauce-question">{sauce.question}</p>
          <h2 className="sauce-head">
            <span className="sauce-side sauce-side--l">
              <span className="sauce-line">{sauce.left[0]}</span>
              <span className="sauce-line">{sauce.left[1]}</span>
              <span className="sauce-pills">
                <Pill img={pills.beans} />
              </span>
            </span>
            <span className="sauce-side sauce-side--r">
              <span className="sauce-line">
                {sauce.right[0]} <Pill img={pills.latte} />
              </span>
              <span className="sauce-line">{sauce.right[1]}</span>
              <span className="sauce-pills">
                <Pill img={pills.focaccia} />
              </span>
            </span>
          </h2>
        </div>

        {/* the cups */}
        <div className="clip-cups" aria-hidden="true">
          <Cup name="burgundy" img={cups.burgundy} sizes={CUP_SIZES.sand} depth={0.35} />
          <Cup name="sand" img={cups.sand} sizes={CUP_SIZES.sand} depth={0.7} high />
          <Cup name="terracotta" img={cups.terracotta} sizes={CUP_SIZES.sand} depth={0.45} />
          <Cup name="charcoal" img={cups.charcoal} sizes={CUP_SIZES.front} depth={0.9}>
            <Img img={cups.charcoalFront} sizes={CUP_SIZES.front} className="cup-front" />
          </Cup>
        </div>

        <div className="clip-stickers" aria-hidden="true">
          <Sticker name="croissant" img={stickers.croissant} i={0} />
          <Sticker name="moka" img={stickers.moka} i={1} />
          <Sticker name="bean" img={stickers.bean} i={2} />
        </div>
        <span className="sticker sticker--sauce" aria-hidden="true" style={{ ["--ar" as string]: `${stickers.moka.width / stickers.moka.height}` }}>
          <span className="sticker-pop">
            <Img img={stickers.moka} sizes="(max-width: 767px) 22vw, 12vw" />
          </span>
        </span>

        {/* the words, bottom left */}
        <div className="clip-copy">
          <div className="clip-headline">
            <h1 id="hero-title" className="clip-title" data-testid="hero-title">
              <span className="clip-line">
                <HeroWords text={`${first},`} from={0} />
              </span>{" "}
              <span className="clip-line">
                <HeroWords text={second} from={first.split(" ").length} soul="soul" />
              </span>
            </h1>
            {/* the round seal, pressed on the paper over the end of "charm" */}
            <span className="clip-seal" aria-hidden="true">
              <RoundMark className="clip-mark" />
            </span>
          </div>
          <div className="clip-actions">
            <Button href="/menu/" className="clip-shop" data-testid="shop-now">
              {site.clip.shop}
            </Button>
            <Button href="/book/" variant="secondary" className="clip-book" data-testid="hero-book">
              {site.clip.book}
            </Button>
          </div>
          <HeroStatus />
        </div>

        {/* the intro overlay: the dark halves and their paper lips, the bean halves, a few pieces */}
        <div className="intro" aria-hidden="true" data-testid="intro">
          <TearLip side="r" className="intro-lip intro-lip--r" />
          <TearLip side="l" className="intro-lip intro-lip--l" />
          <div className="intro-half intro-half--l" style={{ clipPath: tearLeft }} />
          <div className="intro-half intro-half--r" style={{ clipPath: tearRight }} />
          {(["l", "r"] as const).map((side) => (
            <span key={side} className={`ibean ibean--${side}`}>
              <Img img={image(`bean-${side}`)} sizes="(max-width: 767px) 46vw, 26vw" eager />
            </span>
          ))}
          {[1, 3, 5, 7].map((n, i) => (
            <span key={n} className="ishard" style={{ ["--i" as string]: i } as CSSProperties}>
              <Img img={image(`shard-${n}`)} sizes="64px" eager />
            </span>
          ))}
        </div>
      </div>
      <ClipMotion />
    </section>
  );
}
