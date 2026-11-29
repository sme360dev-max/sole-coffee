/**
 * The ŚOLE Society rules: pure functions.
 *   • one visit (one purchase) = one stamp
 *   • 8 stamps = a coffee on us
 *   • redeeming the coffee resets the card to zero
 * A full card stays full (extra purchases don't spill over) until it is redeemed.
 * Alongside the card, a lifetime count of visits sets the tier: Member (0–15),
 * Gold (16–39), Noir (40+). Stamps keep cycling 8 → 1 free whatever the tier.
 */

export const STAMPS_FOR_REWARD = 8;

export type SocietyCard = {
  stamps: number;
  /** Lifetime count of coffees redeemed. */
  redeemed: number;
  /** Lifetime count of visits (never reset by redeeming): sets the tier. */
  visits: number;
};

export const emptyCard: SocietyCard = { stamps: 0, redeemed: 0, visits: 0 };

export function addStamp(card: SocietyCard, target = STAMPS_FOR_REWARD): SocietyCard {
  if (card.stamps >= target) return card;
  return { ...card, stamps: card.stamps + 1, visits: card.visits + 1 };
}

/* ───────────── tiers ───────────── */

export type Tier = "member" | "gold" | "noir";
export const TIERS: Array<{ tier: Tier; name: string; from: number; perk: string }> = [
  { tier: "member", name: "Member", from: 0, perk: "8 stamps = 1 free" },
  { tier: "gold", name: "Gold", from: 16, perk: "8 stamps = 1 free · + a free size upgrade" },
  { tier: "noir", name: "Noir", from: 40, perk: "8 stamps = 1 free · + a free size upgrade, a birthday drink, priority booking" },
];
export const tierFor = (visits: number): Tier => (visits >= 40 ? "noir" : visits >= 16 ? "gold" : "member");
export const tierInfo = (tier: Tier) => TIERS.find((t) => t.tier === tier) ?? TIERS[0];

/** where the member stands: "12 visits · 4 to Gold", and how far along to the next tier (0–1) */
export function tierProgress(visits: number): { line: string; progress: number } {
  const v = `${visits} ${visits === 1 ? "visit" : "visits"}`;
  const now = tierInfo(tierFor(visits));
  const next = TIERS[TIERS.indexOf(now) + 1];
  if (!next) return { line: `${v} · ${now.name}`, progress: 1 };
  return { line: `${v} · ${next.from - visits} to ${next.name}`, progress: (visits - now.from) / (next.from - now.from) };
}

export function canRedeem(card: SocietyCard, target = STAMPS_FOR_REWARD): boolean {
  return card.stamps >= target;
}

export function redeem(card: SocietyCard, target = STAMPS_FOR_REWARD): SocietyCard {
  if (!canRedeem(card, target)) return card;
  return { ...card, stamps: 0, redeemed: card.redeemed + 1 };
}

export function stampsRemaining(card: SocietyCard, target = STAMPS_FOR_REWARD): number {
  return Math.max(0, target - card.stamps);
}

export function sanitizeCard(value: unknown, target = STAMPS_FOR_REWARD): SocietyCard {
  if (typeof value !== "object" || value === null) return emptyCard;
  const { stamps, redeemed, visits } = value as { stamps?: unknown; redeemed?: unknown; visits?: unknown };
  const whole = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);
  const card = Math.min(target, whole(stamps));
  // a card saved before visits were counted: at least the stamps on it, and eight for each coffee redeemed
  return { stamps: card, redeemed: whole(redeemed), visits: Math.max(whole(visits), card + whole(redeemed) * target) };
}

/** Demo tool only: take the last stamp back off (never below zero). */
export function removeStamp(card: SocietyCard): SocietyCard {
  if (card.stamps <= 0) return card;
  return { ...card, stamps: card.stamps - 1, visits: Math.max(0, card.visits - 1) };
}

/** What a stamp records: the item bought and the day (YYYY-MM-DD). */
export type StampEntry = { item: string; date: string };

/** Keep the stamp log in step with the count: trim extras, fill gaps with a default entry. */
export function alignStampLog(log: StampEntry[], stamps: number, fallback: (index: number) => StampEntry): StampEntry[] {
  return Array.from({ length: stamps }, (_, i) => log[i] ?? fallback(i));
}

/** A member number that looks the part: SO-DDMM-NNNN (day and month of joining, four digits from the name). */
export function memberNumber(name: string, joined: string): string {
  const [, month = "00", day = "00"] = joined.split("-");
  let hash = 427;
  for (const char of name.trim().toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) % 10000;
  return `SO-${day}${month}-${String(hash).padStart(4, "0")}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-11-27" → "27 Nov" */
export function stampDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]}` : "";
}

/** A small stable tilt per stamp (−7° … +7°), so no two seals sit the same way. */
export function stampTilt(index: number, card: number): number {
  const h = (index * 37 + card * 91 + 13) % 15;
  return h - 7;
}
