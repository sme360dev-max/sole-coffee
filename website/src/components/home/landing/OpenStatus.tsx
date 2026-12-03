"use client";

import { useEffect, useState } from "react";
import { business } from "@/lib/content";
import { adelaideNow, openState, type OpenState } from "@/lib/hours";

/** "5:00pm" → "5PM" (or "5pm") */
const shortTime = (time: string, lower: boolean) => (lower ? time.replace(":00", "") : time.replace(":00", "").toUpperCase());

/** "Open now · until 5PM" / "Closed · opens 7AM" (or "opens tomorrow 7AM"), in Adelaide time */
export function statusText(state: OpenState, lower = false) {
  const short = (time: string) => shortTime(time, lower);
  if (state.open) return `Open now · until ${short(state.until ?? "")}`;
  const when = state.opens?.when ? `${state.opens.when} ` : "";
  return state.opens ? `Closed · opens ${when}${short(state.opens.time)}` : "Closed";
}

function useOpenState() {
  const [state, setState] = useState<OpenState | null>(null);
  useEffect(() => {
    const tick = () => setState(openState(business.hours.value, adelaideNow()));
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);
  return state;
}

/** The live open/closed status (the site's Adelaide-time logic), as a pill or a line. */
export function OpenStatus({ className, testId, lower = false }: { className?: string; testId?: string; /** "5pm" rather than "5PM" */ lower?: boolean }) {
  const state = useOpenState();
  return (
    <p className={className} data-open={state ? String(state.open) : undefined} data-testid={testId} aria-live="polite">
      <span data-mark="" aria-hidden="true" />
      <span>{state ? statusText(state, lower) : " "}</span>
    </p>
  );
}
