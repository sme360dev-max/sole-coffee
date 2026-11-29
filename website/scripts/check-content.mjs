/**
 * Pre-launch gate:  npm run check:content
 *
 * Lists every value in src/data/*.json that is still flagged `"demo": true`
 * and every demo image in src/data/images.json, and exits 1 while any remain.
 * The site is only ready to launch (and to be indexed) when this passes.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const load = async (file) => JSON.parse(await readFile(path.join(root, "src", "data", file), "utf8"));
const found = [];

function walk(node, trail, file) {
  if (Array.isArray(node)) return node.forEach((child, i) => walk(child, `${trail}[${child?.name ?? i}]`, file));
  if (typeof node !== "object" || node === null) return;
  if (node.demo === true) {
    const value = "value" in node ? JSON.stringify(node.value) : "price" in node ? `$${node.price}` : "";
    found.push(`${file}  ${trail || "(whole file)"}${value ? `  =  ${value.length > 70 ? `${value.slice(0, 67)}…` : value}` : ""}`);
  }
  for (const [key, child] of Object.entries(node)) if (!key.startsWith("_")) walk(child, trail ? `${trail}.${key}` : key, file);
}

for (const file of ["business.json", "menu.json", "functions.json", "site.json"]) walk(await load(file), "", file);
const images = await load("images.json");
const demoImages = Object.entries(images).filter(([, image]) => image.demo);

if (found.length === 0 && demoImages.length === 0) {
  console.log("check:content  no demo values left. Ready to launch.");
  process.exit(0);
}
console.log(`check:content  ${found.length} demo values and ${demoImages.length} demo images remain:\n`);
for (const line of found) console.log(`  ${line}`);
if (demoImages.length) console.log(`\n  images.json  ${demoImages.map(([id]) => id).join(", ")}`);
console.log("\nReplace them (src/data/*.json, src/data/photos/) before launch.");
process.exit(1);
