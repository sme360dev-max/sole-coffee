"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { Picture } from "@/components/Picture";
import { LivePrice } from "@/components/LivePrice";
import type { MenuTicket } from "@/lib/home-landing";
import s from "@/app/home-landing.module.css";
import { Doodle } from "./Doodles";
import { ArrowIcon, Star } from "./Star";

const TILTS = [-3, 2.2, -1.6, 2.8];
/** the ticket that gets the doodles and the HOUSE FAVOURITE badge (the Espresso Martini) */
const FAVOURITE = 0;

/** the drawn ✱ (as in Star), for inside an svg */
const STAR_RECTS = [0, 60, 120].map((a) => <rect key={a} x="-2.6" y="-11" width="5.2" height="22" rx="2.6" transform={`rotate(${a})`} />);

/**
 * A small round badge: HOUSE FAVOURITE ✱, twice round a yellow ring (each half of the ring holds
 * the words, then a drawn ✱ where the half ends). It turns slowly.
 */
function FavouriteBadge() {
  // the ring runs clockwise from the left (r 36); a ✱ sits at 46% and 96% of it, just outside
  const at = (t: number) => {
    const a = Math.PI + t * 2 * Math.PI;
    return `translate(${(50 + 40.5 * Math.cos(a)).toFixed(2)} ${(50 + 40.5 * Math.sin(a)).toFixed(2)}) scale(0.32)`;
  };
  return (
    <span className={s.favBadge} aria-hidden="true">
      <svg className={s.favRing} viewBox="0 0 100 100">
        <defs>
          <path id="fav-ring-path" d="M14 50a36 36 0 1 1 72 0a36 36 0 1 1-72 0" />
        </defs>
        <circle cx="50" cy="50" r="49" className={s.favDisc} />
        <circle cx="50" cy="50" r="29" className={s.favInner} />
        <text className={s.favText}>
          <textPath href="#fav-ring-path" startOffset="0%" textLength="94" lengthAdjust="spacingAndGlyphs">HOUSE FAVOURITE</textPath>
        </text>
        <text className={s.favText}>
          <textPath href="#fav-ring-path" startOffset="50%" textLength="94" lengthAdjust="spacingAndGlyphs">HOUSE FAVOURITE</textPath>
        </text>
        <g className={s.favMark} transform={at(0.462)}>{STAR_RECTS}</g>
        <g className={s.favMark} transform={at(0.962)}>{STAR_RECTS}</g>
      </svg>
      <Star className={s.favStar} />
    </span>
  );
}

/**
 * The four menu tickets. They are dealt from the middle when the row comes into view
 * (LandingMotion sets data-in on the row), and each one flips (rotateY) to show what it
 * goes well with. The front and the back are each a real button (aria-pressed); only
 * one ticket is turned at a time, and the face turned away is inert.
 */
export function MenuTickets({ tickets, tryThis }: { tickets: MenuTicket[]; tryThis: string }) {
  const [flipped, setFlipped] = useState<string | null>(null);
  const toggle = (id: string) => setFlipped((current) => (current === id ? null : id));

  return (
    <ul className={s.tickets} data-testid="menu-tickets" data-reveal="">
      {tickets.map((ticket, i) => {
        const turned = flipped === ticket.id;
        const favourite = i === FAVOURITE;
        return (
          <li key={ticket.id} className={s.ticket} style={{ "--tilt": `${TILTS[i]}deg`, "--i": i } as CSSProperties} data-flipped={turned || undefined} data-tilt="">
            {favourite && (
              <span className={s.tryNote} aria-hidden="true">
                <span className={s.tryText}>{tryThis}</span>
                <Doodle name="arrow" className={s.tryArrow} />
              </span>
            )}
            {favourite && <FavouriteBadge />}
            <div className={s.ticketInner}>
              <button
                type="button"
                className={`${s.ticketFace} ${s.ticketFront}`}
                aria-pressed={turned}
                aria-label={`${ticket.name}, ${ticket.price}: show what it goes well with`}
                onClick={() => toggle(ticket.id)}
                inert={turned}
                data-cursor="View"
              >
                <span className={s.ticketPaperWrap} aria-hidden="true">
                  <span className={s.ticketPaper} />
                </span>
                <span className={s.ticketPhoto}>
                  <Picture image={ticket.image} sizes="(max-width: 899px) 60vw, 20vw" alt="" />
                </span>
                <span className={s.ticketBody}>
                  <span className={s.ticketName}>{ticket.name}</span>
                  <span className={s.ticketDesc}>{ticket.description}</span>
                </span>
                <span className={s.ticketFoot}>
                  <span className={s.moneyWrap}>
                    {/* the admin's price in live mode, menu.json's in the demo */}
                    <LivePrice id={ticket.id} price={ticket.amount} className={s.price} />
                    {favourite && <Doodle name="circle" className={s.circleDoodle} />}
                  </span>
                  <span className={s.barcode} aria-hidden="true" />
                </span>
              </button>

              <div className={`${s.ticketFace} ${s.ticketBack}`} inert={!turned} data-testid="ticket-back">
                <span className={s.ticketPaperWrap} aria-hidden="true">
                  <span className={s.ticketPaper} />
                </span>
                <button
                  type="button"
                  className={s.ticketBackFlip}
                  aria-pressed={turned}
                  aria-label={`Turn the ${ticket.name} ticket back`}
                  onClick={() => toggle(ticket.id)}
                  data-cursor="View"
                />
                <span className={s.ticketBackBody}>
                  <Star className={s.ticketBackStar} />
                  <span className={s.ticketBackTitle}>Goes well with</span>
                  <span className={s.ticketPairing}>{ticket.pairing.name}</span>
                  <span className={s.ticketDesc}>{ticket.pairing.description}</span>
                  <Link href="/menu/" className={s.ticketMenuLink} data-cursor="View">
                    View in menu <ArrowIcon className={s.pillArrow} />
                  </Link>
                </span>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
