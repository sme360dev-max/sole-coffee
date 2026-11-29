// npm run book-layers: the Book scenes as Le Bon builds them: one painted room (the base) and, on top, one
// full-canvas transparent layer per guest (Codex's painted layers, _reference/book-sole/layers/), plus the
// catering counter props. AVIF + WebP at the base's two widths.
// Writes public/book/scenes/<kind>-<w>.{avif,webp}, public/book/layers/<kind>/<id>-<w>.{avif,webp} and
// src/data/book-layers.json.
import sharp from "sharp";
import { mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const REF = path.join(root, "_reference", "book-sole");
const OUT = path.join(root, "public", "book");
const WIDTHS = [800, 1600];
await rm(path.join(OUT, "frames"), { recursive: true, force: true });
await rm(path.join(OUT, "layers"), { recursive: true, force: true });
await rm(path.join(OUT, "scenes"), { recursive: true, force: true });
await mkdir(path.join(OUT, "scenes"), { recursive: true });

const data = { canvas: { width: 1600, height: 1066 }, widths: WIDTHS, scenes: {} };
let bytes = 0;
const emit = async (src, file, q) => {
  for (const w of WIDTHS) {
    const r = sharp(src).resize({ width: w });
    await r.clone().avif({ quality: q.avif, effort: 6 }).toFile(`${file}-${w}.avif`);
    await r.clone().webp({ quality: q.webp, alphaQuality: 85, effort: 6 }).toFile(`${file}-${w}.webp`);
    for (const ext of ["avif", "webp"]) bytes += (await stat(`${file}-${w}.${ext}`)).size;
  }
};
for (const kind of ["table", "function", "catering"]) {
  await emit(path.join(REF, `sole-${kind}-base.png`), path.join(OUT, "scenes", kind), { avif: 55, webp: 80 });
  await mkdir(path.join(OUT, "layers", kind), { recursive: true });
  const names = (await readdir(path.join(REF, "layers", kind))).filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4)).sort();
  for (const id of names) await emit(path.join(REF, "layers", kind, `${id}.png`), path.join(OUT, "layers", kind, id), { avif: 60, webp: 82 });
  data.scenes[kind] = {
    base: `/book/scenes/${kind}`,
    people: names.filter((n) => n.startsWith("L")).map((n) => `/book/layers/${kind}/${n}`),
    props: names.filter((n) => n.startsWith("P")).map((n) => `/book/layers/${kind}/${n}`),
  };
}
await writeFile(path.join(root, "src", "data", "book-layers.json"), JSON.stringify(data, null, 1) + "\n");
console.log("book images:", (bytes / 1024 / 1024).toFixed(2), "MB");
