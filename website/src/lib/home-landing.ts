/**
 * The homepage: its images, copy and the facts it shows.
 * Copy comes from src/data/home.json; facts (hours, address, prices) are read
 * from the business and menu content, never typed here.
 * Images are built by `node scripts/build-home-landing.mjs` (content/home-landing-images.json).
 */
import { z } from "zod";
import homeJson from "@/data/home.json";
import landingImages from "@/data/home-landing-images.json";
import stClair from "@/data/map-stclair.json";
import { business, formatPrice, image, menuItems, site, type ImageAsset } from "@/lib/content";
import { cmsImage, withCms } from "@/lib/cms";
import { daysOf } from "@/lib/hours";

type LandingImageId = keyof typeof landingImages;

function landingImage(id: LandingImageId, alt: string): ImageAsset {
  // the café's own photo, if one was uploaded in the admin (a decorative use stays decorative)
  const own = cmsImage(id);
  if (own) return { ...own, alt: alt && (own.alt || alt) };
  const entry = landingImages[id];
  return { id, ...entry, alt, source: "ai-demo", demo: true };
}

/**
 * The few ingredients drifting round the wordmark. x/y place the centre (% of the stage), w is
 * the width (% of the stage), r the resting turn, bob the drift (px) and t its loop (s).
 */
export type Float = { image: ImageAsset; x: number; y: number; w: number; r: number; bob: number; t: number };

export const heroFloats: Float[] = [
  { image: landingImage("float-bean-1", ""), x: 73, y: 7, w: 4.4, r: -18, bob: 6, t: 13 },
  { image: landingImage("float-mini-croissant", ""), x: 6, y: 92, w: 7.5, r: -8, bob: 5, t: 16 },
  { image: landingImage("float-cannoli", ""), x: 94, y: 92, w: 7.5, r: 10, bob: 6, t: 14.5 },
];

/** the two café photos beside the introduction */
export const introPhotos = [
  landingImage("about-counter", "A cappuccino and a croissant on the fluted counter"),
  landingImage("about-table", "An Aperol spritz and mortadella focaccia by the window"),
];

/** The four dishes of the menu preview (the item, its image): names, descriptions and prices come from the menu. */
const ticketItems: Array<[string, LandingImageId]> = [
  ["Espresso Martini", "menu-espresso-martini"],
  ["Aperol Spritz", "menu-aperol-spritz"],
  ["Eggs on Toast", "menu-eggs-on-toast"],
  ["Mortadella Focaccia", "menu-focaccia"],
];
/** the dish with the "House favourite" label */
const FAVOURITE = "Espresso Martini";

const onMenu = (name: string) => {
  const item = menuItems.find((entry) => entry.key === name);
  if (!item) throw new Error(`home: "${name}" is not on the menu`);
  return item;
};

export type MenuTicket = { id: string; name: string; description: string; price: string; amount: number; image: ImageAsset; favourite: boolean };

export const menuTickets: MenuTicket[] = ticketItems.map(([name, imageId]) => {
  const item = onMenu(name);
  return { id: item.id, name: item.name, description: item.description, price: formatPrice(item.price), amount: item.price, image: landingImage(imageId, item.name), favourite: name === FAVOURITE };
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
/** "7:00am" → "7am" */
const shortTime = (time: string) => time.replace(":00", "");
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

const pair = z.tuple([z.string(), z.string()]);
const homeSchema = z.object({
  heroLines: z.array(z.string().min(1)).length(3),
  heroAccent: z.string().min(1),
  badge: pair,
  /** the small labels on the hero's gold frame, one per corner (LANDING-HERO-LUXE.md) */
  frameLabels: z.object({ tl: z.string(), tr: z.string(), bl: z.string(), br: z.string() }),
  introStatement: z.string().min(1),
  /** the small italic lines above the headlines */
  labels: z.object({ menu: z.string(), find: z.string(), booking: z.string() }),
  quickBook: z.string(),
  menuTitle: pair,
  bookingTitle: pair,
});
export const landingCopy = homeSchema.parse(withCms("home", homeJson));

/** the introduction in two short paragraphs: everything up to its last sentence, then that sentence */
const sentences = landingCopy.introStatement.split(/(?<=[.!?])\s+/);
export const introLines = [sentences.slice(0, -1).join(" "), sentences.at(-1) ?? ""].filter(Boolean);

/* ── the ending: a real reserved table, a café photo each side ── */

export const endingTable = {
  image: landingImage("table-reserved", "A marble café table set with an espresso martini, a cappuccino, a pistachio cannoli and a Reserved card"),
  /** phones: a tighter crop of the same photo */
  phone: landingImage("table-reserved-mobile", "A marble café table set with an espresso martini, a cappuccino, a pistachio cannoli and a Reserved card"),
  shadow: landingImage("table-reserved-shadow", ""),
};

/** one photo each side of the table (decorative) */
export const endingPhotos = [
  { ...image("about-detail-pendant"), alt: "" },
  { ...image("about-detail-hands"), alt: "" },
];
