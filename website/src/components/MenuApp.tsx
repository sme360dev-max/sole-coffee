"use client";

import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { type MenuGroup, type MenuItem } from "@/lib/content";
import { Picture } from "@/components/Picture";
import { type MenuView, type Sort, SORTS, defaultView, highlightParts, isGrouped, matches, parseView, sortItems, viewToSearch } from "@/lib/menu-view";
import { AddButton } from "@/components/AddButton";
import { LivePrice } from "@/components/LivePrice";
import { ItemSheet } from "@/components/ItemSheet";
import { IconClose } from "@/components/Icons";
import { Button } from "@/components/Button";

/* ───────────── view state, mirrored in the URL (?q=&sort=&cat=&item=) ───────────── */

function createViewStore(read: () => MenuView) {
  let view = typeof window === "undefined" ? defaultView : read();
  let timer = 0;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());
  const write = (push: boolean) => {
    const url = window.location.pathname + viewToSearch(view) + window.location.hash;
    try {
      if (push) window.history.pushState(null, "", url);
      else window.history.replaceState(null, "", url);
    } catch {
      /* the browser is rate-limiting history writes: the view still works, the URL catches up */
    }
  };
  return {
    get: () => view,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      const onPop = () => {
        view = read();
        listener();
      };
      window.addEventListener("popstate", onPop);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("popstate", onPop);
      };
    },
    /** read the URL again (after a client-side navigation the address changes once the page is up) */
    sync: () => {
      view = read();
      emit();
    },
    /** `push` adds a history entry (opening an item), otherwise the URL is replaced, lightly debounced. */
    set: (patch: Partial<MenuView>, push = false) => {
      view = { ...view, ...patch };
      emit();
      window.clearTimeout(timer);
      if (push) write(true);
      else timer = window.setTimeout(() => write(false), 200);
    },
  };
}

const noSubscription = () => () => {};

const Mark = ({ text, query }: { text: string; query: string }) => (
  <>
    {highlightParts(text, query).map((part, i) =>
      part.hit ? (
        <mark key={i} className="tile-hit">
          {part.text}
        </mark>
      ) : (
        part.text
      ),
    )}
  </>
);

/* ───────────── one dish: a compact card (square photo or a burgundy name tile), name and price, + ───────────── */

function Tile({ item, query, showCategory, onOpen }: { item: MenuItem; query: string; showCategory: boolean; onOpen: (id: string, from?: DOMRect) => void }) {
  const open = (event: React.MouseEvent<HTMLElement>) => onOpen(item.id, event.currentTarget.closest(".tile")?.querySelector(".tile-img")?.getBoundingClientRect());
  return (
    <article className="tile" data-item={item.id} data-section={item.tab} data-price={item.price} data-photo={Boolean(item.photo)}>
      <div className="tile-visual">
        <button type="button" className="tile-img" onClick={open} tabIndex={-1} aria-hidden="true">
          {item.photo ? (
            <Picture image={item.photo} sizes="(max-width: 599px) 70vw, (max-width: 1023px) 45vw, 340px" alt="" />
          ) : (
            <span className="tile-type">
              <span className="tile-type-cat">{item.tabLabel}</span>
              <span className="tile-type-name">{item.name}</span>
            </span>
          )}
          {/* the spotlight: a soft cone of warm light from the top onto the dish (or its name), the edges falling away to dark */}
          <span className="tile-cone" aria-hidden="true" />
        </button>
        <AddButton id={item.id} name={item.name} variant="round" className="tile-add" />
      </div>
      <div className="tile-body">
        {showCategory && <p className="tile-cat label">{item.tabLabel}</p>}
        <h3 className="tile-line">
          <button type="button" className="tile-open" onClick={open} aria-haspopup="dialog" data-testid={`open-${item.id}`}>
            <Mark text={item.name} query={query} />
          </button>
          <LivePrice id={item.id} price={item.price} className="tile-price price" />
        </h3>
        {item.description && (
          <p className="tile-desc">
            <Mark text={item.description} query={query} />
          </p>
        )}
      </div>
    </article>
  );
}

/* ───────────── sort: a compact text control with a small rounded popover ───────────── */

const SHORT: Record<Sort, string> = { recommended: "Recommended", "price-asc": "Price ↑", "price-desc": "Price ↓", az: "A–Z" };

function SortMenu({ value, onChange }: { value: Sort; onChange: (sort: Sort) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <div ref={ref} className="msort">
      <button type="button" className="msort-btn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-testid="menu-sort">
        Sort · <b>{SHORT[value]}</b> <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <ul className="msort-pop" role="listbox" aria-label="Sort the menu">
          {SORTS.map(([key]) => (
            <li key={key}>
              <button
                type="button"
                role="option"
                aria-selected={value === key}
                onClick={() => {
                  onChange(key);
                  setOpen(false);
                }}
                data-testid={`sort-${key}`}
              >
                {SHORT[key]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ───────────── the menu ───────────── */

export function MenuApp({ groups }: { groups: MenuGroup[] }) {
  const allItems = useMemo(() => groups.flatMap((group) => group.items), [groups]);
  const [store] = useState(() =>
    createViewStore(() =>
      parseView(
        window.location.search,
        (slug) => groups.some((group) => group.id === slug),
        (id) => allItems.some((item) => item.id === id),
      ),
    ),
  );
  const view = useSyncExternalStore(store.subscribe, store.get, () => defaultView);
  const ready = useSyncExternalStore(noSubscription, () => true, () => false);
  const grouped = isGrouped(view);
  const query = view.q.trim();

  const rootRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLUListElement>(null);
  const [spy, setSpy] = useState(groups[0]?.id ?? "");

  const matching = useMemo(() => allItems.filter((item) => matches(item, query)), [allItems, query]);
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of matching) map.set(item.tab, (map.get(item.tab) ?? 0) + 1);
    return map;
  }, [matching]);
  const flat = useMemo(() => sortItems(view.cat ? matching.filter((item) => item.tab === view.cat) : matching, view.sort), [matching, view.cat, view.sort]);
  const shown = grouped ? allItems.length : flat.length;
  const active = grouped ? spy : view.cat;
  const openItem = allItems.find((item) => item.id === view.item);

  const scrollToSection = (slug: string, behavior: ScrollBehavior = "smooth") => {
    const target = slug ? document.getElementById(slug) : rootRef.current?.querySelector<HTMLElement>(".mlist");
    if (!target) return;
    const offset = (document.querySelector<HTMLElement>(".nav")?.offsetHeight ?? 64) + 24 + (window.innerWidth < 1024 ? (tabsRef.current?.offsetHeight ?? 0) : 0);
    window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - offset, behavior });
  };

  // a tab: scroll to it in the grouped menu, filter by it in a flat list
  const chooseCategory = (slug: string) => {
    store.set({ cat: slug });
    if (grouped) {
      if (slug) setSpy(slug);
      scrollToSection(slug);
    } else scrollToSection("");
  };

  // /menu/#coffee or ?cat= / ?item= on arrival: land on that tab, open that item
  useEffect(() => {
    const id = window.setTimeout(store.sync, 0);
    return () => window.clearTimeout(id);
  }, [store]);
  useEffect(() => {
    const fromHash = window.location.hash.slice(1);
    const cat = groups.some((group) => group.id === fromHash) ? fromHash : store.get().cat;
    if (cat && isGrouped(store.get())) {
      let live = true;
      const land = () => live && scrollToSection(cat, "instant" as ScrollBehavior);
      const id = window.setTimeout(land, 60);
      // once the web fonts are in, the lines above have their final height: land again, exactly
      void document.fonts.ready.then(() => window.setTimeout(land, 0));
      return () => {
        live = false;
        window.clearTimeout(id);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // scroll-spy: the tab under the toolbar is the current one
  useEffect(() => {
    if (!grouped) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      let current = groups[0]?.id ?? "";
      for (const group of groups) {
        const el = document.getElementById(group.id);
        if (el && el.getBoundingClientRect().top <= line) current = group.id;
      }
      setSpy(current);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.cancelAnimationFrame(frame);
    };
  }, [grouped, groups]);

  // keep the current tab in view when the row scrolls sideways (phones)
  useEffect(() => {
    const row = tabsRef.current;
    const tab = row?.querySelector<HTMLElement>('[aria-current="true"]');
    if (row && tab && row.scrollWidth > row.clientWidth) row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  // the brass bar under (phones) or beside (desktop) the current tab
  const barRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const bar = barRef.current;
    const tab = tabsRef.current?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!bar) return;
    if (!tab) {
      bar.style.opacity = "0";
      return;
    }
    bar.style.opacity = "1";
    bar.style.setProperty("--x", `${tab.offsetLeft}px`);
    bar.style.setProperty("--y", `${tab.offsetTop}px`);
    bar.style.setProperty("--w", `${tab.offsetWidth}px`);
    bar.style.setProperty("--h", `${tab.offsetHeight}px`);
  }, [active, grouped, view.cat, counts]);

  // where the arch was when it was clicked: the drawer's photo zooms out of it (FLIP)
  const [origin, setOrigin] = useState<DOMRect | undefined>(undefined);
  const open = (id: string, from?: DOMRect) => {
    setOrigin(from);
    store.set({ item: id }, true);
  };

  return (
    <div ref={rootRef} className="mapp" data-testid="menu-explorer" data-mode={grouped ? "grouped" : "flat"} data-ready={ready || undefined}>
      <div className="container mlayout">
        {/* the categories: a sticky list on the left (desktop), a sideways row of tabs (tablet, phones); a brass bar slides to the current one */}
        <nav className="mtabs" aria-label="Menu categories" data-testid="menu-tabs">
          <p className="mtabs-title">The Menu</p>
          <ul ref={tabsRef} className="mtabs-row">
            <li>
              <button type="button" className="mtab" aria-current={(!grouped && !view.cat) || undefined} onClick={() => chooseCategory("")} data-testid="tab-all">
                <span className="mtab-name">All</span>
                <span className="mtab-n">{matching.length}</span>
              </button>
            </li>
            {groups.map((group) => {
              const count = counts.get(group.id) ?? 0;
              return (
                <li key={group.id}>
                  <button type="button" className="mtab" aria-current={active === group.id || undefined} disabled={count === 0} onClick={() => chooseCategory(group.id)} data-testid={`tab-${group.id}`}>
                    <span className="mtab-name">{group.label}</span>
                        <span className="mtab-n">{count}</span>
                  </button>
                </li>
              );
            })}
            <span ref={barRef} className="mtab-bar" aria-hidden="true" />
          </ul>
        </nav>
        <div className="mmain">
          {/* sticky: search, sort and the count */}
          <div ref={toolbarRef} className="mtool" data-testid="menu-toolbar">
            <div className="mtool-inner">
              <div className="msearch-wrap">
                <div className="msearch">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="msearch-icon">
                    <circle cx="11" cy="11" r="6.5" />
                    <path d="m16 16 4.5 4.5" />
                  </svg>
                  <input
                    type="search"
                    className="msearch-input"
                    placeholder="Search the menu"
                    aria-label="Search the menu"
                    value={view.q}
                    onChange={(event) => store.set({ q: event.target.value.slice(0, 60) })}
                    data-testid="menu-search"
                    enterKeyHint="search"
                    autoComplete="off"
                  />
                  {view.q && (
                    <button type="button" className="msearch-clear" onClick={() => store.set({ q: "" })} aria-label="Clear search">
                      <IconClose size={14} />
                    </button>
                  )}
                </div>
                <p className="mcount note" aria-live="polite" data-testid="menu-count">
                  {grouped ? `${shown} items` : `${shown} ${shown === 1 ? "result" : "results"}`}
                </p>
              </div>
              <SortMenu value={view.sort} onChange={(sort) => store.set({ sort })} />
            </div>
          </div>
          <div className="mlist" id="menu-list">
        {grouped ? (
          groups.map((group) => (
            <section key={group.id} id={group.id} className="mgroup menu-section" aria-labelledby={`${group.id}-title`}>
              <div className="mgroup-head">
                <h2 id={`${group.id}-title`} className="mgroup-title">
                  {group.label}
                </h2>
              </div>
              {group.note && <p className="note mgroup-note">{group.note}</p>}
              <div className="tiles">
                {group.items.map((item, i) => (
                  <Fragment key={item.id}>
                    {i > 0 && item.sectionId !== group.items[i - 1].sectionId && <p className="tiles-sub caps">{item.section}</p>}
                    <Tile item={item} query="" showCategory={false} onOpen={open} />
                  </Fragment>
                ))}
              </div>
            </section>
          ))
        ) : flat.length > 0 ? (
          <div className="tiles tiles--flat" data-testid="menu-flat">
            {flat.map((item) => (
              <Tile key={item.id} item={item} query={query} showCategory onOpen={open} />
            ))}
          </div>
        ) : (
          <div className="mempty" data-testid="menu-empty">
            <p className="mempty-title">Nothing on the menu matches &ldquo;{query}&rdquo;.</p>
            <p>Try a dish, a drink or an ingredient, like eggs, focaccia or spritz.</p>
            <Button onClick={() => store.set({ q: "", cat: "" })} data-testid="clear-search">
              Clear search
            </Button>
          </div>
        )}
      </div>

        </div>
      </div>

      {openItem && (
        <ItemSheet
          key={openItem.id}
          item={openItem}
          from={origin}
          onClose={() => {
            setOrigin(undefined);
            store.set({ item: "" });
          }}
        />
      )}
    </div>
  );
}
