import "./home.css";
import "./clip.css";
import { clipImages, image } from "@/lib/content";
import { preloadImage } from "@/lib/preload";
import { CUP_SIZES, Clip } from "@/components/home/Clip";

export default function HomePage() {
  // the first paint: the hero cups (the sand cup is the LCP), then the bean halves the intro opens on
  preloadImage(clipImages.cups.sand, CUP_SIZES.sand);
  preloadImage(clipImages.cups.charcoal, CUP_SIZES.front);
  preloadImage(image("bean-l"), "(max-width: 767px) 46vw, 26vw");
  preloadImage(image("bean-r"), "(max-width: 767px) 46vw, 26vw");

  return (
    <main className="home">
      <Clip />
    </main>
  );
}
