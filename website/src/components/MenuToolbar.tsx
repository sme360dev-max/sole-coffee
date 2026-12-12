"use client";

import { useEffect, useRef, useState } from "react";
import { FIRST_PRINTED, ORDERS, type Entry, type Order, find, pageLabels, printPrice, printedPages } from "@/lib/menu-book";

type Props = { page: number; goTo: (page: number) => void; onPick: (entry: Entry) => void };

/** Search, the sort and the contents. It scrolls away with the page, so it can never sit under the nav. */
export function MenuToolbar({ page, goTo, onPick }: Props) {
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<Order>("menu");
  const [panel, setPanel] = useState<"" | "search" | "contents">("");
  const rootRef = useRef<HTMLDivElement>(null);
  const showing = panel === "search" && (query.trim() !== "" || order !== "menu");
  const results = showing ? find(query, order) : [];

  useEffect(() => {
    if (!panel) return;
    const onDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setPanel("");
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPanel("");
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [panel]);

  const pick = (entry: Entry) => {
    setPanel("");
    onPick(entry);
  };
  const contents = (n: number, lines: string) => (
    <li key={n}>
      <button
        type="button"
        aria-current={page === n || undefined}
        onClick={() => {
          setPanel("");
          goTo(n);
        }}
      >
        <span>
          {pageLabels[n]}
          {lines && <small>{lines}</small>}
        </span>
      </button>
    </li>
  );

  return (
    <div className="mb-tools" ref={rootRef}>
      <form
        className="mb-search"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (results[0]) pick(results[0]);
        }}
      >
        <label className="sr-only" htmlFor="menu-search">
          Search the menu
        </label>
        <input
          id="menu-search"
          type="search"
          placeholder="Search the menu"
          autoComplete="off"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPanel("search");
          }}
          onFocus={() => setPanel("search")}
          data-testid="menu-search"
        />
      </form>
      <button type="button" className="mb-tool" aria-expanded={panel === "contents"} onClick={() => setPanel(panel === "contents" ? "" : "contents")} data-testid="menu-contents">
        Contents
      </button>
      <select
        className="mb-tool"
        aria-label="Sort the dishes"
        value={order}
        onChange={(event) => {
          setOrder(event.target.value as Order);
          setPanel("search");
        }}
        data-testid="menu-sort"
      >
        {ORDERS.map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>

      {panel === "contents" && (
        <nav className="mb-panel" aria-label="Menu contents">
          <ul>
            {contents(1, "")}
            {printedPages.map((printed, i) =>
              contents(
                i + FIRST_PRINTED,
                printed.sections
                  .slice(1)
                  .map((section) => section.title)
                  .filter(Boolean)
                  .join(" · "),
              ),
            )}
          </ul>
        </nav>
      )}
      {showing && (
        <div className="mb-panel" data-testid="menu-results">
          <p className="sr-only" role="status">
            {results.length} found
          </p>
          {results.length === 0 && <p className="mb-none">Nothing on the menu matches that.</p>}
          <ul>
            {results.map((entry) => (
              <li key={entry.key}>
                <button type="button" onClick={() => pick(entry)}>
                  <span>
                    {entry.name}
                    <small>{entry.section}</small>
                  </span>
                  {entry.price !== undefined && <b>{printPrice(entry.price)}</b>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
