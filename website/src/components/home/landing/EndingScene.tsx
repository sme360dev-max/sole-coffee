import type { CSSProperties } from "react";
import { Picture } from "@/components/Picture";
import type { ImageAsset } from "@/lib/content";
import { endingTable } from "@/lib/home-landing";

type Styles = Record<string, string>;

const srcSet = (image: ImageAsset, ext: string) => image.widths.map((w) => `${image.file}-${w}.${ext} ${w}w`).join(", ");

/**
 * The ending's centrepiece: a real photo of a reserved table on its soft floor shadow.
 * Phones get a tighter crop of the same photo.
 */
export function EndingTable({ s }: { s: Styles }) {
  const { image, phone, shadow } = endingTable;
  const style = {
    "--ar": `${image.width} / ${image.height}`,
    "--ar-phone": `${phone.width} / ${phone.height}`,
  } as CSSProperties;
  return (
    <div className={s.endTable} data-testid="ending-table" style={style}>
      <Picture image={shadow} sizes="(max-width: 1300px) 54vw, 640px" className={s.endTableShadow} alt="" />
      <picture className={s.endTablePhoto}>
        <source media="(max-width: 699px)" type="image/avif" srcSet={srcSet(phone, "avif")} sizes="90vw" />
        <source media="(max-width: 699px)" type="image/webp" srcSet={srcSet(phone, "webp")} sizes="90vw" />
        <source type="image/avif" srcSet={srcSet(image, "avif")} sizes="(max-width: 1300px) 54vw, 640px" />
        <source type="image/webp" srcSet={srcSet(image, "webp")} sizes="(max-width: 1300px) 54vw, 640px" />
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
    </div>
  );
}
