import type { CSSProperties } from "react";
import { Picture } from "@/components/Picture";
import type { ImageAsset } from "@/lib/content";
import { endingCollage, endingTable, type CollageTile } from "@/lib/home-landing";
import { Doodle } from "./Doodles";
import { Star } from "./Star";

type Styles = Record<string, string>;

const srcSet = (image: ImageAsset, ext: string) => image.widths.map((w) => `${image.file}-${w}.${ext} ${w}w`).join(", ");

/**
 * The ending's centrepiece: a real photo of a reserved table on its soft floor shadow.
 * Phones get a tighter crop of the same photo. The outer box drifts a little slower than
 * the page (LandingMotion, --sy); the inner one rises in once.
 */
export function EndingTable({ s }: { s: Styles }) {
  const { image, phone, shadow } = endingTable;
  const style = {
    "--ar": `${image.width} / ${image.height}`,
    "--ar-phone": `${phone.width} / ${phone.height}`,
  } as CSSProperties;
  return (
    <div className={s.endTable} data-sticker="0.08" data-testid="ending-table" style={style}>
      <div className={s.endTableIn} data-reveal="">
        <Picture image={shadow} sizes="(max-width: 899px) 64vw, 46vw" className={s.endTableShadow} alt="" />
        <picture className={s.endTablePhoto}>
          <source media="(max-width: 699px)" type="image/avif" srcSet={srcSet(phone, "avif")} sizes="90vw" />
          <source media="(max-width: 699px)" type="image/webp" srcSet={srcSet(phone, "webp")} sizes="90vw" />
          <source type="image/avif" srcSet={srcSet(image, "avif")} sizes="(max-width: 899px) 64vw, 46vw" />
          <source type="image/webp" srcSet={srcSet(image, "webp")} sizes="(max-width: 899px) 64vw, 46vw" />
          <img
            src={`${image.file}-${image.widths.at(-1)}.webp`}
            width={image.width}
            height={image.height}
            alt={image.alt}
            loading="lazy"
            decoding="async"
            draggable={false}
            data-source={image.source}
          />
        </picture>
        {/* three doodled wisps over the cappuccino in the photo */}
        <Doodle name="steam" className={s.endSteam} />
      </div>
    </div>
  );
}

function TileFace({ tile, s }: { tile: CollageTile; s: Styles }) {
  if (tile.kind === "stub") {
    const [a, b] = tile.lines ?? ["", ""];
    return (
      <div className={s.tileStub}>
        <span>{a}</span>
        <Star className={s.tileStubStar} />
        <span>{b}</span>
      </div>
    );
  }
  if (!tile.image) return null;
  return (
    <div className={tile.kind === "polaroid" ? s.tilePolaroid : s.tileCard}>
      <Picture image={tile.image} sizes={tile.kind === "polaroid" ? "(max-width: 699px) 40vw, 15vw" : "(max-width: 699px) 34vw, 13vw"} alt="" />
    </div>
  );
}

/**
 * The pinboard round the table: tilted cards, polaroids and ticket stubs in both gutters.
 * They fly in from the edges once (staggered), then drift with the scroll at their own speed.
 * Phones keep four: two above the title, two below the buttons.
 */
export function EndingCollage({ s }: { s: Styles }) {
  return (
    <div className={s.collage} data-reveal="" aria-hidden="true" data-testid="ending-collage">
      {endingCollage.map((tile, i) => (
        <div
          key={i}
          className={`${s.tile} ${tile.side === "l" ? s.tileLeft : s.tileRight}`}
          data-sticker={tile.f}
          data-phone={tile.phone}
          style={{ "--x": tile.x, "--y": tile.y, "--w": tile.w, "--r": `${tile.r}deg`, "--i": i % 5 } as CSSProperties}
        >
          <div className={s.tileFly}>
            <div className={s.tileTilt}>
              <TileFace tile={tile} s={s} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
