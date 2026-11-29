// npm run footer-art (step 1). Reads _reference/footer-art/sole-footer-3x{1,2}.png, writes the -logo versions beside them.
// Footer paintings: replace the painted sign lettering with the real ŚOLE logo.
// 1. paint the lettering area with the sign's own burgundy (sampled per row, so the shading stays)
// 2. render the real logo (emblem + ŚOLE wordmark + COFFEE HOUSE & BAR) in brass/cream, transparent
// 3. composite it centred on the same area, at the same height as the painted lettering
import sharp from "sharp";
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const ART = path.join(root, "_reference", "footer-art");
// the painted lettering (measured), the sign band around it
const JOBS = [
  { src: "sole-footer-3x1.png", out: "sole-footer-3x1-logo.png", box: { x0: 1555, x1: 2016, y0: 182, y1: 340 }, band: { x0: 947, x1: 2737, y0: 168, y1: 347 } },
  { src: "sole-footer-3x2.png", out: "sole-footer-3x2-logo.png", box: { x0: 557, x1: 901, y0: 200, y1: 316 }, band: { x0: 101, x1: 1437, y0: 180, y1: 341 } },
];
const BRASS = "#C9A56B";
const CREAM = "#F6F0E6";

// the logo, drawn by the browser with the site's own fonts and wordmark
const font = (f) => pathToFileURL(path.join(root, "src", "app", "fonts", f)).href;
const wordmark = readFileSync(path.join(root, "public", "brand", "wordmark-sole.svg"), "utf8").replace('fill="currentColor"', `fill="${CREAM}"`);
const html = `<!doctype html><html><head><style>
@font-face { font-family: C; src: url(${font("cormorant-600.woff2")}); font-weight: 600; }
@font-face { font-family: J; src: url(${font("jost-500.woff2")}); font-weight: 500; }
html, body { margin: 0; background: transparent; }
#logo { display: inline-flex; align-items: center; gap: 46px; padding: 8px; }
#mark { width: 250px; height: 250px; color: ${BRASS}; }
#words { display: grid; justify-items: center; gap: 4px; }
#wm { height: 300px; display: block; margin-block: -40px -30px; }
#wm svg { height: 100%; width: auto; display: block; }
#tag { font-family: J; font-weight: 500; font-size: 44px; letter-spacing: 0.2em; color: ${BRASS}; white-space: nowrap; margin-right: -0.2em; }
</style></head><body><div id="logo">
<svg id="mark" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46.5" fill="none" stroke="currentColor" stroke-width="3.4"/><circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" stroke-width="1.4"/><text x="50" y="66" text-anchor="middle" font-family="C" font-weight="600" font-size="46" fill="currentColor">Ś</text></svg>
<div id="words"><span id="wm">${wordmark}</span><span id="tag">COFFEE HOUSE &amp; BAR</span></div>
</div></body></html>`;

const b = await chromium.launch();
const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1600, height: 600 } });
await p.setContent(html, { waitUntil: "load" });
await p.evaluate(() => document.fonts.ready);
const logoPng = await p.locator("#logo").screenshot({ omitBackground: true });
await b.close();
const trimmed = await sharp(logoPng).trim({ threshold: 1 }).png().toBuffer();
const lm = await sharp(trimmed).metadata();

for (const job of JOBS) {
  const file = path.join(ART, job.src);
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const C = info.channels;
  const out = Buffer.from(data);
  const { box, band } = job;
  const pad = 10;
  const fx0 = box.x0 - pad, fx1 = box.x1 + pad;
  const fy0 = Math.max(band.y0 + 1, box.y0 - 16), fy1 = Math.min(band.y1 - 3, box.y1 + pad);
  // each row's burgundy: the median of the band on both sides of the lettering, on that row
  for (let y = fy0; y <= fy1; y++) {
    const s = [];
    for (let x = band.x0 + 30; x < fx0 - 20; x += 3) s.push(x);
    for (let x = fx1 + 20; x < band.x1 - 30; x += 3) s.push(x);
    const ch = [0, 1, 2].map((k) => s.map((x) => data[(y * W + x) * C + k]).sort((a, b) => a - b)[Math.floor(s.length / 2)]);
    for (let x = fx0; x <= fx1; x++) {
      // a soft edge over the last few pixels, so the patch has no seam
      const e = Math.min(x - fx0, fx1 - x, y - fy0, fy1 - y);
      const t = e >= 4 ? 1 : (e + 1) / 5;
      const i = (y * W + x) * C;
      for (let k = 0; k < 3; k++) out[i + k] = Math.round(ch[k] * t + data[i + k] * (1 - t));
    }
  }
  // the logo at the painted lettering's height, centred on it
  // the same size as the painted lettering: fitted inside its box
  const bw = box.x1 - box.x0, bh = box.y1 - box.y0;
  const k = Math.min(bw / lm.width, bh / lm.height);
  const w = Math.round(lm.width * k), h = Math.round(lm.height * k);
  const logo = await sharp(trimmed).resize({ width: w, height: h, kernel: "lanczos3" }).png().toBuffer();
  const left = Math.round((box.x0 + box.x1) / 2 - w / 2);
  const top = Math.round((box.y0 + box.y1) / 2 - h / 2);
  await sharp(out, { raw: { width: W, height: info.height, channels: C } })
    .composite([{ input: logo, left, top }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(ART, job.out));
  console.log(job.out, "logo", w, "x", h, "at", left, top, "(painted width", box.x1 - box.x0 + ")");
}
