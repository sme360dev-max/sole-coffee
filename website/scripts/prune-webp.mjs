/**
 * Keeps one WebP per image: the largest width.
 *
 * Every browser the site targets decodes AVIF, so the responsive srcsets are AVIF only
 * (components/Picture.tsx and the few <picture>s that build their own). WebP stays as the
 * plain <img src> fallback, at full size, for the rare browser without AVIF. The footer
 * painting keeps one WebP per shape (real-3x1-1920 for wide screens, real-3x2-1080 for phones).
 *
 * The AVIF files are never touched. Runs at the end of `npm run images` and of
 * `npm run footer-art`, or alone:
 *   node scripts/prune-webp.mjs          (delete)
 *   node scripts/prune-webp.mjs --dry    (only report)
 */
import { readFile, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dry = process.argv.includes("--dry");
const manifest = JSON.parse(await readFile(path.join(root, "src", "data", "images.json"), "utf8"));

const doomed = [];
for (const entry of Object.values(manifest)) {
  const largest = Math.max(...entry.widths);
  for (const w of entry.widths) if (w !== largest) doomed.push(path.join(root, "public", `${entry.file}-${w}.webp`));
}
const FOOTER_KEEP = new Set(["sole-footer-real-3x1-1920.webp", "sole-footer-real-3x2-1080.webp"]);
const footerDir = path.join(root, "public", "img", "footer");
for (const name of await readdir(footerDir).catch(() => [])) {
  if (name.endsWith(".webp") && !FOOTER_KEEP.has(name)) doomed.push(path.join(footerDir, name));
}

let removed = 0;
let bytes = 0;
for (const file of doomed) {
  const info = await stat(file).catch(() => null);
  if (!info) continue;
  bytes += info.size;
  removed++;
  if (!dry) await rm(file);
}
console.log(`prune-webp: ${dry ? "would remove" : "removed"} ${removed} smaller WebP files (${(bytes / 1024 / 1024).toFixed(2)} MB)`);
