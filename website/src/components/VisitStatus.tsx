"use client";

import { useEffect, useState } from "react";
import { business } from "@/lib/content";
import { adelaideNow, openState } from "@/lib/hours";

/** the live open / closed line, in Adelaide time */
export function VisitStatus() {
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
  return (
    <p className="vsl-status" data-open={state?.open || undefined} data-testid="visit-status">
      {state ? state.line : " "}
    </p>
  );
}
