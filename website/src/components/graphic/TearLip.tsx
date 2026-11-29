import type { CSSProperties } from "react";
import { image } from "@/lib/content";
import { LIP_BAND, LIP_MID } from "@/lib/tear";

const lips = { l: image("tear-lip-l"), r: image("tear-lip-r") };

/**
 * The photographic torn-paper lip along one side of a tear (the real torn edge,
 * traced, so it follows tearLeft / tearRight exactly). It is as tall as the
 * tear (--th) and sits with its line on the middle of its box; the parent moves
 * it with transforms. `l` has the paper on the left of the line, `r` on the right.
 */
export function TearLip({ side, className = "", style }: { side: "l" | "r"; className?: string; style?: CSSProperties }) {
  const lip = lips[side];
  const srcSet = (ext: string) => lip.widths.map((w) => `${lip.file}-${w}.${ext} ${w}w`).join(", ");
  return (
    <picture
      className={`tear-lip tear-lip--${side} ${className}`.trim()}
      style={{ ["--lip-w" as string]: `${LIP_BAND}`, ["--lip-mid" as string]: `${LIP_MID}`, ...style }}
    >
      <source type="image/avif" srcSet={srcSet("avif")} sizes="240px" />
      <img src={`${lip.file}-${lip.widths.at(-1)}.webp`} width={lip.width} height={lip.height} alt="" decoding="async" draggable={false} />
    </picture>
  );
}
