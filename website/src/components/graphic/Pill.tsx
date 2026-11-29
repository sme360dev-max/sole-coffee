import type { ImageAsset } from "@/lib/content";
import { Picture } from "@/components/Picture";

/** An image pill set inline in the big condensed type (the clip's bean / latte capsules). */
export function Pill({ image, eager = false }: { image: ImageAsset; eager?: boolean }) {
  return (
    <span className="ipill" aria-hidden="true">
      <Picture image={image} sizes="(max-width: 767px) 24vw, 14vw" alt="" eager={eager} />
    </span>
  );
}
