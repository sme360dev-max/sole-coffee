import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import businessJson from "@/data/business.json";
import menuJson from "@/data/menu.json";
import { cmsSpanish, withCms, type CmsContent } from "@/lib/cms";
import { buildSchema, SCHEMA_FILE } from "../../scripts/build-content-schema.mjs";
import { cropBox } from "../../scripts/pull-content.mjs";

const content = (changes: Partial<CmsContent>): CmsContent => ({ version: "v1", text: {}, es: {}, menu: {}, images: {}, ...changes });

/** the content modules, loaded with this content in place of the admin's */
async function load(changes: Partial<CmsContent>) {
  vi.resetModules();
  vi.stubEnv("CMS_CONTENT", JSON.stringify(content(changes)));
  return { ...(await import("@/lib/content")), ...(await import("@/lib/home-landing")), ...(await import("@/lib/functions")), ...(await import("@/lib/i18n")) };
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("the admin's copy of the fields", () => {
  it("is up to date (npm run content:schema)", async () => {
    expect(JSON.parse(readFileSync(SCHEMA_FILE, "utf8"))).toEqual(JSON.parse(JSON.stringify(await buildSchema())));
  });
});

describe("withCms", () => {
  it("changes a line, drops its demo flag and leaves the file alone", () => {
    const out = withCms("business", businessJson, content({ text: { "business.phone.value": "08 8123 4567" } }));
    expect(out.phone.value).toBe("08 8123 4567");
    expect("demo" in out.phone).toBe(false);
    expect(businessJson.phone.value).not.toBe("08 8123 4567");
  });
  it("ignores keys this version doesn't have", () => {
    const out = withCms("business", businessJson, content({ text: { "business.gone.value": "x", "site.menu.sub": "y" } }));
    expect(out).toEqual(businessJson);
  });
});

describe("Spanish", () => {
  it("also covers a line without its full stop, and sentence by sentence", () => {
    expect(cmsSpanish(content({ es: { "Come in. Stay.": "Entra. Quédate." } }))).toMatchObject({ "Come in.": "Entra.", "Stay.": "Quédate.", "Come in. Stay": "Entra. Quédate" });
  });
});

describe("cropBox", () => {
  it("keeps the chosen part", () => {
    expect(cropBox(3000, 2000, [1, 1], [0.5, 0.5])).toEqual({ left: 500, top: 0, width: 2000, height: 2000 });
    expect(cropBox(1000, 2000, [1, 1], [0.5, 1])).toEqual({ left: 0, top: 1000, width: 1000, height: 1000 });
  });
});

describe("the whole site with the café's content", () => {
  it("shows renamed dishes everywhere under the same id", async () => {
    const plain = await load({});
    const menu = Object.fromEntries(plain.menuItems.map((item) => [item.id, { name: `${item.name} (new)` }]));
    const site = await load({ menu });
    expect(site.menuItems.map((item) => item.id)).toEqual(plain.menuItems.map((item) => item.id));
    expect(site.signatures.every((item) => item.name.endsWith("(new)"))).toBe(true);
    expect(site.menuTickets.length).toBe(plain.menuTickets.length);
  });
  it("uses the café's photos, address and hours", async () => {
    const photo = { file: "/cms/x", widths: [480], width: 480, height: 480, alt: "Our counter", source: "client" as const, demo: false };
    const id = (await load({})).menuItems[0].id;
    const site = await load({
      images: { "about-hero-land": photo, [`dish--${id}`]: photo },
      text: { "business.address.value": "1 Test St, Adelaide", "business.hours.value": [{ days: "Sunday", open: "8:00am", close: "1:00pm" }] },
    });
    expect(site.image("about-hero-land")).toMatchObject({ alt: "Our counter", source: "client" });
    expect(site.menuItems[0].photo?.file).toBe("/cms/x");
    expect(site.business.mapsUrl).toContain(encodeURIComponent("1 Test St, Adelaide"));
    expect(JSON.stringify(site.business.hours)).toContain("8:00am");
  });
  it("drops the sample menu notes once the menu is final", async () => {
    expect((await load({})).menuIsDemo).toBe(menuJson.demo === true);
    expect((await load({ text: { "menu.final": true } })).menuIsDemo).toBe(false);
  });
  it("refuses content that would break a page", async () => {
    await expect(load({ text: { "home.quickBook": null } })).rejects.toThrow();
  });
});
