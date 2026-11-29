/**
 * The Visit map: St Clair from OpenStreetMap, drawn once into src/data/map-stclair.json.
 *   node scripts/build-map.mjs            fetch from the Overpass API and build
 *   node scripts/build-map.mjs --offline  rebuild from the saved raw data (scripts/data/osm-stclair.json)
 *
 * Streets (minor / major), the rail line, parks, and the named places the map labels, projected
 * to a 1000 × 1250 drawing (an arch-shaped window, taller than wide). Data © OpenStreetMap
 * contributors, ODbL: the credit is shown on the map.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const rawFile = path.join(root, "scripts", "data", "osm-stclair.json");
const outFile = path.join(root, "src", "data", "map-stclair.json");

// St Clair, SA 5011, and a little around it
const BBOX = { s: -34.8935, w: 138.5205, n: -34.8655, e: 138.5525 };
const W = 1000;
const H = 1250;

const query = `[out:json][timeout:60];
(
  way["highway"~"^(primary|secondary|tertiary|residential|unclassified|living_street|primary_link|secondary_link|trunk)$"](${BBOX.s},${BBOX.w},${BBOX.n},${BBOX.e});
  way["railway"="rail"](${BBOX.s},${BBOX.w},${BBOX.n},${BBOX.e});
  way["leisure"~"^(park|recreation_ground|pitch|playground)$"](${BBOX.s},${BBOX.w},${BBOX.n},${BBOX.e});
  way["landuse"~"^(recreation_ground|grass|village_green)$"](${BBOX.s},${BBOX.w},${BBOX.n},${BBOX.e});
  node["railway"="station"](${BBOX.s},${BBOX.w},${BBOX.n},${BBOX.e});
  nwr["name"~"Coles|St Clair Recreation"](${BBOX.s},${BBOX.w},${BBOX.n},${BBOX.e});
);
out geom;`;

async function load() {
  if (process.argv.includes("--offline")) return JSON.parse(await readFile(rawFile, "utf8"));
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "sole-site-map-build/1.0" },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!res.ok) throw new Error(`Overpass: ${res.status}`);
  const data = await res.json();
  await mkdir(path.dirname(rawFile), { recursive: true });
  await writeFile(rawFile, JSON.stringify(data) + "\n");
  return data;
}

// the frame is taller than the area is wide: fit the width, centre vertically
const midLat = ((BBOX.s + BBOX.n) / 2) * (Math.PI / 180);
const kx = W / (BBOX.e - BBOX.w);
const ky = kx / Math.cos(midLat);
const cy = (BBOX.s + BBOX.n) / 2;
const project = (lat, lon) => [(lon - BBOX.w) * kx, H / 2 - (lat - cy) * ky];
const r1 = (n) => Math.round(n * 10) / 10;
const pathOf = (geom, close = false) => geom.map((p, i) => `${i ? "L" : "M"}${r1(project(p.lat, p.lon)[0])} ${r1(project(p.lat, p.lon)[1])}`).join("") + (close ? "Z" : "");

const MAJOR = /^(Woodville Road|Torrens Road|Port Road)$/;

const data = await load();
const minor = [];
const major = [];
const rail = [];
const parks = [];
const labels = [];
const seen = new Set();
const centre = (geom) => {
  const pts = geom.map((p) => project(p.lat, p.lon));
  return [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
};

for (const el of data.elements) {
  const t = el.tags ?? {};
  if (el.type === "way" && el.geometry) {
    if (t.railway === "rail") rail.push(pathOf(el.geometry));
    else if (t.highway) (MAJOR.test(t.name ?? "") ? major : minor).push(pathOf(el.geometry));
    else if (t.leisure || t.landuse) parks.push(pathOf(el.geometry, true));
  }
  // the named places to label (the first of each)
  const name = t.name ?? "";
  const want = [
    [/^St Clair Railway Station|^St Clair Station|^St Clair$/i, "St Clair Station", t.railway === "station"],
    [/^Coles/i, "Coles St Clair", true],
    [/St Clair Recreation/i, "St Clair Recreation Centre", true],
  ];
  for (const [re, label, ok] of want) {
    if (!ok || !re.test(name) || seen.has(label)) continue;
    const at = el.type === "node" ? project(el.lat, el.lon) : el.geometry ? centre(el.geometry) : el.center ? project(el.center.lat, el.center.lon) : null;
    if (!at) continue;
    seen.add(label);
    labels.push({ text: label, x: r1(at[0]), y: r1(at[1]) });
  }
}

// the road names, along a long piece of each major road
for (const road of ["Woodville Road", "Torrens Road", "Port Road"]) {
  const ways = data.elements.filter((el) => el.type === "way" && el.tags?.name === road && el.geometry);
  const longest = ways.sort((a, b) => b.geometry.length - a.geometry.length)[0];
  if (!longest) continue;
  const pts = longest.geometry.map((p) => project(p.lat, p.lon)).filter(([x, y]) => x > 60 && x < W - 60 && y > 120 && y < H - 120);
  if (pts.length < 2) continue;
  const a = pts[Math.floor(pts.length * 0.3)];
  const b = pts[Math.min(pts.length - 1, Math.floor(pts.length * 0.3) + 3)];
  let angle = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  if (angle > 90) angle -= 180;
  if (angle < -90) angle += 180;
  labels.push({ text: road.replace("Road", "Rd"), x: r1(a[0]), y: r1(a[1]), angle: Math.round(angle), road: true });
}

// St Clair itself (the suburb's middle), for the "somewhere around here" circle
const area = project(-34.8795, 138.5372);

const out = {
  _note: "Generated by scripts/build-map.mjs from OpenStreetMap (© OpenStreetMap contributors, ODbL). Do not edit by hand.",
  bbox: BBOX,
  width: W,
  height: H,
  area: { x: r1(area[0]), y: r1(area[1]) },
  minor: minor.join(""),
  // the major roads one way each, so each can draw in along its own length
  major,
  rail: rail.join(""),
  parks: parks.join(""),
  labels,
};
await writeFile(outFile, JSON.stringify(out) + "\n");
console.log(`map: ${minor.length} streets, ${major.length} major, ${rail.length} rail, ${parks.length} parks, labels: ${labels.map((l) => l.text).join(", ")}`);
