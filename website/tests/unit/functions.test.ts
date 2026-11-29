import { describe, expect, it } from "vitest";
import { type EnquiryInput, enquirySummary, formatPP, menuRef, packages, platters, plattersFor, toHalfDollar, validateEnquiry } from "@/lib/functions";

describe("functions & catering pricing (demo)", () => {
  it("prices every package from menu items, to the nearest 50c", () => {
    const byId = Object.fromEntries(packages.map((p) => [p.id, p.perPerson]));
    // Biscotti 3.50 + Cappuccino 5.50 = 9.00
    expect(byId["morning-coffee"]).toBe(9);
    // Brunch Bagel 18.00 + Cappuccino 5.50 = 23.50
    expect(byId["brunch-table"]).toBe(23.5);
    // Caprese Focaccia 15.00 + Flat White 5.50 + Cannoli 6.00 = 26.50
    expect(byId["long-lunch"]).toBe(26.5);
    expect(packages.map((p) => p.name)).toEqual(["Morning Coffee", "Brunch Table", "Long Lunch"]);
  });

  it("prices every platter per person from its serve, focaccia first", () => {
    const byId = Object.fromEntries(platters.map((p) => [p.id, p.perPerson]));
    // 0.5 x 17 + 0.5 x 15 = 16
    expect(byId.focaccia).toBe(16);
    // 0.25 x 26 + 0.25 x 16 = 10.5
    expect(byId.mezze).toBe(10.5);
    // 0.5 x 6 + 1 x 3.5 = 6.5
    expect(byId.treats).toBe(6.5);
    // 0.34 x 17 + 0.33 x 16 + 0.33 x 6 = 13.04
    expect(byId.mixed).toBe(13);
    expect(platters[0].name).toBe("Focaccia Tray");
  });

  it("only uses items that are on the menu, and says so in the price label", () => {
    expect(() => menuRef("coffee/Unicorn Latte")).toThrow(/not on the menu/);
    expect(menuRef("coffee/Cappuccino").price).toBe(5.5);
    expect(menuRef("treats/Cannoli").tab).toBe("deli");
    expect(toHalfDollar(15.88)).toBe(16);
    expect(toHalfDollar(14.74)).toBe(14.5);
    expect(formatPP(16)).toBe("from $16 pp");
    expect(formatPP(12.5)).toBe("from $12.50 pp");
  });

  it("works out how many platters feed a group", () => {
    expect(plattersFor(10)).toBe(1);
    expect(plattersFor(11)).toBe(2);
    expect(plattersFor(30)).toBe(3);
  });
});

describe("quote requests", () => {
  const fn: EnquiryInput = { kind: "function", people: 20, date: "2026-12-05", time: "10:00", phone: "0412 345 678", email: "", notes: "", occasion: "birthday", packageId: "brunch-table" };
  const cat: EnquiryInput = { kind: "catering", people: 30, date: "2026-12-05", time: "11:00", phone: "0412345678", email: "", notes: "Two vegetarian", method: "pick-up", platters: { focaccia: 2, treats: 1 } };

  it("accepts a complete function or catering request", () => {
    expect(validateEnquiry(fn)).toEqual({});
    expect(validateEnquiry(cat)).toEqual({});
  });

  it("keeps functions to 9–40 guests (over 40, talk to us) and catering to at least 10 people", () => {
    expect(validateEnquiry({ ...fn, people: 8 }).people).toMatch(/start at 9 guests/);
    expect(validateEnquiry({ ...fn, people: 9 }).people).toBeUndefined();
    expect(validateEnquiry({ ...fn, people: 41 }).people).toMatch(/talk to us/i);
    expect(validateEnquiry({ ...cat, people: 8 }).people).toMatch(/start at 10 people/);
  });

  it("needs a day, a time, a phone number, a package or a platter", () => {
    const errors = validateEnquiry({ ...fn, date: "", time: "", phone: "", packageId: "nope", occasion: "" });
    expect(Object.keys(errors).sort()).toEqual(["date", "occasion", "package", "phone", "time"]);
    expect(validateEnquiry({ ...cat, platters: { focaccia: 0 } }).platters).toBeDefined();
    expect(validateEnquiry({ ...fn, phone: "123" }).phone).toMatch(/Australian/);
    expect(validateEnquiry(fn, () => true).date).toMatch(/passed/);
  });

  it("summarises a request in one line", () => {
    expect(enquirySummary(fn)).toBe("Birthday for 20 guests, Brunch Table package");
    expect(enquirySummary(cat)).toBe("Platters for 30 people, pick-up");
  });
});
