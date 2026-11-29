"use client";

/**
 * Site state, behind small interfaces the components use (`cart`, `bookings`, `auth` in lib/auth).
 *
 * Two modes (lib/api `live`):
 *  - demo (no NEXT_PUBLIC_API_BASE_URL): everything lives in localStorage on the visitor's own
 *    device: no backend, no account server, no payment. The e2e tests run this way.
 *  - live: the Django backend (../backend) is the source of truth for accounts, bookings, quote
 *    requests, the opening list, pickup orders and The ŚOLE Society. The stores below are then a
 *    local cache of what the server last said, filled by syncAccount() (components/LiveSync.tsx).
 *    The cart stays in the browser in both modes; the server prices it when the order is placed.
 */
import { useSyncExternalStore } from "react";
import { type Cart, addItem, removeItem, sanitizeCart, setQty } from "@/lib/cart";
import { type SocietyCard, type StampEntry, addStamp, alignStampLog, emptyCard, redeem, removeStamp, sanitizeCard } from "@/lib/society";
import type { Booking } from "@/lib/booking";
import { menuItem, menuItems, societyRules } from "@/lib/content";
import { type ApiErrors, api, live, tokenStore } from "@/lib/api";

type Listener = () => void;

/** live builds keep their cache under other keys, so a demo build on the same origin never mixes in */
const NS = live ? "sole.live" : "sole";

function createStore<T>(key: string | null, fallback: T, sanitize: (value: unknown) => T) {
  let cache: T = fallback;
  let loaded = false;
  const listeners = new Set<Listener>();

  const read = (): T => {
    if (key === null || typeof window === "undefined") return fallback;
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? fallback : sanitize(JSON.parse(raw));
    } catch {
      return fallback;
    }
  };

  const get = (): T => {
    if (!loaded && typeof window !== "undefined") {
      cache = read();
      loaded = true;
    }
    return cache;
  };

  const set = (next: T | ((current: T) => T)) => {
    const value = typeof next === "function" ? (next as (current: T) => T)(get()) : next;
    cache = value;
    loaded = true;
    if (key !== null) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* storage full or blocked: keep the in-memory value */
      }
    }
    listeners.forEach((listener) => listener());
  };

  const subscribe = (listener: Listener) => {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (key !== null && event.key === key) {
        cache = read();
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  const use = () => useSyncExternalStore(subscribe, get, () => fallback);

  return { get, set, use };
}

export type Result = { ok: true } | { ok: false; error: string; errors?: ApiErrors };
export type Sent<T> = { ok: true; saved: T } | { ok: false; error: string; errors: ApiErrors };

/* ───────────── live menu: prices and availability edited in the admin ───────────── */

export type LiveItem = { price: number; available: boolean };
const EMPTY_LIVE_MENU: Record<string, LiveItem> = {};
const liveMenuStore = createStore<Record<string, LiveItem>>(null, EMPTY_LIVE_MENU, (value) => value as Record<string, LiveItem>);

export const useLiveMenu = liveMenuStore.use;

/** React: a menu item's current price (the admin's once the live menu has loaded, else menu.json's)
 *  and whether it can be ordered today. */
export function useLiveItem(id: string, fallbackPrice: number): LiveItem {
  const entry = liveMenuStore.use()[id];
  return entry ?? { price: fallbackPrice, available: true };
}

/** The price to add up for an item: the live one when there is one. */
export const priceOf = (menu: Record<string, LiveItem>, id: string): number | undefined => menu[id]?.price ?? menuItem(id)?.price;

export async function loadLiveMenu() {
  if (!live) return;
  const res = await api<{ items: { id: string; price: number; available: boolean }[] }>("/api/menu/");
  if (res.ok) liveMenuStore.set(Object.fromEntries(res.data.items.map((item) => [item.id, { price: item.price, available: item.available }])));
}

/* ───────────── cart ───────────── */

export interface CartStore {
  readonly kind: "demo" | "remote";
  /** React hook: the lines in the cart */
  useCart(): Cart;
  add(id: string, qty?: number): void;
  setQty(id: string, qty: number): void;
  remove(id: string): void;
  clear(): void;
}

const EMPTY_CART: Cart = [];
const cartStore = createStore<Cart>(`${NS}.cart.v1`, EMPTY_CART, (value) => sanitizeCart(value, (id) => menuItem(id) !== undefined));

/** The cart the site uses. It lives in this browser in both modes; the server prices it at checkout. */
export const cart: CartStore = {
  kind: live ? "remote" : "demo",
  useCart: cartStore.use,
  add: (id, qty = 1) => cartStore.set((lines) => addItem(lines, id, qty)),
  setQty: (id, qty) => cartStore.set((lines) => setQty(lines, id, qty)),
  remove: (id) => cartStore.set((lines) => removeItem(lines, id)),
  clear: () => cartStore.set(EMPTY_CART),
};
export const useCart = () => cart.useCart();

/* ───────────── The ŚOLE Society ───────────── */

const target = societyRules.stampsForReward;
const cardStore = createStore<SocietyCard>(`${NS}.society.v1`, emptyCard, (value) => sanitizeCard(value, target));

// what each stamp says (the item and the day): decoration only, the count above is the truth
const EMPTY_LOG: StampEntry[] = [];
const sanitizeLog = (value: unknown): StampEntry[] =>
  Array.isArray(value)
    ? value
        .filter(
          (entry): entry is StampEntry =>
            typeof entry === "object" && entry !== null && typeof (entry as StampEntry).item === "string" && typeof (entry as StampEntry).date === "string",
        )
        .slice(0, target)
    : EMPTY_LOG;
const stampLogStore = createStore<StampEntry[]>(`${NS}.society.stamps.v1`, EMPTY_LOG, sanitizeLog);

const todayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

/** Menu items for stamps that have no purchase behind them (the demo button, older stamps). */
const STAMP_ITEMS = ["Flat White", "Cappuccino", "Eggs on Toast", "Iced Latte", "Mortadella Focaccia", "Espresso", "Classic Açaí Bowl", "Cannoli"].filter((name) =>
  menuItems.some((item) => item.name === name),
);
export const stampFallback = (index: number): StampEntry => ({ item: STAMP_ITEMS[index % STAMP_ITEMS.length] ?? "Coffee", date: todayIso() });

/** The card as the server sends it (backend society/logic.py). */
type ServerCard = { stamps: number; redeemed: number; visits: number; target: number; log: StampEntry[] };
function applyCard(card: ServerCard) {
  cardStore.set(sanitizeCard(card, target));
  stampLogStore.set(sanitizeLog(card.log));
}

export const useSocietyCard = cardStore.use;
export const useStampLog = stampLogStore.use;
export const societyActions = {
  /** One purchase = one stamp. `item` is what the stamp will say. Live: the server stamps orders. */
  stamp: (item?: string) => {
    if (live) return;
    const before = cardStore.get();
    const after = addStamp(before, target);
    if (after === before) return;
    cardStore.set(after);
    const log = alignStampLog(stampLogStore.get(), after.stamps - 1, stampFallback);
    stampLogStore.set([...log, item ? { item, date: todayIso() } : stampFallback(after.stamps - 1)]);
  },
  redeem: async (): Promise<Result> => {
    if (live) {
      const res = await api<{ card: ServerCard }>("/api/society/redeem/", { method: "POST" });
      if (!res.ok) {
        if (res.status === 401) signedOut();
        return { ok: false, error: res.error };
      }
      applyCard(res.data.card);
      return { ok: true };
    }
    const before = cardStore.get();
    const after = redeem(before, target);
    if (after === before) return { ok: false, error: "Your card isn't full yet." };
    cardStore.set(after);
    stampLogStore.set(EMPTY_LOG);
    return { ok: true };
  },
  /** demo: n visits at once; stamps fill up to the card's eight, lifetime visits (the tier) keep counting */
  addVisits: (n: number) => {
    if (live) return;
    const before = cardStore.get();
    const stamps = Math.min(target, before.stamps + n);
    cardStore.set({ ...before, stamps, visits: before.visits + n });
    const log = alignStampLog(stampLogStore.get(), before.stamps, stampFallback);
    stampLogStore.set([...log, ...Array.from({ length: stamps - before.stamps }, (_, i) => stampFallback(before.stamps + i))]);
  },
  /** demo tools (hidden in live mode) */
  undo: () => {
    if (live) return;
    const after = removeStamp(cardStore.get());
    cardStore.set(after);
    stampLogStore.set(stampLogStore.get().slice(0, after.stamps));
  },
  load: (stamps: number) => {
    if (live) return;
    cardStore.set((card) => {
      const next = Math.max(0, Math.min(target, Math.floor(stamps)));
      return { ...card, stamps: next, visits: Math.max(card.visits, next) };
    });
    stampLogStore.set(EMPTY_LOG);
  },
  /** demo: jump the lifetime visits to a tier's threshold (the card's stamps stay) */
  loadVisits: (visits: number) => {
    if (live) return;
    cardStore.set((card) => ({ ...card, visits: Math.max(card.stamps, Math.floor(visits)) }));
  },
  reset: () => {
    if (live) return;
    cardStore.set(emptyCard);
    stampLogStore.set(EMPTY_LOG);
  },
};

/* ───────────── bookings, quote requests and the opening list ───────────── */

export type SavedBooking = Booking & { reference: string; createdAt: string; statusLabel?: string };

/** A quote request: nothing is confirmed, the café calls back with a quote. */
export type SavedEnquiry = {
  kind: "function" | "catering";
  reference: string;
  createdAt: string;
  statusLabel?: string;
  /** one line for lists, e.g. "Birthday for 20 guests, Brunch Table package" */
  summary: string;
  people: number;
  date: string;
  time: string;
  phone: string;
  email: string;
  notes: string;
  /** what was chosen: a package, or platters and their quantities */
  details: Record<string, string | number>;
};

export type ListEntry = { name: string; email: string; createdAt: string };

export interface BookingStore {
  readonly kind: "demo" | "remote";
  /** React hooks: table requests and quote requests, newest first */
  useBookings(): SavedBooking[];
  useEnquiries(): SavedEnquiry[];
  /** a table request: to the café (live), or kept in this browser (demo) */
  saveBooking(booking: Booking): Promise<Sent<SavedBooking>>;
  saveEnquiry(enquiry: Omit<SavedEnquiry, "reference" | "createdAt">): Promise<Sent<SavedEnquiry>>;
  /** before the doors open: a name and an email on the opening list */
  joinList(entry: { name: string; email: string }): Promise<Sent<ListEntry>>;
}

const EMPTY_LIST: ListEntry[] = [];
const EMPTY_BOOKINGS: SavedBooking[] = [];
const bookingStore = createStore<SavedBooking[]>(`${NS}.bookings.v1`, EMPTY_BOOKINGS, (value) =>
  Array.isArray(value)
    ? value.filter((entry): entry is SavedBooking => typeof entry === "object" && entry !== null && typeof (entry as SavedBooking).reference === "string")
    : EMPTY_BOOKINGS,
);

const EMPTY_ENQUIRIES: SavedEnquiry[] = [];
const enquiryStore = createStore<SavedEnquiry[]>(`${NS}.enquiries.v1`, EMPTY_ENQUIRIES, (value) =>
  Array.isArray(value)
    ? value.filter(
        (entry): entry is SavedEnquiry =>
          typeof entry === "object" &&
          entry !== null &&
          typeof (entry as SavedEnquiry).reference === "string" &&
          ((entry as SavedEnquiry).kind === "function" || (entry as SavedEnquiry).kind === "catering"),
      )
    : EMPTY_ENQUIRIES,
);

const listStore = createStore<ListEntry[]>(`${NS}.openinglist.v1`, EMPTY_LIST, (value) =>
  Array.isArray(value) ? value.filter((entry): entry is ListEntry => typeof entry === "object" && entry !== null && typeof (entry as ListEntry).email === "string") : EMPTY_LIST,
);

const reference = (prefix: string) => `${prefix}-${Date.now().toString(36).toUpperCase().slice(-6)}`;

export const bookings: BookingStore = {
  kind: live ? "remote" : "demo",
  useBookings: bookingStore.use,
  useEnquiries: enquiryStore.use,
  async saveBooking(booking) {
    if (live) {
      const res = await api<{ booking: SavedBooking }>("/api/bookings/", { body: booking });
      if (!res.ok) return { ok: false, error: res.error, errors: res.errors };
      bookingStore.set((list) => [res.data.booking, ...list.filter((b) => b.reference !== res.data.booking.reference)].slice(0, 20));
      return { ok: true, saved: res.data.booking };
    }
    const saved: SavedBooking = { ...booking, reference: reference("SO"), createdAt: new Date().toISOString() };
    bookingStore.set((list) => [saved, ...list].slice(0, 20));
    return { ok: true, saved };
  },
  async saveEnquiry(enquiry) {
    if (live) {
      const res = await api<{ enquiry: SavedEnquiry }>("/api/enquiries/", { body: enquiry });
      if (!res.ok) return { ok: false, error: res.error, errors: res.errors };
      enquiryStore.set((list) => [res.data.enquiry, ...list.filter((e) => e.reference !== res.data.enquiry.reference)].slice(0, 20));
      return { ok: true, saved: res.data.enquiry };
    }
    const saved: SavedEnquiry = { ...enquiry, reference: reference("SQ"), createdAt: new Date().toISOString() };
    enquiryStore.set((list) => [saved, ...list].slice(0, 20));
    return { ok: true, saved };
  },
  async joinList(entry) {
    if (live) {
      const res = await api<{ entry: ListEntry }>("/api/opening-list/", { body: entry });
      if (!res.ok) return { ok: false, error: res.error, errors: res.errors };
      return { ok: true, saved: res.data.entry };
    }
    const saved: ListEntry = { ...entry, createdAt: new Date().toISOString() };
    listStore.set((list) => [saved, ...list.filter((e) => e.email !== entry.email)].slice(0, 20));
    return { ok: true, saved };
  },
};
export const useBookings = () => bookings.useBookings();
export const useEnquiries = () => bookings.useEnquiries();

/* ───────────── pickup orders ───────────── */

export type OrderLine = { id: string; name: string; qty: number; priceCents: number; subtotalCents: number };
export type SavedOrder = { reference: string; createdAt: string; status: string; statusLabel: string; lines: OrderLine[]; totalCents: number; notes: string };

const EMPTY_ORDERS: SavedOrder[] = [];
const orderStore = createStore<SavedOrder[]>(`${NS}.orders.v1`, EMPTY_ORDERS, (value) => (Array.isArray(value) ? (value as SavedOrder[]) : EMPTY_ORDERS));
export const useOrders = orderStore.use;

export type PlacedOrder = { stamped: boolean; stamps: number; reference?: string; totalCents?: number };

/**
 * Place the cart as an order. Demo: one stamp, the cart clears, nothing is sent.
 * Live: a pickup order for the café (paid at the counter), priced and stamped by the server.
 */
export async function placeOrder(lines: Cart): Promise<({ ok: true } & PlacedOrder) | { ok: false; error: string; status?: number }> {
  if (!live) {
    const before = cardStore.get().stamps;
    societyActions.stamp(menuItem(lines[0]?.id ?? "")?.name);
    cart.clear();
    const stamped = before < target;
    return { ok: true, stamped, stamps: stamped ? before + 1 : before };
  }
  const res = await api<{ order: SavedOrder; stamped: boolean; card: ServerCard }>("/api/orders/", {
    body: { lines: lines.map((line) => ({ id: line.id, qty: line.qty })) },
  });
  if (!res.ok) {
    if (res.status === 401) signedOut();
    // a price or availability changed since the page loaded
    if (res.status === 409 || res.status === 400) void loadLiveMenu();
    return { ok: false, error: res.error, status: res.status };
  }
  applyCard(res.data.card);
  orderStore.set((list) => [res.data.order, ...list].slice(0, 20));
  cart.clear();
  return { ok: true, stamped: res.data.stamped, stamps: res.data.card.stamps, reference: res.data.order.reference, totalCents: res.data.order.totalCents };
}

/* ───────────── account ───────────── */

/** The signed-in person. phone and birthday are optional profile details; `since` is the day the
 *  account was made (YYYY-MM-DD), for the member number on the Society card. */
export type Account = { name: string; email: string; phone?: string; birthday?: string; since?: string };
type StoredUser = Account & { passwordHash: string };

const optionalText = (value: unknown, max: number) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined);
const cleanAccount = (value: Partial<Account>): Account => ({
  name: String(value.name ?? "").slice(0, 60),
  email: String(value.email ?? "").slice(0, 120),
  ...(optionalText(value.phone, 20) ? { phone: optionalText(value.phone, 20) } : {}),
  ...(/^\d{4}-\d{2}-\d{2}$/.test(String(value.birthday ?? "")) ? { birthday: String(value.birthday) } : {}),
  ...(/^\d{4}-\d{2}-\d{2}$/.test(String(value.since ?? "")) ? { since: String(value.since) } : {}),
});

const usersStore = createStore<StoredUser[]>("sole.users.v1", [], (value) =>
  Array.isArray(value)
    ? value.filter(
        (user): user is StoredUser =>
          typeof user === "object" && user !== null && typeof (user as StoredUser).email === "string" && typeof (user as StoredUser).passwordHash === "string",
      )
    : [],
);

const sessionStore = createStore<Account | null>(`${NS}.session.v1`, null, (value) => {
  if (typeof value !== "object" || value === null) return null;
  const { name, email } = value as Partial<Account>;
  return typeof name === "string" && typeof email === "string" ? cleanAccount(value as Partial<Account>) : null;
});

export const useAccount = sessionStore.use;

/** Demo-only: the password never leaves the browser and is stored as a salted SHA-256 digest. */
async function digest(email: string, password: string): Promise<string> {
  const bytes = new TextEncoder().encode(`sole-demo:${email.toLowerCase()}:${password}`);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const publicPart = (user: StoredUser): Account => cleanAccount({ name: user.name, email: user.email, phone: user.phone, birthday: user.birthday, since: user.since });

type Dashboard = { account: Account; card: ServerCard; bookings: SavedBooking[]; enquiries: SavedEnquiry[]; orders: SavedOrder[] };

/** Live: forget the member on this device (their data stays on the server). */
function signedOut() {
  tokenStore.set(null);
  sessionStore.set(null);
  cardStore.set(emptyCard);
  stampLogStore.set(EMPTY_LOG);
  bookingStore.set(EMPTY_BOOKINGS);
  enquiryStore.set(EMPTY_ENQUIRIES);
  orderStore.set(EMPTY_ORDERS);
}

/** Live: refresh the member's account, Society card, bookings and orders from the server. */
export async function syncAccount(): Promise<void> {
  if (!live || !tokenStore.get()) return;
  const res = await api<Dashboard>("/api/account/dashboard/");
  if (!res.ok) {
    if (res.status === 401) signedOut();
    return;
  }
  sessionStore.set(cleanAccount(res.data.account));
  applyCard(res.data.card);
  bookingStore.set(res.data.bookings);
  enquiryStore.set(res.data.enquiries);
  orderStore.set(res.data.orders);
}

async function liveSignIn(path: string, body: Record<string, string>): Promise<Result> {
  const res = await api<{ token: string; account: Account; card?: ServerCard }>(path, { body });
  if (!res.ok) return { ok: false, error: res.error, errors: res.errors };
  tokenStore.set(res.data.token);
  sessionStore.set(cleanAccount(res.data.account));
  if (res.data.card) applyCard(res.data.card);
  await syncAccount();
  return { ok: true };
}

export const accountActions = {
  async signUp(name: string, email: string, password: string): Promise<Result> {
    if (live) return liveSignIn("/api/account/register/", { name: name.trim(), email: email.trim(), password });
    const key = email.trim().toLowerCase();
    if (usersStore.get().some((user) => user.email === key)) {
      return { ok: false, error: "There's already a demo account with that email on this device. Try signing in." };
    }
    const passwordHash = await digest(key, password);
    const since = todayIso();
    usersStore.set((users) => [...users, { name: name.trim(), email: key, passwordHash, since }]);
    sessionStore.set(cleanAccount({ name: name.trim(), email: key, since }));
    return { ok: true };
  },
  async logIn(email: string, password: string): Promise<Result> {
    if (live) return liveSignIn("/api/account/login/", { email: email.trim(), password });
    const key = email.trim().toLowerCase();
    const user = usersStore.get().find((entry) => entry.email === key);
    if (!user || user.passwordHash !== (await digest(key, password))) {
      return { ok: false, error: "That email and password don't match a demo account on this device." };
    }
    sessionStore.set(publicPart(user));
    return { ok: true };
  },
  async logOut(): Promise<void> {
    if (live) {
      void api("/api/account/logout/", { method: "POST", timeoutMs: 8000 });
      signedOut();
      return;
    }
    sessionStore.set(null);
  },
  /** Profile edits: name, email, phone, birthday. The email stays unique. */
  async updateProfile(patch: Partial<Account>): Promise<Result> {
    const current = sessionStore.get();
    if (!current) return { ok: false, error: "Please sign in first." };
    const next = cleanAccount({ ...current, ...patch, email: (patch.email ?? current.email).trim().toLowerCase() });
    if (next.name.trim().length < 2) return { ok: false, error: "Please tell us your name." };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(next.email)) return { ok: false, error: "Enter a valid email address." };
    if (live) {
      // phone and birthday are sent even when empty, so a cleared field is really cleared
      const res = await api<{ account: Account }>("/api/account/me/", {
        method: "PATCH",
        body: { name: next.name, email: next.email, phone: next.phone ?? "", birthday: next.birthday ?? "" },
      });
      if (!res.ok) {
        if (res.status === 401) signedOut();
        return { ok: false, error: res.error, errors: res.errors };
      }
      sessionStore.set(cleanAccount(res.data.account));
      return { ok: true };
    }
    if (next.email !== current.email && usersStore.get().some((user) => user.email === next.email)) {
      return { ok: false, error: "Another demo account on this device already uses that email." };
    }
    usersStore.set((users) =>
      users.map((user) => {
        if (user.email !== current.email) return user;
        // phone and birthday are replaced, not merged, so a cleared field is really cleared
        return { ...next, since: user.since, passwordHash: user.passwordHash };
      }),
    );
    sessionStore.set(next);
    return { ok: true };
  },
};

/* ───────────── UI: cart drawer ───────────── */

const drawerStore = createStore<boolean>(null, false, Boolean);
export const useCartDrawer = drawerStore.use;
export const cartDrawer = {
  open: () => drawerStore.set(true),
  close: () => drawerStore.set(false),
};
