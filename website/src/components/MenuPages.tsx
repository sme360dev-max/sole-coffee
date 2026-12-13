import type { ReactNode } from "react";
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

function Name({ item, onOpen }: { item: BookItem; onOpen: Open }) {
  const { dish } = item;
  return (
    <h3 className="pm-name">
      {dish ? (
        <button type="button" onClick={() => onOpen(dish.id)} aria-haspopup="dialog" data-testid={`open-${dish.id}`}>
          {item.name}
        </button>
      ) : (
        item.name
      )}
      {item.icon === "paw" && <Paw />}
      {item.tags && <span className="pm-tags"> {item.tags.join(" ")}</span>}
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

function Section({ section, page, onOpen, found }: { section: BookSection; page: string; onOpen: Open; found: string }) {
  if (!section.title) return <p className="pm-note">{section.note}</p>;
  if (section.style === "boxed-sizes") {
    const [item] = section.items;
    return (
      <section className="pm-box pm-fries" data-item={item.key} data-found={found === item.key || undefined}>
        <h2>{section.title}</h2>
        <p>
          {Object.entries(item.sizes ?? {})
            .map(([size, price]) => `${size} $${price}`)
            .join(" | ")}
        </p>
      </section>
    );
  }
  const deli = section.style === "deli-grid";
  const Row = deli ? DeliLine : Line;
  const key = section.text ? `${page}-${section.id}` : undefined;
  const classes = ["pm-section", section.style?.startsWith("boxed") && "pm-box", section.compact && "pm-compact"].filter(Boolean).join(" ");
  return (
    <section className={classes} data-section={section.id} data-item={key} data-found={(key && found === key) || undefined}>
      <header className="pm-head">
        <h2>{section.title}</h2>
        {section.subtitle && <p>{section.subtitle}</p>}
      </header>
      {section.groups && <Wine section={section} found={found} />}
      {section.items.length > 0 && (
        <ul className={deli ? "pm-deli-grid" : "pm-list"}>
          {section.items.map((item, i) => (
            <Row key={item.key} item={item} number={section.numbered ? i + 1 : undefined} onOpen={onOpen} found={found} />
          ))}
        </ul>
      )}
      {section.text && <p className="pm-text">{section.text}</p>}
      {section.addons && <p className="pm-addons">{section.addons}</p>}
      {section.note && <p className="pm-desc">{section.note}</p>}
    </section>
  );
}

/** the sections that run across the whole page, outside its two columns */
const ACROSS = new Set(["breakfast/build-your-own", "bar/wine", "deli/deli", "deli/french-fries", "deli/"]);

export function PrintedPage({ page, onOpen, found }: { page: BookPage; onOpen: Open; found: string }) {
  const isAcross = (section: BookSection) => ACROSS.has(`${page.page}/${section.id ?? ""}`);
  const draw = (section: BookSection) => <Section key={section.id ?? "note"} section={section} page={page.page} onOpen={onOpen} found={found} />;
  const across = page.sections.filter(isAcross).map(draw);
  const columns = page.sections.filter((section) => !isAcross(section)).map(draw);
  return (
    <div className="pm-sheet" data-page={page.page}>
      <div className="pm-body">
        {page.page === "bar" && across}
        {columns.length > 0 && <div className="pm-columns">{columns}</div>}
        {page.page !== "bar" && across}
      </div>
      {(page.footnote || page.legend) && (
        <footer className="pm-foot">
          {page.legend && <p className="pm-legend">{legend}</p>}
          {page.footnote && <p className="pm-kitchen">{footnotes[page.footnote]}</p>}
        </footer>
      )}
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
