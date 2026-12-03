/**
 * The homepage (Tòpas-led landing): its images, copy and the facts it shows.
 * Copy comes from LANDING-TOPAS-BUILD.md; facts (hours, address, prices) are read
 * from the business and menu content, never typed here.
 * Images are built by `node scripts/build-home-landing.mjs` (content/home-landing-images.json).
 */
import landingImages from "@/data/home-landing-images.json";
import stClair from "@/data/map-stclair.json";
import { business, formatPrice, menuItems, site, type ImageAsset } from "@/lib/content";
import { daysOf } from "@/lib/hours";

type LandingImageId = keyof typeof landingImages;

function landingImage(id: LandingImageId, alt: string): ImageAsset {
  const entry = landingImages[id];
  return { id, ...entry, alt, source: "ai-demo", demo: true };
}

/** The hero centrepiece: swap to "hero-croissant" here to change the dish. */
export const HERO_CENTREPIECE: "hero-cappuccino" | "hero-croissant" = "hero-cappuccino";

export const heroDish =
  HERO_CENTREPIECE === "hero-cappuccino"
    ? { image: landingImage("hero-cappuccino", "A cappuccino with a latte-art rosetta in a cream cup and saucer"), shadow: landingImage("hero-cappuccino-shadow", "") }
    : { image: landingImage("hero-croissant", "A golden butter croissant"), shadow: null };

/**
 * The floating ingredients round the hero dish, split across three depths (Tòpas-style layering):
 *  - back: behind the wordmark, smaller, softly out of focus, slower in the parallax;
 *  - mid: between the wordmark and the cup, sharp;
 *  - front: in front of everything, larger, faster in the parallax.
 * x/y place the centre (% of the stage), w is the width (% of the stage), d the depth (pointer
 * parallax and scroll drift), r the resting turn, bob the idle float (px) and t its loop (s).
 * `phone: false` hides it on phones. Only the sharp ones (mid, front) can be thrown.
 */
export type FloatLayer = "back" | "mid" | "front";
export type Float = { image: ImageAsset; layer: FloatLayer; x: number; y: number; w: number; d: number; r: number; bob: number; t: number; phone: boolean };

const float = (id: LandingImageId, layer: FloatLayer, rest: Omit<Float, "image" | "layer">): Float => ({ image: landingImage(id, ""), layer, ...rest });

export const heroFloats: Float[] = [
  float("float-rosemary", "back", { x: 31, y: 8, w: 7.2, d: 0.45, r: -14, bob: 6, t: 10.4, phone: false }),
  float("float-bean-3", "back", { x: 71, y: 5, w: 3.8, d: 0.4, r: -26, bob: 6, t: 9.2, phone: false }),
  float("float-bean-1", "mid", { x: 15, y: 18, w: 6.2, d: 1.2, r: -18, bob: 12, t: 7.2, phone: true }),
  float("float-orange", "mid", { x: 85, y: 16, w: 9.5, d: 1.1, r: 14, bob: 10, t: 8.4, phone: true }),
  float("float-bean-2", "mid", { x: 69, y: 88, w: 5.4, d: 1.3, r: 24, bob: 14, t: 6.9, phone: true }),
  float("float-mini-croissant", "front", { x: 10, y: 70, w: 13, d: 2.3, r: -8, bob: 9, t: 9.1, phone: true }),
  float("float-cannoli", "front", { x: 84, y: 70, w: 13.5, d: 2.5, r: 10, bob: 11, t: 7.8, phone: true }),
];

/**
 * Depth of field: big, out-of-focus pieces right at the hero's edges, partly cropped by it,
 * with the strongest parallax. side: which edge; y: the centre (% of the stage); w: the width
 * (% of the stage); d: the parallax. Never over the wordmark, the lines, the buttons or the status.
 */
export type Bokeh = { image: ImageAsset; side: "l" | "r"; y: number; w: number; r: number; d: number };
export const heroBokeh: Bokeh[] = [
  { image: landingImage("float-bean-1", ""), side: "l", y: 76, w: 13.6, r: 24, d: 3.4 },
  { image: landingImage("float-bean-2", ""), side: "r", y: 2, w: 7.5, r: -32, d: 2.8 },
];

/** small photo stickers that drift with the scroll (cut-outs on cream) */
export const stickers = {
  intro: { image: landingImage("menu-aperol-spritz", ""), r: 7, f: 0.05 },
  findTop: { image: landingImage("menu-eggs-on-toast", ""), r: -8, f: 0.15 },
  findBottom: { image: landingImage("menu-focaccia", ""), r: 6, f: 0.17 },
};

export const aboutStamps = [
  { image: landingImage("about-counter", "The cream fluted counter in the afternoon light"), fallback: "Coffee house & bar" },
  { image: landingImage("about-table", "Bentwood chairs and café tables in the afternoon light"), fallback: "St Clair Village" },
];

/** The four menu tickets: the names, descriptions and prices come from the menu. */
/** [the item, its image, what it goes well with]: both names must be on the menu */
const ticketItems: Array<[string, LandingImageId, string]> = [
  ["Espresso Martini", "menu-espresso-martini", "Cannoli"],
  ["Aperol Spritz", "menu-aperol-spritz", "Mortadella Focaccia"],
  ["Eggs on Toast", "menu-eggs-on-toast", "Flat White"],
  ["Mortadella Focaccia", "menu-focaccia", "Aperol Spritz"],
];

const onMenu = (name: string) => {
  const item = menuItems.find((entry) => entry.name === name);
  if (!item) throw new Error(`home: "${name}" is not on the menu`);
  return item;
};

export type MenuTicket = { id: string; name: string; description: string; price: string; amount: number; image: ImageAsset; pairing: { name: string; description: string } };

export const menuTickets: MenuTicket[] = ticketItems.map(([name, imageId, pairsWith]) => {
  const item = onMenu(name);
  const pairing = onMenu(pairsWith);
  return { id: item.id, name: item.name, description: item.description, price: formatPrice(item.price), amount: item.price, image: landingImage(imageId, item.name), pairing: { name: pairing.name, description: pairing.description } };
});

/* ── the Find us map: the Visit page's St Clair drawing (OpenStreetMap), cropped round the café ── */
function project(lat: number, lng: number) {
  const { bbox, width, height } = stClair;
  const kx = width / (bbox.e - bbox.w);
  const ky = kx / Math.cos((((bbox.s + bbox.n) / 2) * Math.PI) / 180);
  return { x: (lng - bbox.w) * kx, y: height / 2 - (lat - (bbox.s + bbox.n) / 2) * ky };
}
const pin = business.location ? project(business.location.lat, business.location.lng) : stClair.area;
/** a 4:3 window on the drawing with the café a little left of centre */
const VIEW = { w: 680, h: 510 };
const vx = Math.max(0, Math.min(stClair.width - VIEW.w, pin.x - VIEW.w * 0.42));
const vy = Math.max(0, Math.min(stClair.height - VIEW.h, pin.y - VIEW.h * 0.42));
export const findMap = {
  viewBox: `${vx.toFixed(1)} ${vy.toFixed(1)} ${VIEW.w} ${VIEW.h}`,
  minor: stClair.minor,
  major: stClair.major,
  rail: stClair.rail,
  pin,
  exact: Boolean(business.location),
  // the road names and the station that fall inside the window (not the shop labels round the pin)
  labels: stClair.labels.filter((l) => {
    // roughly how wide the label runs (15px caps, tracked): it must fit inside the window whole
    const half = (l.text.length * 11) / 2 + 12;
    return !/coles/i.test(l.text) && l.x - half > vx && l.x + half < vx + VIEW.w && l.y - half > vy && l.y + half < vy + VIEW.h;
  }),
};

/* ── facts, from the business content ── */

const row = business.hours.value[0];
/** "7:00am" → "7AM", "5:30pm" → "5:30PM" */
export const shortTime = (time: string) => time.replace(":00", "").toUpperCase();
const everyDay = business.hours.value.length === 1 && daysOf(row.days).length === 7;
const village = business.address.value.split(",")[0];
const parking = site.visit.findUs.value.find((line) => /parking/i.test(line));

export const infoFacts = [
  everyDay ? "Open 7 days" : row.days,
  `${shortTime(row.open)}–${shortTime(row.close)}`,
  village,
  // stated on the site (Visit, from the client): parking in the village car park
  ...(parking ? ["Parking right outside"] : []),
];

/** "Monday – Sunday" → "Mon–Sun" */
const shortDays = (days: string) => days.split(/\s*[–-]\s*/).map((day) => day.slice(0, 3)).join("–");
export const hoursLine = business.hours.value.map((r) => `${shortDays(r.days)} ${r.open}–${r.close}`).join(", ");

export const landingCopy = {
  heroLines: ["A little European charm,", "a lot of soul.", "Coffee & brunch in St Clair."],
  /** the word in the lines that gets the yellow and the hand-drawn underline */
  heroAccent: "soul",
  /** the oversized script lettering on the hero's wall */
  heroWall: ["coffee", "brunch", "spritz", "st clair"],
  badge: ["Coffee House & Bar", "St Clair"],
  /** the cream ribbon across the hero (LANDING-HERO-LUXE.md); the marquee under the hero uses the badge and the facts instead */
  ribbon: ["Coffee", "Brunch", "Spritz", "St Clair"],
  /** the small labels on the hero's gold frame, one per corner (LANDING-HERO-LUXE.md) */
  frameLabels: { tl: "Est. 2026", tr: "Nº 408 · Cheltenham Pde", bl: "Coffee House & Bar", br: "St Clair · SA" },
  introStatement: "ŚOLE is a coffee house & bar in St Clair Village. Inspired by European cafés and Mediterranean hospitality. Come hungry, pull up a seat and stay a while.",
  /** the handwritten labels over the big titles */
  labels: { menu: "Fresh from the counter", find: "Come by", booking: "See you soon!" },
  /** the doodled note pointing at the first ticket */
  tryThis: "try this!",
  quickBook: "Quick book",
  menuTitle: ["Made to order", "The menu"],
  bookingTitle: ["Your table’s", "waiting"],
};

/* ── the ending: a real reserved table, framed by a pinboard of tiles ── */

export const endingTable = {
  image: landingImage("table-reserved", "A marble café table set with an espresso martini, a cappuccino, a pistachio cannoli and a Reserved card"),
  /** phones: a tighter crop of the same photo */
  phone: landingImage("table-reserved-mobile", "A marble café table set with an espresso martini, a cappuccino, a pistachio cannoli and a Reserved card"),
  shadow: landingImage("table-reserved-shadow", ""),
};

/**
 * The pinboard round the table. side: which gutter; x: from that outer edge (vw, negative
 * runs off the edge); y: top (% of the section); w: width (vw, 140–240px on a 1440 screen);
 * r: the tilt; f: the scroll drift. `phone` keeps a tile on phones, above the title or below the CTAs.
 */
export type CollageTile = {
  kind: "card" | "polaroid" | "stub";
  image?: ImageAsset;
  lines?: [string, string];
  side: "l" | "r";
  x: number;
  y: number;
  w: number;
  r: number;
  f: number;
  phone?: "top" | "bottom";
};

const tile = (kind: CollageTile["kind"], id: LandingImageId | null, rest: Omit<CollageTile, "kind" | "image">): CollageTile => ({ kind, image: id ? landingImage(id, "") : undefined, ...rest });

export const endingCollage: CollageTile[] = [
  // left gutter
  tile("polaroid", "about-counter", { side: "l", x: -2.2, y: 3, w: 15, r: -7, f: 0.18, phone: "top" }),
  tile("card", "menu-espresso-martini", { side: "l", x: 14.2, y: 15, w: 10, r: 6, f: 0.3 }),
  tile("stub", null, { side: "l", x: 3, y: 41, w: 12, r: -4, f: 0.12, lines: ["Table 08", village] }),
  tile("card", "menu-eggs-on-toast", { side: "l", x: 11.5, y: 54, w: 12.5, r: -8, f: 0.24, phone: "bottom" }),
  tile("card", "float-orange", { side: "l", x: -2.5, y: 74, w: 11, r: 8, f: 0.34 }),
  // right gutter
  tile("card", "menu-aperol-spritz", { side: "r", x: 13.5, y: 5, w: 10.5, r: -6, f: 0.26, phone: "top" }),
  tile("card", "hero-croissant", { side: "r", x: -2, y: 12, w: 12.5, r: 9, f: 0.14 }),
  tile("polaroid", "about-table", { side: "r", x: 9.5, y: 38, w: 14, r: 5, f: 0.2, phone: "bottom" }),
  tile("stub", null, { side: "r", x: -1.5, y: 63, w: 11, r: 5, f: 0.1, lines: ["Brunch", `${shortTime(row.open)}–${shortTime(row.close)}`] }),
  tile("card", "menu-focaccia", { side: "r", x: 10.5, y: 76, w: 13, r: -5, f: 0.3 }),
];
