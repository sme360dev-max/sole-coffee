// npm run book-frames: the Book scenes, pre-rendered (round 14). Every guest count is one finished picture,
// composited exactly as Codex's proofs (_reference/book-sole/check-*.png): the slot maps' positions, the
// pose from the chair's orientation, the slot's scale, the legs of a seated guest mapped down to its floor
// line (seatFootY), and every occluder polygon (tabletop, chair backs, tablecloth, cake) cut from the room
// and laid in z order. Nothing is tinted.
//   table 0–8 · function 0–18 · catering 10–40 (a 12-person queue, and a box on the counter every 5 people)
// Writes public/book/frames/<kind>-<n>-<w>.{avif,webp}, src/data/book-frames.json and contact sheets in
// qa/r14/contact-<kind>.png.
import sharp from "sharp";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const REF = path.join(root, "_reference", "book-sole");
const OUT = path.join(root, "public", "book", "frames");
const W = 1600;
const H = 1066;
const WIDTHS = [800, 1600];
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await mkdir(path.join(root, "qa", "r14"), { recursive: true });

const load = async (k) => JSON.parse(await readFile(path.join(REF, `slots-${k}.json`), "utf8"));
const SLOTS = { table: await load("table"), function: await load("function"), catering: await load("catering") };
const anchors = Object.assign({}, ...Object.values(SLOTS).map((s) => s.spriteAnchors));

/* ── the places, in fill order (seats, then standing), each with its guest ── */
const fn = SLOTS.function;
// two more standing guests so a function shows 18: behind the table's left end, and by the pastry case
fn.standing.push({ id: "S7", x: 335, feetY: 790, scale: 335, z: 18, proofGuest: "G10" }, { id: "S8", x: 1530, feetY: 820, scale: 360, z: 22, proofGuest: "G19" });
// catering: twelve in a line that runs along the counter toward the window, then curves back into the room
// two staggered files, the second half a step behind and a little smaller, extending toward the window
const QUEUE = Array.from({ length: 12 }, (_, i) => {
  const col = Math.floor(i / 2);
  const back = i % 2;
  return [665 + col * 150 + back * 75, 1033 - col * 9 - back * 38, Math.round(516 * 0.968 ** col * (back ? 0.9 : 1))];
});
const QUEUE_CAST = ["G08", "G05", "G20", "G16", "G02", "G22", "G01", "G06", "G07", "G10", "G13", "G14"];
const places = {
  table: SLOTS.table.chairs.map((c) => ({ ...c, pose: `seat-${c.orientation}`, y: c.seatY, guest: c.proofGuest })),
  function: [
    ...fn.chairs.map((c) => ({ ...c, pose: `seat-${c.orientation}`, y: c.seatY, guest: c.proofGuest })),
    ...fn.standing.map((s) => ({ ...s, pose: "stand", y: s.feetY, guest: s.proofGuest })),
  ],
  catering: QUEUE.map(([x, y, scale], i) => ({ id: `Q${i + 1}`, x, y, scale, z: (i % 2 ? 40 : 60) - Math.floor(i / 2), pose: "queue", guest: QUEUE_CAST[i], stagger: 0 })),
};
for (const p of places.catering) p.y += p.stagger;

/* ── the pieces ── */
const sprite = (id) => path.join(REF, "guests", `${id}.png`);
const cache = new Map();
async function person(p) {
  const id = `${p.guest}-${p.pose}`;
  const key = `${id}|${p.scale}|${p.seatFootY ?? ""}|${p.y}|${p.flip ? 1 : 0}`;
  if (cache.has(key)) return cache.get(key);
  const a = anchors[id];
  const k = p.scale / 900;
  const w = Math.max(1, Math.round(a.width * k));
  let img = sharp(sprite(id)).ensureAlpha();
  if (p.flip) img = img.flop();
  const ax = p.flip ? a.width - a.x : a.x;
  const upperH = Math.max(1, Math.round(a.y * k));
  const upper = await img.clone().extract({ left: 0, top: 0, width: a.width, height: Math.min(900, a.y) }).resize({ width: w, height: upperH, fit: "fill" }).png().toBuffer();
  const parts = [{ input: upper, left: 0, top: 0 }];
  let h = upperH;
  if (a.y < 900) {
    const lowerH = Math.max(1, Math.round(p.seatFootY ? p.seatFootY - p.y : (900 - a.y) * k));
    const lower = await img.clone().extract({ left: 0, top: a.y, width: a.width, height: 900 - a.y }).resize({ width: w, height: lowerH, fit: "fill" }).png().toBuffer();
    parts.push({ input: lower, left: 0, top: upperH });
    h += lowerH;
  }
  const buf = await sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(parts).png().toBuffer();
  const out = { buf, left: Math.round(p.x - ax * k), top: Math.round(p.y - a.y * k), z: p.z };
  cache.set(key, out);
  return out;
}
async function occluders(kind) {
  const base = sharp(path.join(REF, `sole-${kind}-base.png`)).removeAlpha();
  const out = [];
  for (const o of SLOTS[kind].occluders ?? []) {
    const { x, y, width, height } = o.rect;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${o.paths.map((pp) => `<path d="M${pp.map(([a, b]) => `${a - x} ${b - y}`).join("L")}Z" fill="#fff"/>`).join("")}</svg>`;
    const mask = await sharp(Buffer.from(svg)).resize({ width, height, fit: "fill" }).ensureAlpha().extractChannel(3).raw().toBuffer();
    const rgb = await base.clone().extract({ left: x, top: y, width, height }).raw().toBuffer();
    const rgba = Buffer.alloc(width * height * 4);
    for (let i = 0; i < width * height; i++) {
      rgba[i * 4] = rgb[i * 3];
      rgba[i * 4 + 1] = rgb[i * 3 + 1];
      rgba[i * 4 + 2] = rgb[i * 3 + 2];
      rgba[i * 4 + 3] = mask[i];
    }
    const buf = await sharp(rgba, { raw: { width, height, channels: 4 } }).png().toBuffer();
    out.push({ buf, left: x, top: y, z: o.z + 0.5 });
  }
  return out;
}
/* a kraft catering box, drawn in the painting's flat style, lit from the upper left */
const boxSvg = (w, h, tone) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w + 8}" height="${h + 10}">
  <ellipse cx="${w / 2 + 4}" cy="${h + 5}" rx="${w / 2 + 2}" ry="4" fill="rgba(60,35,15,.28)"/>
  <rect x="4" y="${h * 0.18}" width="${w}" height="${h * 0.82}" rx="2" fill="${tone[0]}"/>
  <rect x="4" y="${h * 0.18}" width="${w * 0.16}" height="${h * 0.82}" fill="rgba(255,240,215,.18)"/>
  <rect x="${w * 0.84 + 4}" y="${h * 0.18}" width="${w * 0.16}" height="${h * 0.82}" fill="rgba(70,40,15,.18)"/>
  <rect x="2" y="0" width="${w + 4}" height="${h * 0.22}" rx="2" fill="${tone[1]}"/>
  <rect x="${w * 0.46 + 4}" y="${h * 0.18}" width="${w * 0.08}" height="${h * 0.82}" fill="rgba(91,18,32,.55)"/>
</svg>`;
const TONES = [["#c79a62", "#d9b07a"], ["#bf9058", "#d2a66e"], ["#c99e66", "#dcb37c"]];
async function props(n) {
  // one box every 5 people, 8 at most: four along the counter's right, then a second row stacked on top
  const count = Math.min(8, Math.floor(n / 5));
  const out = [];
  for (let i = 0; i < count; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const w = 64 + ((i * 7) % 3) * 3;
    const h = 50;
    const buf = await sharp(Buffer.from(boxSvg(w, h, TONES[i % 3]))).png().toBuffer();
    out.push({ buf, left: 10 + col * 74 + (row ? 6 : 0), top: 742 - h - 10 - row * (h - 2), z: 1 + row * 0.1 });
  }
  return out;
}

/* ── the frames ── */
const RANGE = { table: [0, 8], function: [0, 18], catering: [10, 40] };
const data = { canvas: { width: W, height: H }, widths: WIDTHS, frames: {}, caps: { table: 8, function: 18, catering: 12 } };
for (const kind of ["table", "function", "catering"]) {
  const occ = await occluders(kind);
  const [lo, hi] = RANGE[kind];
  const thumbs = [];
  for (let n = lo; n <= hi; n++) {
    const people = kind === "catering" ? places.catering.slice(0, Math.min(n, 12)) : places[kind].slice(0, n);
    const layers = [...(await Promise.all(people.map(person))), ...occ, ...(kind === "catering" ? await props(n) : [])].sort((a, b) => a.z - b.z);
    const comp = layers.map((l) => ({ input: l.buf, left: Math.max(0, l.left), top: Math.max(0, l.top) }));
    const full = await sharp(path.join(REF, `sole-${kind}-base.png`)).removeAlpha().composite(comp).png().toBuffer();
    for (const w of WIDTHS) {
      const r = sharp(full).resize({ width: w });
      await r.clone().avif({ quality: 55, effort: 5 }).toFile(path.join(OUT, `${kind}-${n}-${w}.avif`));
      await r.clone().webp({ quality: 80, effort: 5 }).toFile(path.join(OUT, `${kind}-${n}-${w}.webp`));
    }
    thumbs.push({ n, buf: await sharp(full).resize({ width: 400 }).png().toBuffer() });
  }
  data.frames[kind] = { file: `/book/frames/${kind}`, min: lo, max: hi };
  // the contact sheet: every frame, numbered
  const cols = 5;
  const rows = Math.ceil(thumbs.length / cols);
  const sheet = sharp({ create: { width: cols * 410, height: rows * 300, channels: 3, background: "#f3ede2" } });
  const comps = [];
  thumbs.forEach((t, i) => {
    comps.push({ input: t.buf, left: (i % cols) * 410 + 5, top: Math.floor(i / cols) * 300 + 25 });
    comps.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="22"><text x="2" y="17" font-family="Arial" font-size="16" fill="#5b1220">${kind} ${t.n}</text></svg>`), left: (i % cols) * 410 + 5, top: Math.floor(i / cols) * 300 + 2 });
  });
  await sheet.composite(comps).png().toFile(path.join(root, "qa", "r14", `contact-${kind}.png`));
  console.log(kind, thumbs.length, "frames");
}
await writeFile(path.join(root, "src", "data", "book-frames.json"), JSON.stringify(data, null, 1) + "\n");
