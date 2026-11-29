import { describe, expect, it } from "vitest";
import { letterName, monogram } from "@/components/Invitation";
import {
  STAMPS_FOR_REWARD,
  addStamp,
  canRedeem,
  emptyCard,
  redeem,
  sanitizeCard,
  stampsRemaining,
  type SocietyCard,
  removeStamp,
  tierFor,
  tierProgress,
} from "@/lib/society";
import { societyRules } from "@/lib/content";

const stampTimes = (passport: SocietyCard, times: number) =>
  Array.from({ length: times }).reduce<SocietyCard>((current) => addStamp(current), passport);

describe("ŚOLE Society rules", () => {
  it("needs eight stamps for a free coffee, as the content says", () => {
    expect(STAMPS_FOR_REWARD).toBe(8);
    expect(societyRules.stampsForReward).toBe(STAMPS_FOR_REWARD);
  });

  it("one purchase adds exactly one stamp", () => {
    const one = addStamp(emptyCard);
    expect(one.stamps).toBe(1);
    expect(addStamp(one).stamps).toBe(2);
    expect(emptyCard.stamps).toBe(0); // not mutated
  });

  it("cannot redeem before eight stamps", () => {
    const seven = stampTimes(emptyCard, 7);
    expect(seven.stamps).toBe(7);
    expect(canRedeem(seven)).toBe(false);
    expect(redeem(seven)).toBe(seven);
    expect(stampsRemaining(seven)).toBe(1);
  });

  it("eight stamps unlock the free coffee", () => {
    const eight = stampTimes(emptyCard, 8);
    expect(eight.stamps).toBe(8);
    expect(canRedeem(eight)).toBe(true);
    expect(stampsRemaining(eight)).toBe(0);
  });

  it("a full card stays at eight until it is redeemed", () => {
    const over = stampTimes(emptyCard, 12);
    expect(over.stamps).toBe(8);
  });

  it("redeeming resets the card and counts the reward", () => {
    const eight = stampTimes(emptyCard, 8);
    const after = redeem(eight);
    expect(after).toEqual({ stamps: 0, redeemed: 1, visits: 8 });
    expect(canRedeem(after)).toBe(false);
    const second = redeem(stampTimes(after, 8));
    expect(second).toEqual({ stamps: 0, redeemed: 2, visits: 16 });
  });

  it("cleans up whatever is found in storage", () => {
    expect(sanitizeCard(null)).toEqual(emptyCard);
    expect(sanitizeCard("x")).toEqual(emptyCard);
    // a card saved before visits were counted gets at least its stamps plus eight per coffee redeemed
    expect(sanitizeCard({ stamps: 99, redeemed: 2 })).toEqual({ stamps: 8, redeemed: 2, visits: 24 });
    expect(sanitizeCard({ stamps: -4, redeemed: "many" })).toEqual({ stamps: 0, redeemed: 0, visits: 0 });
    expect(sanitizeCard({ stamps: 3.9 })).toEqual({ stamps: 3, redeemed: 0, visits: 3 });
    expect(sanitizeCard({ stamps: 2, redeemed: 0, visits: 41 })).toEqual({ stamps: 2, redeemed: 0, visits: 41 });
  });

  it("lifetime visits set the tier: Member 0–15, Gold 16–39, Noir 40+", () => {
    expect([0, 15, 16, 39, 40, 120].map(tierFor)).toEqual(["member", "member", "gold", "gold", "noir", "noir"]);
    expect(tierProgress(12)).toEqual({ line: "12 visits · 4 to Gold", progress: 0.75 });
    expect(tierProgress(1).line).toBe("1 visit · 15 to Gold");
    expect(tierProgress(28)).toEqual({ line: "28 visits · 12 to Noir", progress: 0.5 });
    expect(tierProgress(41)).toEqual({ line: "41 visits · Noir", progress: 1 });
    // a stamp is a visit; redeeming never takes visits away; undo does
    expect(addStamp(emptyCard).visits).toBe(1);
    expect(removeStamp(addStamp(emptyCard)).visits).toBe(0);
  });
});


describe("the seal and the letter", () => {
  it("takes two initials from the email's local part only", () => {
    expect(monogram("johnthinh@example.com")).toBe("JO");
    expect(monogram("luong.nguyen46@example.com")).toBe("LN");
    expect(monogram("ada@example.com")).toBe("AD");
    expect(monogram("")).toBe("");
  });
  it("names the letter with only what comes before the @", () => {
    expect(letterName("ada.l@example.com")).toBe("ada.l");
    expect(letterName("a-very-long-local-part-indeed@example.com")).toBe("a-very-long-local-part-…");
  });
});
