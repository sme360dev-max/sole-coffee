/**
 * Image pipeline:  node scripts/build-images.mjs
 *
 * Reads the approved v2 photography in _reference/v2-images (read-only; see its
 * MANIFEST.md) and _reference/clip (the cups, stickers and pills), the wax seal
 * blank in _reference/gpt-images, and any
 * client photos in src/data/photos/, and writes AVIF + WebP files at the sizes
 * the site displays to public/img/, with the typed manifest src/data/images.json,
 * the human-readable AI image log src/data/ai-manifest.md and the torn-paper
 * contour src/data/tear.json. Originals are never modified.
 *
 * Every manifest entry carries
 *   source: "ai-demo"   an AI-generated image from _reference/v2-images (or the wax seal blank)
 *           "rendered"  rendered in code (the three.js cup)
 *           "client"    a real photo supplied by the client (src/data/photos/)
 *   demo:   true for everything except "client" and "rendered"
 *
 * To give a menu item a real photo: drop  src/data/photos/<id>.jpg  (or .png),
 * run `npm run images`, and set  "image": "<id>"  on the item in src/data/menu.json.
 */
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// the source images live outside the repo, in ../../sole-archive/_reference beside sole-coffee (or website/_reference if copied back)
const refRoot = existsSync(path.join(root, "_reference")) ? path.join(root, "_reference") : path.join(root, "..", "..", "sole-archive", "_reference");
const ref = (...p) => path.join(refRoot, ...p);
const v2 = (name) => ref("v2-images", `${name}.png`);
const outDir = path.join(root, "public", "img");
const DEMO_NOTE = "AI-generated demo (Codex v2 set) — replace with a real photo when available";

sharp.cache(false);
const manifest = {};
/** the AI manifest: one line per image, with the source file and what it shows */
const log = [];

/** Write one image at several widths in AVIF + WebP and record it. */
async function emit(id, pipeline, meta, widths, { alpha = false, quality } = {}) {
  const base = await pipeline.png().toBuffer();
  const { width, height } = await sharp(base).metadata();
  const sizes = [...new Set(widths.map((w) => Math.min(w, width)))].sort((a, b) => a - b);
  const q = quality ?? (alpha ? 60 : 54);
  for (const w of sizes) {
    const resized = sharp(base).resize({ width: w, kernel: "lanczos3" });
    await resized.clone().avif({ quality: q, effort: 5 }).toFile(path.join(outDir, `${id}-${w}.avif`));
    await resized.clone().webp({ quality: Math.min(92, q + 24), alphaQuality: 90, effort: 5 }).toFile(path.join(outDir, `${id}-${w}.webp`));
  }
  const largest = sizes.at(-1);
  manifest[id] = {
    file: `/img/${id}`,
    widths: sizes,
    width: largest,
    height: Math.round((height / width) * largest),
    alt: meta.alt,
    source: meta.source,
    demo: meta.source === "ai-demo",
    ...(meta.note ? { note: meta.note } : {}),
  };
  log.push({ id, from: meta.from ?? "", shows: meta.shows ?? "", source: meta.source });
  process.stdout.write(`  ${id}  ${sizes.join("/")}\n`);
}


/** RGBA buffer helpers */
async function rgba(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}
const fromRaw = (data, width, height) => sharp(data, { raw: { width, height, channels: 4 } });
const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ───────────── the torn-paper edge ─────────────
   The contour of the real torn edge in paper-tear-edge.png (row by row), given a slow
   extra wander so the tear reads at screen size. Both lips are built from the photo,
   row by row, so their edges follow exactly the same line: the right lip is the photo
   shifted, the left lip is each row mirrored about the contour. The line is written
   to src/data/tear.json for the clip-paths in code. */
const TEAR_H = 1536;
const BAND = 340;
const BAND_MID = 170;

function wander(t) {
  return 40 * Math.sin(2 * Math.PI * (0.92 * t + 0.13)) + 21 * Math.sin(2 * Math.PI * (2.35 * t + 0.41)) + 9 * Math.sin(2 * Math.PI * (4.6 * t + 0.77));
}

async function tear() {
  const src = await rgba(v2("paper-tear-edge"));
  const { data, width: W, height: H } = src;
  if (H !== TEAR_H) throw new Error("paper-tear-edge.png: unexpected height");
  const edge = [];
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W && data[(y * W + x) * 4 + 3] < 128) x++;
    edge.push(x);
  }
  const mean = edge.reduce((a, b) => a + b, 0) / H;
  const contour = edge.map((x, y) => BAND_MID + (x - mean) + wander(y / H));
  const right = Buffer.alloc(BAND * H * 4);
  const left = Buffer.alloc(BAND * H * 4);
  const sample = (x, y, out, o) => {
    const xi = Math.round(x);
    if (xi < 0 || xi >= W) {
      // beyond the photo: flat paper (right of the edge) or nothing (left of it)
      if (xi >= W) data.copy(out, o, (y * W + W - 1) * 4, (y * W + W) * 4);
      return;
    }
    data.copy(out, o, (y * W + xi) * 4, (y * W + xi) * 4 + 4);
  };
  for (let y = 0; y < H; y++) {
    const c = contour[y];
    for (let bx = 0; bx < BAND; bx++) {
      const o = (y * BAND + bx) * 4;
      sample(bx - c + edge[y], y, right, o);
      sample(edge[y] + (c - bx), y, left, o);
    }
  }
  const meta = (side) => ({ alt: "", source: "ai-demo", note: DEMO_NOTE, from: "paper-tear-edge.png", shows: `torn paper lip (${side})` });
  await emit("tear-lip-r", fromRaw(right, BAND, H), meta("right"), [110, 170, 240], { alpha: true, quality: 62 });
  await emit("tear-lip-l", fromRaw(left, BAND, H), meta("left"), [110, 170, 240], { alpha: true, quality: 62 });
  // the line, every 8 rows: x is in source pixels from the band's middle, per 1536 of height
  const step = 8;
  const points = [];
  for (let y = 0; y <= H; y += step) {
    const c = contour[Math.min(H - 1, y)];
    points.push([Number(((c - BAND_MID) / TEAR_H).toFixed(5)), Number((y / H).toFixed(5))]);
  }
  await writeFile(
    path.join(root, "src", "data", "tear.json"),
    JSON.stringify({ _note: "Generated by scripts/build-images.mjs from paper-tear-edge.png. x: offset from the middle, in tear heights; y: 0-1 down. band: the lip image width per tear height; mid: where x=0 sits in it.", band: BAND / TEAR_H, mid: BAND_MID / BAND, points }) + "\n",
  );
  return { contour };
}

/* ───────────── the intro bean, split along the tear ─────────────
   The bean is cut out of its dark backdrop (its own silhouette, softened at the
   edge) and split in two along the same line as the screen: the bean box is shown
   at BEAN_H of the tear's height, centred, so screen and bean line up exactly. */
const BEAN_CROP = { left: 500, top: 200, width: 485, height: 634 };
const BEAN_H = 0.5;

async function bean(contour) {
  const src = await rgba(v2("intro-bean"));
  const { width: CW, height: CH } = BEAN_CROP;
  const cut = Buffer.alloc(CW * CH * 4);
  const cx = 742.5;
  const cy = 517;
  const rx = 206;
  const ry = 296;
  for (let y = 0; y < CH; y++) {
    for (let x = 0; x < CW; x++) {
      const sx = x + BEAN_CROP.left;
      const sy = y + BEAN_CROP.top;
      const i = (sy * src.width + sx) * 4;
      const o = (y * CW + x) * 4;
      const r = src.data[i];
      const g = src.data[i + 1];
      const b = src.data[i + 2];
      const lum = 0.3 * r + 0.55 * g + 0.15 * b;
      // inside the ellipse: solid; near its edge: by brightness (the backdrop is near-black)
      const d = Math.hypot((sx - cx) / rx, (sy - cy) / ry);
      const inner = 1 - smooth(0.9, 0.97, d);
      const bright = smooth(16, 34, lum) * (1 - smooth(1.0, 1.06, d));
      const a = Math.max(inner, bright);
      cut[o] = r;
      cut[o + 1] = g;
      cut[o + 2] = b;
      cut[o + 3] = Math.round(255 * a);
    }
  }
  // which side of the tear each bean pixel is on (with a 1px soft edge)
  const halves = { l: Buffer.from(cut), r: Buffer.from(cut) };
  for (let y = 0; y < CH; y++) {
    const t = 0.5 + ((y - CH / 2) / CH) * BEAN_H;
    const row = Math.max(0, Math.min(TEAR_H - 1, Math.round(t * TEAR_H)));
    const off = ((contour[row] - BAND_MID) / TEAR_H) * (CH / BEAN_H);
    const split = CW / 2 + off;
    for (let x = 0; x < CW; x++) {
      const o = (y * CW + x) * 4 + 3;
      const k = Math.max(0, Math.min(1, split - x + 0.5));
      halves.l[o] = Math.round(halves.l[o] * k);
      halves.r[o] = Math.round(halves.r[o] * (1 - k));
    }
  }
  const meta = (side) => ({ alt: "", source: "ai-demo", note: DEMO_NOTE, from: "intro-bean.png", shows: `coffee bean, ${side} half` });
  for (const side of ["l", "r"]) {
    await emit(`bean-${side}`, fromRaw(halves[side], CW, CH), meta(side === "l" ? "left" : "right"), [240, 360, 485], { alpha: true, quality: 58 });
  }
  return { crop: BEAN_CROP, ratio: BEAN_H };
}

/* ───────────── the bean shards: one image each ───────────── */
async function shards() {
  const src = await rgba(v2("intro-bean-fragments"));
  const { data, width: W, height: H } = src;
  const S = 4;
  const gw = Math.ceil(W / S);
  const gh = Math.ceil(H / S);
  const grid = new Uint8Array(gw * gh);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 24) grid[Math.floor(y / S) * gw + Math.floor(x / S)] = 1;
  const seen = new Int32Array(gw * gh).fill(-1);
  const boxes = [];
  for (let start = 0; start < gw * gh; start++) {
    if (!grid[start] || seen[start] !== -1) continue;
    const box = { x0: gw, y0: gh, x1: 0, y1: 0, n: 0 };
    const stack = [start];
    seen[start] = boxes.length;
    while (stack.length) {
      const p = stack.pop();
      const px = p % gw;
      const py = (p - px) / gw;
      box.x0 = Math.min(box.x0, px);
      box.y0 = Math.min(box.y0, py);
      box.x1 = Math.max(box.x1, px);
      box.y1 = Math.max(box.y1, py);
      box.n++;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
      ]) {
        const nx = px + dx;
        const ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
        const q = ny * gw + nx;
        if (grid[q] && seen[q] === -1) {
          seen[q] = boxes.length;
          stack.push(q);
        }
      }
    }
    boxes.push(box);
  }
  const pieces = boxes
    .filter((b) => b.n > 30)
    .sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)
    .map((b) => {
      const pad = 6;
      const left = Math.max(0, b.x0 * S - pad);
      const top = Math.max(0, b.y0 * S - pad);
      return { left, top, width: Math.min(W, (b.x1 + 1) * S + pad) - left, height: Math.min(H, (b.y1 + 1) * S + pad) - top };
    });
  let n = 0;
  for (const box of pieces) {
    n++;
    await emit(`shard-${n}`, sharp(v2("intro-bean-fragments")).extract(box), { alt: "", source: "ai-demo", note: DEMO_NOTE, from: "intro-bean-fragments.png", shows: "coffee bean shard / husk flake" }, [64, 128, 192], {
      alpha: true,
      quality: 60,
    });
  }
  return n;
}

/* ───────────── photographs ───────────── */

/** the niche photos: the arch's LED line runs at x 118–883, top y 92, down to y≈1270 (all twelve share the framing) */
export const NICHE_CROP = { left: 100, top: 74, width: 801, height: 1216 };

const NICHES = [
  ["niche-espresso", "An espresso on a marble stand in a lit arched niche", "Espresso"],
  ["niche-cappuccino", "A cappuccino on a marble stand in a lit arched niche", "Cappuccino"],
  ["niche-iced-latte", "An iced latte on a marble stand in a lit arched niche", "Iced Latte"],
  ["niche-eggs-on-toast", "Eggs on toast on a marble stand in a lit arched niche", "Eggs on Toast"],
  ["niche-smashed-avocado", "Smashed avocado on toast on a marble stand in a lit arched niche", "Smashed Avocado"],
  ["niche-brunch-bagel", "A brunch bagel on a marble stand in a lit arched niche", "Brunch Bagel"],
  ["niche-mediterranean-omelette", "A Mediterranean omelette on a marble stand in a lit arched niche", "Mediterranean Omelette"],
  ["niche-mortadella-focaccia", "A mortadella focaccia on a marble stand in a lit arched niche", "Mortadella Focaccia"],
  ["niche-caprese-focaccia", "A caprese focaccia on a marble stand in a lit arched niche", "Caprese Focaccia"],
  ["niche-mezze-board", "A mezze board on a marble stand in a lit arched niche", "Mezze Board"],
  ["niche-aperol-spritz", "An Aperol spritz on a marble stand in a lit arched niche", "Aperol Spritz"],
  ["niche-espresso-martini", "An espresso martini on a marble stand in a lit arched niche", "Espresso Martini"],
];
const ABOUT = [
  ["about-hero-land", "The fluted counter at ŚOLE, the burgundy wall and its lit arches behind", "Venue interior", [960, 1440, 1536]],
  ["about-detail-pendant", "An amber ribbed-glass pendant glowing against the burgundy wall", "Venue fixture", [400, 640, 1024]],
  ["about-detail-cups", "A stack of patterned paper cups beside a brass tamper", "Venue equipment", [400, 640, 1024]],
  ["about-detail-hands", "Hands pouring latte art into a cappuccino", "Cappuccino", [480, 800, 1200, 1536]],
  ["about-detail-counter", "Along the white fluted counter, warm light", "Venue interior", [480, 800, 1200, 1536]],
];

async function photos() {
  const ai = (from, shows) => ({ source: "ai-demo", note: DEMO_NOTE, from: `${from}.png`, shows });
  for (const [id, alt, shows] of NICHES) {
    // the arch tile: cropped so the arch fills the frame (the LED line 18px inside the edge)
    await emit(`${id}-tile`, sharp(v2(id)).extract(NICHE_CROP), { alt, ...ai(id, `${shows} (arch crop)`) }, [220, 330, 440, 600, 801]);
    // the whole photo, for the item drawer
    await emit(id, sharp(v2(id)), { alt, ...ai(id, shows) }, [480, 720, 1024]);
  }
  for (const [id, alt, shows, widths] of ABOUT) await emit(id, sharp(v2(id)), { alt, ...ai(id, shows) }, widths);
}

/* ───────────── the clip set: product-shot cups, die-cut stickers, image pills (_reference/clip) ───────────── */
const CLIP = [
  ["cup-burgundy", "A burgundy ŚOLE takeaway cup", [240, 360, 540, 720, 960]],
  ["cup-sand", "A sand ŚOLE takeaway cup with a black lid", [320, 480, 720, 960, 1240]],
  ["cup-charcoal", "A charcoal ŚOLE takeaway cup", [280, 420, 640, 860, 1100]],
  ["cup-charcoal-front", "A charcoal ŚOLE takeaway cup, straight on", [360, 540, 760, 1000, 1200]],
  ["cup-terracotta", "A terracotta ŚOLE takeaway cup", [240, 360, 540, 720, 960]],
  ["sticker-moka", "A moka pot sticker", [120, 200, 320, 480]],
  ["sticker-croissant", "A croissant sticker", [120, 200, 320, 480]],
  ["sticker-bean", "A coffee bean sticker", [100, 160, 240, 360]],
  ["sticker-spritz", "A spritz glass sticker", [100, 160, 240, 360]],
  ["sticker-arch", "A lit arch sticker", [120, 200, 320, 480]],
  ["pill-beans", "Roasted coffee beans", [180, 300, 480, 720]],
  ["pill-latte", "Latte art", [180, 300, 480, 720]],
  ["pill-focaccia", "Focaccia", [180, 300, 480, 720]],
];
async function clip() {
  for (const [id, alt, widths] of CLIP) {
    const file = ref("clip", `${id}.png`);
    const { info } = await sharp(file).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
    const meta = await sharp(file).metadata();
    const pad = 4;
    const left = Math.max(0, -info.trimOffsetLeft - pad);
    const top = Math.max(0, -info.trimOffsetTop - pad);
    const box = { left, top, width: Math.min(meta.width - left, info.width + pad * 2), height: Math.min(meta.height - top, info.height + pad * 2) };
    await emit(id, sharp(file).extract(box), { alt, source: "ai-demo", note: DEMO_NOTE, from: `clip/${id}.png`, shows: alt }, widths, { alpha: true, quality: 60 });
  }
}

/* ───────────── the cup crew: sticker mascots for /book and the footer (_reference/cupcrew) ─────────────
   Every full figure is cut from the same box of its 1024px canvas, so all poses keep one scale and
   one baseline (the feet at the bottom edge): a pose can be swapped for another without a jump.
   The peeking heads and the sign are trimmed to themselves. */
const CREW_BOX = { left: 180, top: 0, width: 720, height: 940 };
const CREW = [
  ...["burgundy", "sand", "charcoal", "terracotta"].flatMap((c) => ["walk-a", "walk-b", "stand", "wave", "cheers", "jump", "peek"].map((p) => [c, p])),
  ...["spritz", "cake", "box"].flatMap((c) => ["walk-a", "walk-b", "stand", "cheers"].map((p) => [c, p])),
];
async function cupcrew() {
  for (const [who, pose] of CREW) {
    const file = ref("cupcrew", `${who}-${pose}.png`);
    const id = `crew-${who}-${pose}`;
    const shows = `${who} cup-crew mascot, ${pose}`;
    if (pose === "peek") await emit(id, sharp(file).extract({ left: 270, top: 530, width: 560, height: 410 }), { alt: "", source: "ai-demo", note: DEMO_NOTE, from: `cupcrew/${who}-${pose}.png`, shows }, [90, 160, 240], { alpha: true, quality: 60 });
    else await emit(id, sharp(file).extract(CREW_BOX), { alt: "", source: "ai-demo", note: DEMO_NOTE, from: `cupcrew/${who}-${pose}.png`, shows }, [90, 150, 230], { alpha: true, quality: 60 });
  }
  await emit("crew-sign-board", sharp(ref("cupcrew", "sign-board.png")).extract({ left: 323, top: 473, width: 386, height: 455 }), { alt: "", source: "ai-demo", note: DEMO_NOTE, from: "cupcrew/sign-board.png", shows: "a blank ivory sign on a stick (the name is written in code)" }, [80, 140, 210], { alpha: true, quality: 62 });
}

/* ───────────── main ───────────── */

async function main() {
  // `--only=clip`: emit just the clip set, keeping everything else as built
  // `--only=cupcrew`: emit just the cup crew, keeping everything else as built
  if (process.argv.includes("--only=cupcrew")) {
    Object.assign(manifest, JSON.parse(await readFile(path.join(root, "src", "data", "images.json"), "utf8")));
    await cupcrew();
    await writeFile(path.join(root, "src", "data", "images.json"), JSON.stringify(manifest, null, 2) + "\n");
    return;
  }
  if (process.argv.includes("--only=clip")) {
    Object.assign(manifest, JSON.parse(await readFile(path.join(root, "src", "data", "images.json"), "utf8")));
    for (const id of Object.keys(manifest)) if (id.startsWith("hero-cluster")) delete manifest[id];
    await clip();
    await writeFile(path.join(root, "src", "data", "images.json"), JSON.stringify(manifest, null, 2) + "\n");
    return;
  }
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });

  console.log("tear + bean");
  const { contour } = await tear();
  await bean(contour);
  console.log("shards");
  const count = await shards();
  console.log(`  ${count} shards`);

  console.log("photographs");
  await photos();

  console.log("clip set");
  await clip();
  console.log("cup crew");
  await cupcrew();

  // the wax seal: blank burgundy wax, the Ś is embossed on it in code
  {
    const { info } = await sharp(ref("gpt-images", "wax-seal-blank.png")).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
    const meta = await sharp(ref("gpt-images", "wax-seal-blank.png")).metadata();
    const pad = 2;
    const left = Math.max(0, -info.trimOffsetLeft - pad);
    const top = Math.max(0, -info.trimOffsetTop - pad);
    const box = { left, top, width: Math.min(meta.width - left, info.width + pad * 2), height: Math.min(meta.height - top, info.height + pad * 2) };
    await emit("wax-seal", sharp(ref("gpt-images", "wax-seal-blank.png")).extract(box), { alt: "", source: "ai-demo", note: DEMO_NOTE, from: "gpt-images/wax-seal-blank.png", shows: "blank wax seal (the Ś is SVG)" }, [72, 144, 216, 320], { alpha: true });
  }

  // client photos, when there are any: src/data/photos/<id>.(jpg|png)
  const clientDir = path.join(root, "src", "data", "photos");
  const clientFiles = await readdir(clientDir).catch(() => []);
  for (const file of clientFiles.filter((name) => /\.(jpe?g|png|webp)$/i.test(name))) {
    const id = file.replace(/\.[^.]+$/, "");
    const input = path.join(clientDir, file);
    await emit(id, sharp(input).rotate(), { alt: "", source: "client", from: `src/data/photos/${file}` }, [480, 720, 1024]);
    await emit(`${id}-tile`, sharp(input).rotate().resize({ width: 801, height: 1216, fit: "cover" }), { alt: "", source: "client", from: `src/data/photos/${file}` }, [220, 330, 440, 600, 801]);
  }

  /* brand: icon and social image (burgundy, gold lockup) */
  console.log("brand");
  const gold = "#B08D57";
  const burgundy = "#5B1220";
  const tint = async (file, height, colour) => {
    const shape = await sharp(file, { density: 600 }).resize({ height }).png().toBuffer();
    const { width } = await sharp(shape).metadata();
    return sharp({ create: { width, height, channels: 4, background: colour } }).composite([{ input: shape, blend: "dest-in" }]).png().toBuffer();
  };
  const lockup = await tint(ref("brand", "logo-sole-lockup.svg"), 300, gold);
  const frame = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect x="28" y="28" width="1144" height="574" fill="none" stroke="${gold}" stroke-width="2"/><rect x="38" y="38" width="1124" height="554" fill="none" stroke="${gold}" stroke-width="1"/></svg>`,
  );
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: burgundy } })
    .composite([{ input: frame }, { input: lockup, gravity: "centre" }])
    .jpeg({ quality: 88 })
    .toFile(path.join(root, "public", "og.jpg"));
  const word = await tint(ref("brand", "wordmark-sole.svg"), 250, gold);
  const sWidth = Math.round((await sharp(word).metadata()).width * 0.262);
  const sGlyph = await sharp(word).extract({ left: 0, top: 0, width: sWidth, height: 250 }).png().toBuffer();
  await sharp({ create: { width: 512, height: 512, channels: 4, background: burgundy } })
    .composite([
      { input: Buffer.from('<svg width="512" height="512"><rect width="512" height="512" rx="96" fill="#fff"/></svg>'), blend: "dest-in" },
      { input: await sharp(sGlyph).resize({ height: 330 }).png().toBuffer(), gravity: "centre" },
    ])
    .png()
    .toFile(path.join(root, "src", "app", "icon.png"));

  await writeFile(path.join(root, "src", "data", "images.json"), JSON.stringify(manifest, null, 2) + "\n");
  const rows = log.map((entry) => `| \`${entry.id}\` | ${entry.source} | ${entry.from} | ${entry.shows} |`);
  await writeFile(
    path.join(root, "src", "data", "ai-manifest.md"),
    `# Image manifest\n\nGenerated by \`npm run images\`. Every image on the site, where it came from and what it shows.\n"ai-demo" images are AI-generated (the approved Codex v2 set in \`_reference/v2-images\`, see its MANIFEST.md): replace them with real photos before launch. "rendered" images are drawn in code.\n\n| id | source | from | shows |\n|---|---|---|---|\n${rows.join("\n")}\n`,
  );
  console.log(`\n${Object.keys(manifest).length} images → src/data/images.json, src/data/ai-manifest.md`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
