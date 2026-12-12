/**
 * The menu book's pages: the dishes in menu order, packed so every page is about equally full.
 * A category may start part-way down a page and continue on the next one ("continued").
 */
import type { MenuGroup, MenuItem } from "@/lib/content";
import { sortItems, type Sort } from "@/lib/menu-view";

export type MenuSection = { id: string; label: string; note?: string; items: MenuItem[] };
export type PageBlock = { id: string; label: string; note?: string; continued: boolean; items: MenuItem[] };
export type MenuPage = { key: string; blocks: PageBlock[] };

/** The page's measure (px, as menu.css sets it): the room on a page and what each thing on it takes. */
type Measure = { room: number; line: number; textLine: number; chars: number; nameChars: number; heading: number; continued: number; noteChars: number };
const WIDE: Measure = { room: 556, line: 64, textLine: 20, chars: 46, nameChars: 30, heading: 62, continued: 44, noteChars: 58 };
const PHONE: Measure = { room: 592, line: 64, textLine: 20, chars: 38, nameChars: 22, heading: 60, continued: 42, noteChars: 42 };

const lines = (text: string, chars: number) => Math.max(1, Math.ceil(text.length / chars));

/** menu.json's reminder to the venue, not for guests: kept in the data, left out of the page */
const INTERNAL = /\s*Licensing to be confirmed by the client\./;

/** The sections in menu order ("Little Treats" is its own section inside the Deli tab). */
export function menuSections(groups: MenuGroup[]): MenuSection[] {
  return groups.flatMap((group) => {
    const byId = new Map<string, MenuSection>();
    for (const item of group.items) {
      let section = byId.get(item.sectionId);
      if (!section) byId.set(item.sectionId, (section = { id: item.sectionId, label: item.section, note: byId.size === 0 ? group.note?.replace(INTERNAL, "") || undefined : undefined, items: [] }));
      section.items.push(item);
    }
    return [...byId.values()];
  });
}

export function packPages(sections: MenuSection[], sort: Sort, wide: boolean): MenuPage[] {
  const m = wide ? WIDE : PHONE;
  const flat = sections.flatMap((section) => sortItems(section.items, sort).map((item, i) => ({ item, section, first: i === 0 })));
  const n = flat.length;
  if (!n) return [];

  const itemHeight = flat.map(({ item }) => m.line + m.textLine * (lines(item.description, m.chars) - 1) + 24 * (lines(item.name, m.nameChars) - 1));
  const headHeight = flat.map(({ section, first }) => (first ? m.heading + (section.note ? m.textLine * lines(section.note, m.noteChars) : 0) : 0));
  const before = [0];
  for (let i = 0; i < n; i++) before.push(before[i] + itemHeight[i] + headHeight[i]);
  /** the height of a page holding the dishes from..to-1 */
  const height = (from: number, to: number) => before[to] - before[from] + (flat[from].first ? 0 : m.continued);

  // the fewest pages that hold everything, broken where the pages come out most even
  for (let pages = Math.max(1, Math.ceil(before[n] / m.room)); pages <= n; pages++) {
    const target = before[n] / pages;
    const cost = Array.from({ length: pages + 1 }, () => new Array<number>(n + 1).fill(Infinity));
    const cut = Array.from({ length: pages + 1 }, () => new Array<number>(n + 1).fill(0));
    cost[0][0] = 0;
    for (let p = 1; p <= pages; p++) {
      for (let to = p; to <= n; to++) {
        for (let from = p - 1; from < to; from++) {
          const h = height(from, to);
          if (h > m.room || cost[p - 1][from] === Infinity) continue;
          const c = cost[p - 1][from] + (h - target) ** 2;
          if (c < cost[p][to]) {
            cost[p][to] = c;
            cut[p][to] = from;
          }
        }
      }
    }
    if (cost[pages][n] === Infinity) continue;
    const out: MenuPage[] = [];
    for (let p = pages, to = n; p > 0; p--) {
      const from = cut[p][to];
      const blocks: PageBlock[] = [];
      for (const { item, section, first } of flat.slice(from, to)) {
        const last = blocks.at(-1);
        if (last?.id === section.id) last.items.push(item);
        else blocks.push({ id: section.id, label: section.label, note: first ? section.note : undefined, continued: !first, items: [item] });
      }
      out.unshift({ key: flat[from].item.id, blocks });
      to = from;
    }
    return out;
  }
  // a dish with more text than a page holds: one dish a page (the page scrolls)
  return flat.map(({ item, section, first }) => ({ key: item.id, blocks: [{ id: section.id, label: section.label, note: first ? section.note : undefined, continued: !first, items: [item] }] }));
}
