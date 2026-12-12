/** The pages: the thin top bar lists them all (Home first). Booking is the "Book a table" button beside them, not a link here. */
export const NAV_MAIN = [
  { href: "/", label: "Home" },
  { href: "/menu/", label: "Menu" },
  { href: "/society/", label: "Society" },
  { href: "/about/", label: "About" },
  { href: "/visit/", label: "Visit" },
] as const;
export const NAV = NAV_MAIN.slice(1);
