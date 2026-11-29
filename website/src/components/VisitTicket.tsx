"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { business, site } from "@/lib/content";
import { daysOf, openState } from "@/lib/hours";
import { Demo } from "@/components/Demo";

const noSubscription = () => () => {};

/** the clock, ticking once a minute (the status line follows it) */
function useNow() {
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);
  return hydrated ? now : null;
}

/**
 * The visit ticket: ivory card with a perforated top edge, the condensed type, a live line from
 * the hours ("OPEN NOW · until 5:00pm") with a tiny arch lamp, lit while open; today's row is
 * picked out; the demo phone and email are plain text with a small "demo" tag (no tel: or mailto:
 * while they are placeholders). At the bottom a tear-off stub along a dashed perforation is the
 * GET DIRECTIONS button. On hover it tilts a little and the wordmark catches the light.
 */
export function VisitTicket() {
  const now = useNow();
  const rows = business.hours.value;
  const state = now ? openState(rows, now) : null;
  return (
    <div className="vt" data-testid="visit-card">
      <div className="vt-main">
        <div className="vt-top">
          <span className="vt-brand">ŚOLE</span>
          <span className="label">{site.visit.title}</span>
        </div>
        <p className="vt-status" data-open={state?.open || undefined} data-testid="visit-status" aria-live="polite">
          <svg className="vt-lamp" viewBox="0 0 16 20" aria-hidden="true">
            <path d="M2 19V8a6 6 0 0 1 12 0v11" />
          </svg>
          {state ? <Demo demo={business.hours.demo}>{state.line}</Demo> : <span>&nbsp;</span>}
        </p>
        <dl className="vt-facts">
          <div>
            <dt className="caps">Address</dt>
            <dd data-testid="visit-address">
              <Demo demo={business.address.demo}>{business.address.value}</Demo>
            </dd>
          </div>
          <div>
            <dt className="caps">Hours</dt>
            <dd data-testid="visit-hours">
              {rows.map((row) => (
                <span key={row.days} className="vt-row" data-today={(state && daysOf(row.days).includes(state.today)) || undefined}>
                  <span>{row.days}</span>
                  <Demo demo={business.hours.demo}>
                    {row.open} – {row.close}
                  </Demo>
                </span>
              ))}
            </dd>
          </div>
          <div>
            <dt className="caps">Contact</dt>
            <dd>
              {/* no tel: or mailto: links while these are placeholders */}
              <span className="vt-row" data-testid="visit-phone">
                <span>Phone</span>
                <span>
                  <Demo demo={business.phone.demo}>{business.phone.value}</Demo>
                  {business.phone.demo && <i className="vt-demo">demo</i>}
                </span>
              </span>
              <span className="vt-row" data-testid="visit-email">
                <span>Email</span>
                <span>
                  <Demo demo={business.email.demo}>{business.email.value}</Demo>
                  {business.email.demo && <i className="vt-demo">demo</i>}
                </span>
              </span>
            </dd>
          </div>
        </dl>
        <p className="note vt-note">Sample address, hours and contact details: the real ones will replace them before launch.</p>
      </div>
      <a href={business.mapsUrl} target="_blank" rel="noreferrer" className="vt-stub" data-testid="visit-directions">
        Get directions<span className="sr-only"> (opens in a new tab)</span>
        <span className="vt-stub-arrow" aria-hidden="true">
          →
        </span>
      </a>
    </div>
  );
}
