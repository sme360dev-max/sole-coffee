// npm run footer-art (step 2): the footer paintings (with the real logo on the sign) as AVIF + WebP at the sizes used.
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const ART = path.join(root, "_reference", "footer-art");
const OUT = path.join(root, "public", "img", "footer");
const SETS = [
  { src: "sole-footer-3x1-logo.png", name: "sole-footer-3x1", widths: [1280, 1920, 2560, 3072] },
  { src: "sole-footer-3x2-logo.png", name: "sole-footer-3x2", widths: [480, 768, 1080] },
];
await mkdir(OUT, { recursive: true });
for (const set of SETS) {
  for (const w of set.widths) {
    const img = sharp(path.join(ART, set.src)).resize({ width: w, kernel: "lanczos3" });
    await img.clone().avif({ quality: 52, effort: 6 }).toFile(path.join(OUT, `${set.name}-${w}.avif`));
    await img.clone().webp({ quality: 78, effort: 6 }).toFile(path.join(OUT, `${set.name}-${w}.webp`));
  }
  console.log(set.name, set.widths.join(", "));
}
