/** The pages: the thin top bar lists all six (Home first); the footer lists the five after Home. */
export const NAV_MAIN = [
  { href: "/", label: "Home" },
  { href: "/menu/", label: "Menu" },
  { href: "/book/", label: "Book" },
  { href: "/society/", label: "Society" },
  { href: "/about/", label: "About" },
  { href: "/visit/", label: "Visit" },
] as const;
export const NAV = NAV_MAIN.slice(1);
