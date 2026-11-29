/**
 * Open or closed, from the hours in business.json ("Monday – Friday", "7:00am" – "5:00pm").
 * Pure functions, so the time can be given (tests) or taken from the browser's clock.
 */
export type HoursRow = { days: string; open: string; close: string };

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** "Monday – Friday" → [1, 2, 3, 4, 5]; "Saturday – Sunday" → [6, 0]; "Monday" → [1] */
export function daysOf(label: string): number[] {
  const [from, to = from] = label
    .toLowerCase()
    .split(/\s*[–-]\s*/)
    .map((day) => DAYS.indexOf(day.trim()));
  if (from < 0 || to < 0) return [];
  const out: number[] = [];
  for (let d = from; ; d = (d + 1) % 7) {
    out.push(d);
    if (d === to) break;
  }
  return out;
}

/** "7:00am" → 420 (minutes after midnight) */
export function minutesOf(time: string): number {
  const match = /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(time.trim());
  if (!match) return NaN;
  const hour = Number(match[1]) % 12;
  return (match[3].toLowerCase() === "pm" ? hour + 12 : hour) * 60 + Number(match[2]);
}

/** the row that covers a weekday, if any */
export function rowFor(rows: HoursRow[], weekday: number): HoursRow | undefined {
  return rows.find((row) => daysOf(row.days).includes(weekday));
}

export type OpenState = {
  open: boolean;
  line: string;
  today: number;
  /** while open: the closing time */
  until?: string;
  /** while closed: the next opening time, and when ("" today, "tomorrow", or a weekday) */
  opens?: { time: string; when: string };
};

/** "Open now · until 5:00pm", or "Closed now · opens 7:00am" (today, later) / "Closed now · opens tomorrow 7:00am" */
export function openState(rows: HoursRow[], now: Date): OpenState {
  const today = now.getDay();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const row = rowFor(rows, today);
  if (row && minutes >= minutesOf(row.open) && minutes < minutesOf(row.close)) return { open: true, line: `Open now · until ${row.close}`, today, until: row.close };
  if (row && minutes < minutesOf(row.open)) return { open: false, line: `Closed now · opens ${row.open}`, today, opens: { time: row.open, when: "" } };
  for (let ahead = 1; ahead <= 7; ahead++) {
    const day = (today + ahead) % 7;
    const next = rowFor(rows, day);
    if (next) {
      const when = ahead === 1 ? "tomorrow" : DAYS[day][0].toUpperCase() + DAYS[day].slice(1);
      return { open: false, line: `Closed now · opens ${when} ${next.open}`, today, opens: { time: next.open, when } };
    }
  }
  return { open: false, line: "Closed now", today };
}

/** the time now in Adelaide (the café's clock), whatever the visitor's own time zone */
export function adelaideNow(now: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Adelaide", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return new Date(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
}
