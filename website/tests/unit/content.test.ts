import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { business, clipImages, findUs, hasDemoContent, image, moments, menuItems, menuTabs, signatures, site, slugify } from "@/lib/content";
import { entries, find, pageOf, printPrice, printedPages } from "@/lib/menu-book";
import { buildMenu } from "../../scripts/build-menu.mjs";
import { LIP_BAND, tearLeft, tearRight } from "@/lib/tear";
import { memberNumber, stampDate, stampTilt } from "@/lib/society";

const read = (file: string) => readFileSync(path.resolve(import.meta.dirname, "..", "..", file), "utf8");

describe("the content layer", () => {
  it("always writes ŚOLE with the accent", () => {
    expect(business.name).toBe("ŚOLE");
    expect(business.name.codePointAt(0)).toBe(0x015a);
    expect(business.fullName).toBe("ŚOLE Coffee House & Bar");
    expect(slugify("ŚOLE Society")).toBe("sole-society");
    // no page or component spells it without the accent
    const sources = ["src/data/site.json", "src/data/functions.json", "src/data/menu.json", "src/data/real-menu.json"].map(read).join("\n");
    expect(sources).not.toMatch(/\bSOLE\b/);
  });

  it("carries the copy of the v2 brief, word for word", () => {
    expect(site.kicker).toBe("ŚOLE · COFFEE HOUSE & BAR · ST CLAIR");
    expect(site.hero.headline).toBe("A little European charm, a lot of soul.");
    expect(site.hero.accent).toBe("soul");
    expect(site.hero.ctas.map((cta) => cta.label)).toEqual(["See the menu", "Book a table"]);
    expect(moments.map((m) => [m.label, m.line])).toEqual([
      ["7 AM · COFFEE", "First light, first pour."],
      ["10 AM · BRUNCH", "Long mornings, slow plates."],
      ["1 PM · DELI", "Focaccia, wrapped to go."],
      ["7 PM · BAR", "Evenings under the arches."],
    ]);
    expect(site.menu.kicker).toBe("THE MENU");
    expect(site.menu.title).toBe("Coffee to cocktails.");
    expect(site.menu.demoNote).toBe("Sample menu — our full menu is coming soon.");
    expect(site.cart.demoNote).toBe("Demo — no payment is taken");
    expect([site.book.table, site.book.function, site.book.catering]).toEqual(["Save us a seat.", "Host it at ŚOLE.", "Focaccia, by the tray."]);
    expect(site.book.requested).toBe("Requested. We'll confirm by email.");
    expect(site.book.quoted).toBe("Quote requested");
    expect(site.society.steps).toEqual(["Order", "Get sealed", "Eighth one's on us."]);
    expect(site.society.title).toBe("The ŚOLE Society.");
    expect(site.auth).toMatchObject({ login: "Welcome back.", signup: "Your first stamp is on us." });
    expect(site.auth.letter).toEqual({ dear: "Dear {name},", line: "Your table at ŚOLE is waiting.", invite: "You’re invited, {name}.", signed: "Signed: " });
    expect(site.about.captions).toEqual(["The pendants", "The cups", "The pour", "The counter"]);
    expect(site.about.close).toBe("Find us in St Clair.");
    expect(site.about.quote).toBe("The best moments happen around a table.");
    expect(business.story.paragraphs).toHaveLength(4);
    expect(site.visit.title).toBe("St Clair");
    expect(findUs.value).toHaveLength(3);
    expect(findUs.demo).toBeFalsy();
    expect(site.footer.family).toBe("Our family of cafés: Lumi Lane · Lightsview — Le Bon · Dernancourt");
    expect(site.footer.demoNote).toBe("Demo website — menu, prices, hours and contact details are placeholders.");
  });

  it("flags every placeholder, and knows the site still has demo content", () => {
    // the address and hours are real now (the client, round 11): St Clair Village, 408 Cheltenham Parade
    expect(business.address.demo).toBeFalsy();
    expect(business.address.value).toBe("St Clair Village, 408 Cheltenham Parade, St Clair SA 5011");
    expect(business.phone.demo).toBe(true);
    expect(business.email.demo).toBe(true);
    expect(business.hours.demo).toBeFalsy();
    expect(business.orderUrl).toBeNull();
    // the dishes are the printed menu's (Dec 2026)
    expect(menuItems.some((item) => item.demo)).toBe(false);
    expect(hasDemoContent).toBe(true);
    // only Instagram is real contact data
    expect(business.instagramUrl).toBe("https://www.instagram.com/sole.coffee.house.bar/");
  });

  it("groups the menu under its printed pages", () => {
    expect(menuTabs.map((tab) => tab.label)).toEqual(["Breakfast", "Lunch", "Something Sweet", "Deli", "Drinks", "Bar"]);
    expect(menuItems).toHaveLength(155);
    expect(menuItems.find((item) => item.name === "Mortadella")).toMatchObject({ tab: "deli", price: 18.9, id: "deli--mortadella" });
    expect(signatures.map((item) => item.name)).toEqual(["Cappuccino", "Iced Latte", "Aperol/Limoncello Spritz"]);
  });

  it("builds menu.json and the backend's copy from the printed menu (npm run menu)", () => {
    const built = JSON.parse(JSON.stringify(buildMenu(JSON.parse(read("src/data/real-menu.json")))));
    expect(JSON.parse(read("src/data/menu.json"))).toEqual(built);
    expect(JSON.parse(read("../backend/menu/data/menu.json"))).toEqual(built);
  });

  it("puts the whole printed menu in the book, and a + only on dishes with one price", () => {
    expect(entries).toHaveLength(190); // 189 entries and the spirits line
    const items = printedPages.flatMap((page) => page.sections.flatMap((section) => section.items));
    expect(items.filter((item) => item.dish)).toHaveLength(menuItems.length);
    expect(items.filter((item) => item.price === undefined).every((item) => !item.dish)).toBe(true);
    expect(new Set(entries.map((entry) => entry.key)).size).toBe(entries.length);
    expect([printPrice(18.9), printPrice(21)]).toEqual(["$18.9", "$21.0"]);
    expect([pageOf("#breakfast"), pageOf("#coffee"), pageOf("#nope"), pageOf("")]).toEqual([2, 6, 0, 0]);
    expect(find("pistachio", "menu")[0].name).toMatch(/Pistachio/);
    expect(find("", "low")[0].price).toBe(Math.min(...menuItems.map((item) => item.price)));
  });

  it("gives ten dishes their photo; the rest get the typographic niche", () => {
    const withPhoto = menuItems.filter((item) => item.tile).map((item) => `${item.name}=${item.tile?.id}`);
    expect(withPhoto).toHaveLength(10);
    expect(withPhoto).toContain("Espresso Martini=niche-espresso-martini-tile");
  });

  it("uses only the approved image sets (v2 and the clip set), each logged with its source", () => {
    for (const id of ["bean-l", "bean-r", "tear-lip-l", "tear-lip-r", "niche-cappuccino-tile", "about-hero-land"]) {
      expect(image(id).source).toBe("ai-demo");
    }
    // the home journey and signature photos are gone with their sections
    for (const id of ["m1-coffee-land", "sig-03-spritz"]) expect(() => image(id)).toThrow();
    // the clip set: the cups, stickers and pills, each logged
    for (const img of [...Object.values(clipImages.cups), ...Object.values(clipImages.stickers), ...Object.values(clipImages.pills)]) {
      expect(img.source).toBe("ai-demo");
      expect(img.widths.length).toBeGreaterThan(2);
    }
    expect(read("src/data/ai-manifest.md")).toContain("clip/cup-sand.png");
    expect(read("src/data/ai-manifest.md")).toContain("intro-bean.png");
  });
});

describe("the torn-paper line", () => {
  it("is one line from top to bottom, the same on both halves", () => {
    const points = (shape: string) => [...shape.matchAll(/calc\(50% \+ (-?[\d.e-]+) \* var\(--th\)\) ([\d.]+)%/g)].map((m) => [Number(m[1]), Number(m[2])]);
    const left = points(tearLeft);
    expect(left.length).toBeGreaterThan(100);
    // it wanders around the middle and never doubles back up
    expect(left.every(([x]) => Math.abs(x) < 0.12)).toBe(true);
    expect(left.every(([, y], i) => i === 0 || y > left[i - 1][1])).toBe(true);
    // the right half is cut along the very same points
    expect(points(tearRight)).toEqual(left);
    // the paper lips are cut to the same line
    expect(LIP_BAND).toBeGreaterThan(0.1);
  });
});

describe("Society card details", () => {
  it("makes a stable member number and short stamp dates", () => {
    expect(memberNumber("Ada Lovell", "2026-11-27")).toMatch(/^SO-2711-\d{4}$/);
    expect(memberNumber("Ada Lovell", "2026-11-27")).toBe(memberNumber(" ada lovell ", "2026-11-27"));
    expect(stampDate("2026-11-27")).toBe("27 Nov");
    expect(stampDate("")).toBe("");
  });

  it("tilts each seal a little, within seven degrees", () => {
    const tilts = Array.from({ length: 8 }, (_, i) => stampTilt(i, 0));
    expect(tilts.every((t) => Math.abs(t) <= 7)).toBe(true);
    expect(new Set(tilts).size).toBeGreaterThan(4);
  });
});
