import type { MenuItem } from "@/lib/content";
import { LivePrice } from "@/components/LivePrice";
import { Arch, NICHE } from "@/components/graphic/Arch";
import { Spotlight } from "@/components/graphic/Spotlight";
import { Picture } from "@/components/Picture";

/**
 * A dish in its niche, in the gallery light: the niche photo cropped to its arch, dimmed towards
 * the edges, with a narrow beam on the dish and a pool on the marble (the LED line ready to run on
 * hover). Without a photo: a dark arch with the name large in the beam and the price under it.
 */
export function NicheArch({ item, sizes, eager = false }: { item: MenuItem; sizes: string; eager?: boolean }) {
  if (!item.tile) {
    return (
      <span className="nt-arch nt-arch--type" style={{ ["--ratio" as string]: `${NICHE.ratio}` }}>
        <Spotlight as="span" variant="object" className="nt-spot" />
        <span className="nt-type" aria-hidden="true">
          <span className="nt-type-tab">{item.tabLabel}</span>
          <span className="nt-type-name">{item.name}</span>
          <LivePrice id={item.id} price={item.price} className="nt-type-price price" />
        </span>
      </span>
    );
  }
  return (
    <Arch ratio={NICHE.ratio} inset={NICHE.inset} bottom={NICHE.bottom} run="hover" className="nt-arch">
      <Picture image={item.tile} sizes={sizes} alt="" eager={eager} />
      <span className="nt-shade" aria-hidden="true" />
      <Spotlight as="span" variant="object" className="nt-spot" />
    </Arch>
  );
}
