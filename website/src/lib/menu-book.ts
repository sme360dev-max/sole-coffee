/**
 * The printed menu as the pages of the book (src/data/real-menu.json, the owner's printed menu):
 * cover, The Journey, Breakfast, Lunch, Something Sweet, Deli, Drinks, Bar, back cover.
 * A dish with one price is also an item of menu.json, so it can be ordered and takes its price
 * (and any new name or description) from the admin.
 */
import realMenu from "@/data/real-menu.json";
import { type MenuItem, menuItem, printPrice, slugify, winePrice } from "@/lib/content";

type RawItem = { name: string; order?: string; price?: number; desc?: string; tags?: string[]; addons?: string; icon?: string; sizes?: Record<string, number> };
type RawWine = { name: string; glass?: number | null; bottle?: number | null };
type RawSection = {
  id?: string;
  title?: string;
  subtitle?: string;
  style?: string;
  numbered?: boolean;
  compact?: boolean;
  addons?: string;
  text?: string;
  note?: string;
  columns?: string[];
  items?: RawItem[];
  groups?: Array<{ title: string; items: RawWine[] }>;
};
type RawPage = { page: string; tab: string; footnote?: string; legend?: boolean; sections: RawSection[] };

export type BookItem = RawItem & { key: string; dish?: MenuItem };
export type BookSection = Omit<RawSection, "items"> & { items: BookItem[] };
export type BookPage = Omit<RawPage, "sections"> & { label: string; sections: BookSection[] };

const LABELS: Record<string, string> = { breakfast: "Breakfast", lunch: "Lunch", sweet: "Something Sweet", deli: "Deli", drinks: "Drinks", bar: "Bar" };

const raw = realMenu as unknown as {
  legend: Record<string, string>;
  footnotes: Record<string, string>;
  journey: { title: string; paragraphs: string[]; signoff: string };
  pages: RawPage[];
};

export const journey = raw.journey;
export const legend = Object.entries(raw.legend)
  .map(([tag, meaning]) => `${tag} - ${meaning}`)
  .join(" · ");
export const footnotes = raw.footnotes;

/** the printed pages, in the order of the book */
export const printedPages: BookPage[] = raw.pages.map((page) => ({
  ...page,
  label: LABELS[page.page] ?? page.page,
  sections: page.sections.map((section) => ({
    ...section,
    items: (section.items ?? []).map((item) => {
      const ordered = item.order ?? item.name;
      const dish = item.price === undefined ? undefined : menuItem(`${page.tab}--${slugify(ordered)}`);
      return {
        ...item,
        // the printed name, unless the café renamed the dish in the admin
        name: dish && dish.name !== ordered ? dish.name : item.name,
        desc: dish ? dish.description : item.desc,
        key: dish?.id ?? `${page.page}-${section.id}-${slugify(item.name)}`,
        dish,
      };
    }),
  })),
}));

/** The book's pages by number: 0 is the cover, 1 The Journey, 2 to 7 the printed pages, 8 the back cover. */
export const FIRST_PRINTED = 2;
export const BACK_COVER = FIRST_PRINTED + printedPages.length;
export const pageSlugs = ["", "journey", ...printedPages.map((page) => page.page), "back"];
export const pageLabels = ["Cover", "The Journey", ...printedPages.map((page) => page.label), "Back cover"];

/** "#breakfast" → its page; the old category links (#coffee, #brunch, #acai) still land on the right one. */
const ALIASES: Record<string, string> = { coffee: "drinks", brunch: "breakfast", acai: "sweet", treats: "sweet" };
export function pageOf(hash: string): number {
  const slug = hash.replace(/^#/, "");
  return slug ? Math.max(0, pageSlugs.indexOf(ALIASES[slug] ?? slug)) : 0;
}

export { printPrice, winePrice };

/* ───────────── search ───────────── */

export type Entry = { key: string; name: string; section: string; page: number; price?: number; text: string };
const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "");

export const wineKey = (name: string) => `wine-${slugify(name)}`;

export const entries: Entry[] = printedPages.flatMap((page, i) =>
  page.sections.flatMap((section) => {
    const title = section.title ?? page.label;
    const entry = (key: string, name: string, price?: number, desc = ""): Entry => ({ key, name, price, section: title, page: i + FIRST_PRINTED, text: fold(`${name} ${desc} ${title}`) });
    return [
      ...section.items.map((item) => entry(item.key, item.name, item.price, item.desc)),
      ...(section.groups ?? []).flatMap((group) => group.items.map((wine) => entry(wineKey(wine.name), wine.name, undefined, `${group.title} wine`))),
      ...(section.text ? [entry(`${page.page}-${section.id}`, title, undefined, section.text)] : []),
    ];
  }),
);

export const ORDERS = [
  ["menu", "Menu order"],
  ["low", "Price: low to high"],
  ["high", "Price: high to low"],
] as const;
export type Order = (typeof ORDERS)[number][0];

/** The dishes that hold every word typed, names first; by price, the ones sold by size come last. */
export function find(query: string, order: Order): Entry[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const hits = entries.filter((entry) => words.every((word) => entry.text.includes(word)));
  if (order === "menu") {
    const named = (entry: Entry) => (words.every((word) => fold(entry.name).includes(word)) ? 0 : 1);
    return hits.sort((a, b) => named(a) - named(b));
  }
  const rank = (entry: Entry) => (entry.price === undefined ? 1e6 : order === "low" ? entry.price : -entry.price);
  return hits.sort((a, b) => rank(a) - rank(b));
}
