"use client";

import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import { type BookKind, carry } from "@/lib/bookCarry";
import { CupCrew } from "@/components/CupCrew";

export type BookType = BookKind;

// the tab lives in the URL (?type=table|function|catering) so it can be linked to
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
};
const read = (): BookType => {
  const type = new URLSearchParams(window.location.search).get("type");
  return type === "function" || type === "catering" ? type : "table";
};

const show = (next: BookType) => {
  window.history.replaceState(null, "", next === "table" ? "/book/" : `/book/?type=${next}`);
  listeners.forEach((l) => l());
};

const GROUPS: Array<{ label: string; tabs: Array<[BookType, string]> }> = [
  {
    label: "At ŚOLE",
    tabs: [
      ["table", "Table"],
      ["function", "Function"],
    ],
  },
  { label: "At your place", tabs: [["catering", "Catering"]] },
];

/**
 * Book: the tabs grouped "At ŚOLE" (Table · Function) and "At your place"
 * (Catering), the questions one at a time on the left, and on the right the
 * cup crew under the spotlight, one mascot per guest. Guests, day, time and
 * name carry over between the tabs.
 */
export function BookTabs({ table, fn, catering }: { table: ReactNode; fn: ReactNode; catering: ReactNode }) {
  const type = useSyncExternalStore(subscribe, read, () => "table" as BookType);
  // the panel fades in when the tab changes, not on the first paint (it is the page's largest text)
  const [seen, setSeen] = useState(type);
  const [switched, setSwitched] = useState(false);
  if (type !== seen) {
    setSeen(type);
    setSwitched(true);
  }

  useEffect(() => {
    carry.set({ kind: type });
  }, [type]);

  // another tab asks to take over (a 9th guest at a table makes it a function)
  useEffect(() => {
    const onKind = (event: Event) => show((event as CustomEvent<BookType>).detail);
    window.addEventListener("sole:book-kind", onKind);
    return () => window.removeEventListener("sole:book-kind", onKind);
  }, []);

  return (
    <div className="bk container">
      <div className="bk-main">
        <div className="bk-tabs" role="tablist" aria-label="What would you like to book?" data-testid="book-tabs">
          {GROUPS.map((group) => (
            <div key={group.label} className="bk-group">
              <span className="bk-group-label" aria-hidden="true">
                {group.label}
              </span>
              <div className="bk-group-tabs">
                {group.tabs.map(([key, label]) => (
                  <button key={key} type="button" role="tab" id={`book-tab-${key}`} aria-selected={type === key} aria-controls="book-panel" onClick={() => key !== type && show(key)} data-testid={`book-tab-${key}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div id="book-panel" key={type} role="tabpanel" aria-labelledby={`book-tab-${type}`} data-type={type} data-enter={switched || undefined} data-testid="book-card" className="bk-panel">
          {type === "table" ? table : type === "function" ? fn : catering}
        </div>
      </div>
      <CupCrew />
    </div>
  );
}
