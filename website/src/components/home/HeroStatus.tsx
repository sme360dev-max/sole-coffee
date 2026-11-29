"use client";

import { useEffect, useState } from "react";
import { business, site } from "@/lib/content";
import { adelaideNow, openState } from "@/lib/hours";

/** Under the hero's buttons: open or closed now, in Adelaide time (the footer's logic), and where. */
export function HeroStatus() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(adelaideNow());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);
  const state = now ? openState(business.hours.value, now) : null;
  const c = site.clip;
  return (
    <p className="clip-status" data-open={state?.open || undefined} data-testid="hero-status">
      {state && (
        <>
          <span className="clip-status-dot" aria-hidden="true" />
          {state.open ? `${c.openNow} · ${site.visit.title}` : c.closedOpens.replace("{time}", state.opens?.time ?? "")}
        </>
      )}
    </p>
  );
}
