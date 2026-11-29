/**
 * Sanity v3 schemas matching src/data/*.json field for field. Not connected:
 * Sanity is not installed and no project exists. See cms/README.md.
 */
const demoFlag = { name: "demo", title: "Placeholder (sample information)", type: "boolean", initialValue: false };
const flaggedText = (name: string, title: string) => ({
  name,
  title,
  type: "object",
  fields: [{ name: "value", title, type: "string" }, demoFlag],
});

export const siteSettings = {
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  fields: [
    { name: "grandOpening", title: "Show the grand opening bar", type: "boolean" },
    { name: "kicker", type: "string" },
    { name: "announcement", type: "string" },
    { name: "heroHeadline", type: "string" },
    { name: "heroAccent", title: "The one italic word", type: "string" },
    { name: "storyTitle", type: "string" },
    { name: "storySignoff", type: "string" },
    { name: "menuTitle", type: "string" },
    { name: "menuSub", type: "string" },
    { name: "menuDemoNote", type: "string" },
    { name: "footerFamily", type: "string" },
    { name: "footerDemoNote", type: "string" },
  ],
};

export const business = {
  name: "business",
  title: "Business",
  type: "document",
  fields: [
    { name: "status", type: "string", options: { list: ["opening-soon", "open"] } },
    { name: "name", type: "string", description: "Always ŚOLE, with the accent." },
    { name: "fullName", type: "string" },
    { name: "tagline", type: "string" },
    flaggedText("address", "Address"),
    flaggedText("mapsQuery", "Maps search"),
    flaggedText("phone", "Phone"),
    flaggedText("email", "Email"),
    {
      name: "hours",
      type: "object",
      fields: [
        demoFlag,
        { name: "value", type: "array", of: [{ type: "object", fields: [{ name: "days", type: "string" }, { name: "open", type: "string" }, { name: "close", type: "string" }] }] },
      ],
    },
    { name: "instagram", type: "url" },
    { name: "instagramHandle", type: "string" },
    { name: "orderOnlineUrl", type: "url" },
    { name: "storyParagraphs", type: "array", of: [{ type: "text" }], validation: (rule: { length: (n: number) => unknown }) => rule.length(4) },
    { name: "storyClosing", type: "string" },
  ],
};

export const menuSection = {
  name: "menuSection",
  title: "Menu section",
  type: "document",
  fields: [
    { name: "id", type: "slug" },
    { name: "tab", title: "Menu tab", type: "string", options: { list: ["coffee", "brunch", "deli", "bar", "acai"] } },
    { name: "name", type: "string" },
    { name: "note", type: "string" },
    { name: "items", type: "array", of: [{ type: "reference", to: [{ type: "menuItem" }] }] },
  ],
};

export const menuItem = {
  name: "menuItem",
  title: "Menu item",
  type: "document",
  fields: [
    { name: "name", type: "string" },
    { name: "description", type: "string" },
    { name: "price", type: "number" },
    { name: "image", type: "image", description: "Optional. Without one the item gets the typographic arch tile." },
    demoFlag,
  ],
};

export const heroRotation = {
  name: "heroRotation",
  title: "Hero packaging",
  type: "document",
  fields: [
    { name: "key", type: "string", options: { list: ["coffee", "brunch", "deli", "bar"] } },
    { name: "label", type: "string" },
    { name: "line", title: "Hover line", type: "string" },
    { name: "image", type: "image" },
  ],
};

export const schemaTypes = [siteSettings, business, menuSection, menuItem, heroRotation];
