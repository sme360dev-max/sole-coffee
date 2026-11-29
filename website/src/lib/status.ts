/**
 * The venue's opening status, one switch in src/data/business.json:
 *
 *   grand-opening (default)  open, with the grand opening still to come: the
 *                            hero's status line and /visit say so.
 *   opening-soon             not open yet: Book becomes the opening list, no
 *                            cart or Add buttons, the menu is a preview.
 *   open                     no opening notices anywhere.
 *
 * Pure, so every state can be unit-tested; components read `opening` from
 * lib/content.ts, which is this view for the current status.
 */
export const STATUSES = ["grand-opening", "opening-soon", "open"] as const;
export type Status = (typeof STATUSES)[number];

export type OpeningCopy = {
  statusLine: Record<Status, string>;
  list: { title: string; sub: string; submit: string; thanks: string };
  menuPreview: string;
};

export type OpeningView = {
  status: Status;
  /** the line under the hero headline */
  statusLine: string;
  /** the cart, its drawer and every Add button */
  shop: boolean;
  /** Book is the booking forms, or the opening list */
  book: "booking" | "list";
  /** the opening list's copy (used while book is "list") */
  list: OpeningCopy["list"];
  /** a line on the menu saying it is a preview, or null */
  menuPreview: string | null;
  /** the opening line on /visit */
  visitNotice: boolean;
};

export function openingView(status: Status, copy: OpeningCopy): OpeningView {
  const soon = status === "opening-soon";
  return {
    status,
    statusLine: copy.statusLine[status],
    shop: !soon,
    book: soon ? "list" : "booking",
    list: copy.list,
    menuPreview: soon ? copy.menuPreview : null,
    visitNotice: status !== "open",
  };
}
