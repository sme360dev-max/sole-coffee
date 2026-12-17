"use client";

import { type ReactNode, useLayoutEffect, useRef } from "react";
import { business } from "@/lib/content";
import { type BookItem, type BookPage, type BookSection, footnotes, journey, legend, printPrice, wineKey, winePrice } from "@/lib/menu-book";
import { AddButton } from "@/components/AddButton";
import { LivePrice } from "@/components/LivePrice";

/** The printed pages of the menu book. Everything is set in one copper ink, as on the paper menu. */

type Open = (id: string) => void;
type LineProps = { item: BookItem; onOpen: Open; number?: number; found: string };

const two = (n: number) => String(n).padStart(2, "0");

function Paw() {
  return (
    <svg className="pm-paw" viewBox="0 0 24 24" aria-hidden="true">
      <ellipse cx="5" cy="11" rx="2.2" ry="3" />
      <ellipse cx="9.6" cy="6.4" rx="2.2" ry="3.1" />
      <ellipse cx="14.6" cy="6.4" rx="2.2" ry="3.1" />
      <ellipse cx="19.2" cy="11" rx="2.2" ry="3" />
      <path d="M12 11.2c3 0 5.6 3.4 5.6 6 0 2-1.6 2.8-3 2.6-1-.1-1.7-.5-2.6-.5s-1.6.4-2.6.5c-1.4.2-3-.6-3-2.6 0-2.6 2.6-6 5.6-6Z" />
    </svg>
  );
}

/** the admin's price in live mode, the printed one otherwise */
function Price({ item }: { item: BookItem }) {
  if (item.dish) return <LivePrice id={item.dish.id} price={item.dish.price} className="pm-price" print />;
  return item.price === undefined ? null : <span className="pm-price">{printPrice(item.price)}</span>;
}

/** "Vegetarian Breakfast V/GFO": the tags ride on the name's last word, so they never sit on a line alone */
function Label({ item }: { item: BookItem }) {
  const words = item.name.split(" ");
  const last = words.pop() ?? "";
  const tail = item.tags || item.icon === "paw";
  if (!tail) return <>{item.name}</>;
  return (
    <>
      {words.length > 0 && `${words.join(" ")} `}
      <span className="pm-nowrap">
        {last}
        {item.icon === "paw" && <Paw />}
        {item.tags && <span className="pm-tags">{` ${item.tags.join("/")}`}</span>}
      </span>
    </>
  );
}

function Name({ item, onOpen }: { item: BookItem; onOpen: Open }) {
  const { dish } = item;
  return (
    <h3 className="pm-name">
      {dish ? (
        <button type="button" onClick={() => onOpen(dish.id)} aria-haspopup="dialog" data-testid={`open-${dish.id}`}>
          <Label item={item} />
        </button>
      ) : (
        <Label item={item} />
      )}
    </h3>
  );
}

/** only a dish with one price can be ordered: the rest get no "+" */
const Add = ({ item }: { item: BookItem }) => (item.dish ? <AddButton id={item.dish.id} name={item.dish.name} variant="round" className="pm-add" /> : null);

function Line({ item, onOpen, number, found }: LineProps) {
  return (
    <li className="pm-item" data-item={item.key} data-found={found === item.key || undefined}>
      <div className="pm-row">
        {number !== undefined && <span className="pm-no">{two(number)}</span>}
        <Name item={item} onOpen={onOpen} />
        <Add item={item} />
        <Price item={item} />
      </div>
      {item.desc && <p className="pm-desc">{item.desc}</p>}
      {item.addons && <p className="pm-addons">{item.addons}</p>}
    </li>
  );
}

/** a deli dish: its number and price over a thin rule, then the name */
function DeliLine({ item, onOpen, number = 1, found }: LineProps) {
  return (
    <li className="pm-deli" data-item={item.key} data-found={found === item.key || undefined}>
      <div className="pm-deli-top">
        <span className="pm-no">{two(number)}</span>
        <Add item={item} />
        <Price item={item} />
      </div>
      <Name item={item} onOpen={onOpen} />
      {item.desc && <p className="pm-desc">{item.desc}</p>}
    </li>
  );
}

/** a thin rule with a diamond in the middle, as between the print's panels */
const Diamond = ({ vertical = false }: { vertical?: boolean }) => (
  <span className={vertical ? "pm-diamond pm-diamond--v" : "pm-diamond"} aria-hidden="true">
    <i>◆</i>
  </span>
);

function Wine({ section, found }: { section: BookSection; found: string }) {
  const price = (amount?: number | null) => (typeof amount === "number" ? winePrice(amount) : "");
  return (
    <table className="pm-wine">
      <caption className="sr-only">{section.title}</caption>
      {section.groups?.map((group, i) => (
        <tbody key={group.title}>
          <tr>
            <th scope="rowgroup" className="pm-wine-group">
              {group.title}
            </th>
            {section.columns?.map((column) => (
              <th key={column} scope="col" className="pm-wine-col">
                {i === 0 ? column : <span className="sr-only">{column}</span>}
              </th>
            ))}
          </tr>
          {group.items.map((wine) => (
            <tr key={wine.name} data-item={wineKey(wine.name)} data-found={found === wineKey(wine.name) || undefined}>
              <th scope="row">{wine.name}</th>
              <td>{price(wine.glass)}</td>
              <td>{price(wine.bottle)}</td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}

/** the sections whose price line is printed under the list, not under the heading */
const PRICE_AFTER = new Set(["loose-leaf-tea", "shakes"]);

function Section({ section, page, onOpen, found }: { section: BookSection; page: string; onOpen: Open; found: string }) {
  if (!section.title) return <p className="pm-note">{section.note}</p>;
  if (section.style === "boxed-sizes") {
    const [item] = section.items;
    return (
      <section className="pm-box pm-fries" data-item={item.key} data-found={found === item.key || undefined}>
        <h2>{section.title}</h2>
        {Object.entries(item.sizes ?? {}).map(([size, price]) => (
          <p key={size}>
            <span className="pm-bar" aria-hidden="true">
              |
            </span>
            {size} ${price}
          </p>
        ))}
      </section>
    );
  }
  const key = section.text ? `${page}-${section.id}` : undefined;
  const after = section.id !== undefined && PRICE_AFTER.has(section.id);
  const feature = section.style === "boxed-feature";
  // the boxed lists run down their columns: 3 in Breakfast's BUILD YOUR OWN, 2 in LITTLE ŚOLES
  const across = section.style === "boxed-grid" ? 3 : feature ? 2 : 0;
  const classes = ["pm-section", section.style?.startsWith("boxed") && "pm-box", section.style && `pm-${section.style}`, section.compact && "pm-compact"].filter(Boolean).join(" ");
  // "Served with your choice of: Coke, …": the lead-in underlined, as printed
  const [lead, rest] = section.note?.includes(":") ? section.note.split(/:\s*/, 2) : [undefined, section.note];
  return (
    <section className={classes} data-section={section.id} data-item={key} data-found={(key && found === key) || undefined}>
      <header className="pm-head">
        <h2>{section.title}</h2>
        {section.subtitle && !after && <p>{section.subtitle}</p>}
      </header>
      {feature && <Diamond />}
      {section.groups && <Wine section={section} found={found} />}
      {section.items.length > 0 && (
        <ul className="pm-list" style={across ? { ["--rows" as string]: Math.ceil(section.items.length / across) } : undefined}>
          {section.items.map((item, i) => (
            <Line key={item.key} item={item} number={section.numbered ? i + 1 : undefined} onOpen={onOpen} found={found} />
          ))}
        </ul>
      )}
      {section.subtitle && after && <p className="pm-sizes">{section.subtitle}</p>}
      {section.text && <p className="pm-text">{section.text}</p>}
      {section.addons && <p className="pm-addons">{section.addons}</p>}
      {section.note && (
        <p className="pm-desc pm-serve">
          {lead && (
            <>
              <u>{lead}:</u>{" "}
            </>
          )}
          {rest}
        </p>
      )}
    </section>
  );
}

/** Which printed column each section sits in, page by page, as on the café's paper menu. */
type Layout = { top?: string[]; left: string[]; right: string[]; bottom?: string[] };
const LAYOUT: Record<string, Layout> = {
  breakfast: { left: ["breakfast"], right: ["manoush", "b-and-b"], bottom: ["build-your-own"] },
  lunch: { left: ["lunch", "small-bites"], right: ["salads", "burgers"] },
  sweet: { left: ["something-sweet"], right: ["acai", "build-your-own-acai"], bottom: ["little-soles"] },
  drinks: { left: ["coffee", "specialty-coffee", "loose-leaf-tea", "extras", "cold-foams"], right: ["iced-drinks", "shakes", "smoothies", "fresh-juice"] },
  bar: { top: ["wine"], left: ["cocktails"], right: ["mocktails", "spirits", "beers-and-seltzers"] },
};

/**
 * Scales a printed page's content down as one piece (CSS zoom, never a transform: a transform inside
 * the 3D book throws off where clicks land) until it fits the page, like a page set smaller in print.
 * Only on the open book; one page at a time on a phone, the page is as long as it needs to be.
 */
function useFit() {
  const sheetRef = useRef<HTMLDivElement>(null);
  const fitRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    const fit = fitRef.current;
    if (!sheet || !fit) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    let frame = 0;
    const measure = () => {
      frame = 0;
      fit.style.zoom = "";
      fit.style.minHeight = "";
      sheet.style.removeProperty("--fit");
      if (!wide.matches) return;
      const style = getComputedStyle(sheet);
      const room = sheet.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      const need = fit.scrollHeight;
      if (room <= 0 || need <= 0) return;
      const zoom = Math.min(1, Math.floor((room / need) * 1000) / 1000);
      if (zoom < 1) fit.style.zoom = String(zoom);
      fit.style.minHeight = `${room / zoom}px`;
      sheet.dataset.zoom = String(zoom);
      // the "+" keeps its full 32px target on a page set smaller
      sheet.style.setProperty("--fit", String(zoom));
    };
    const later = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    const observer = new ResizeObserver(later);
    observer.observe(sheet);
    wide.addEventListener("change", later);
    document.fonts?.ready.then(later);
    return () => {
      observer.disconnect();
      wide.removeEventListener("change", later);
      cancelAnimationFrame(frame);
    };
  }, []);
  return { sheetRef, fitRef };
}

function Foot({ page }: { page: BookPage }) {
  if (!page.footnote && !page.legend) return null;
  return (
    <footer className="pm-foot">
      {page.legend && <p className="pm-legend">{legend}</p>}
      {page.footnote && <p className="pm-kitchen">{footnotes[page.footnote]}</p>}
    </footer>
  );
}

/** Deli: the heading across, 01–05 down the left and 06–10 down the right, then the fries and the notes. */
function DeliBody({ page, onOpen, found }: { page: BookPage; onOpen: Open; found: string }) {
  const draw = (section: BookSection) => <Section key={section.id ?? "note"} section={section} page={page.page} onOpen={onOpen} found={found} />;
  const grid = page.sections.find((section) => section.style === "deli-grid");
  const rest = page.sections.filter((section) => section !== grid);
  const half = grid ? Math.ceil(grid.items.length / 2) : 0;
  const column = (items: BookItem[], from: number) => (
    <ul className="pm-deli-col">
      {items.map((item, i) => (
        <DeliLine key={item.key} item={item} number={from + i + 1} onOpen={onOpen} found={found} />
      ))}
    </ul>
  );
  return (
    <div className="pm-body">
      {grid && (
        <section className="pm-section pm-deli-grid" data-section={grid.id}>
          <header className="pm-head">
            <h2>{grid.title}</h2>
            {grid.subtitle && <p>{grid.subtitle}</p>}
          </header>
          <div className="pm-deli-cols">
            {column(grid.items.slice(0, half), 0)}
            <Diamond vertical />
            {column(grid.items.slice(half), half)}
          </div>
        </section>
      )}
      <div className="pm-bottom">
        {rest.filter((section) => section.title).map(draw)}
        <Diamond />
        {rest.filter((section) => !section.title).map(draw)}
      </div>
    </div>
  );
}

export function PrintedPage({ page, onOpen, found }: { page: BookPage; onOpen: Open; found: string }) {
  const { sheetRef, fitRef } = useFit();
  const draw = (section: BookSection) => <Section key={section.id ?? "note"} section={section} page={page.page} onOpen={onOpen} found={found} />;
  const layout = LAYOUT[page.page];
  const pick = (ids: string[] = []) => ids.map((id) => page.sections.find((section) => section.id === id)).filter((section): section is BookSection => section !== undefined);
  const placed = new Set(layout ? [...(layout.top ?? []), ...layout.left, ...layout.right, ...(layout.bottom ?? [])] : []);
  // anything the layout does not name (a section added in the admin) goes under the columns
  const extra = page.sections.filter((section) => !placed.has(section.id ?? ""));
  return (
    <div className="pm-sheet" data-page={page.page} ref={sheetRef}>
      <div className="pm-fit" ref={fitRef}>
        {page.page === "deli" ? (
          <DeliBody page={page} onOpen={onOpen} found={found} />
        ) : (
          <div className="pm-body">
            {layout?.top && <div className="pm-top">{pick(layout.top).map(draw)}</div>}
            <div className="pm-columns">
              <div className="pm-col">{pick(layout?.left).map(draw)}</div>
              <div className="pm-col">{pick(layout?.right).map(draw)}</div>
            </div>
            {(layout?.bottom || extra.length > 0) && <div className="pm-bottom">{[...pick(layout?.bottom), ...extra].map(draw)}</div>}
          </div>
        )}
        <Foot page={page} />
      </div>
    </div>
  );
}

export function CoverPage({ mark }: { mark: ReactNode }) {
  return (
    <div className="pm-sheet pm-cover">
      {mark}
      <p className="pm-cover-place">Coffee House &amp; Bar</p>
      <p className="pm-cover-est">Est. 2026</p>
    </div>
  );
}

export function JourneyPage({ mark }: { mark: ReactNode }) {
  return (
    <div className="pm-sheet pm-journey">
      <h2>
        <span>The Journey of</span>
        {mark}
      </h2>
      {journey.paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      <p className="pm-journey-sign">{journey.signoff}</p>
    </div>
  );
}

export function BackPage({ mark }: { mark: ReactNode }) {
  return (
    <div className="pm-sheet pm-back">
      {mark}
      <p>
        {business.address.value.split(",")[0]} · {business.instagramHandle}
      </p>
    </div>
  );
}
