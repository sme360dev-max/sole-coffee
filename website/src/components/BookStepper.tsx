"use client";

import { type FormEvent, type InputHTMLAttributes, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { type BookingField, type BookingInput, MAX_NOTES, bookingDays, bookingIcs, formatTime, shortDate, slotGroups, toIsoDate, validateBooking } from "@/lib/booking";
import {
  CATERING_PEOPLE,
  type EnquiryField,
  type EnquiryInput,
  FUNCTION_GUESTS,
  enquirySummary,
  formatPP,
  occasions,
  packages,
  platters,
  plattersFor,
  validateEnquiry,
} from "@/lib/functions";
import { business, site } from "@/lib/content";
import { type BookKind, LIMITS, carry, switchKind } from "@/lib/bookCarry";
import { type SavedBooking, type SavedEnquiry, bookings } from "@/lib/store";
import { live } from "@/lib/api";
import { firstName } from "@/lib/auth";
import { IconMinus, IconPlus } from "@/components/Icons";
import { CardHead, SealedLetter, SelectLine, noSubscription } from "@/components/Reservation";
import { Button } from "@/components/Button";

const HEAD: Record<BookKind, [string, string, string]> = {
  table: ["Book a table", site.book.table, "Brunch, a long lunch or a spritz. We’ll call you to confirm."],
  function: ["Functions", site.book.function, "Birthdays, showers, long lunches. We’ll call you with a quote."],
  catering: ["Catering", site.book.catering, "Pick-up or delivery, from the deli. We’ll call you with a quote."],
};
const QUESTIONS = ["How many?", "When?", "Who’s coming?", "Confirm"] as const;
type Step = 0 | 1 | 2 | 3;
type Field = BookingField | EnquiryField;
/** which question each field belongs to: a problem found on submit takes you back there */
const STEP_OF: Partial<Record<Field, Step>> = { guests: 0, people: 0, occasion: 0, date: 1, time: 1, name: 2, phone: 2, email: 2, notes: 2, package: 3, platters: 3 };
const STEP_FIELDS: Field[][] = [["guests", "people", "occasion"], ["date", "time"], ["name", "phone", "email", "notes"], ["package", "platters"]];

const weekday = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-AU", { weekday: "short" });
const weekdayLong = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-AU", { weekday: "long" });
const dayOfMonth = (iso: string) => Number(iso.slice(8, 10));
const monthShort = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-AU", { month: "short" });

/** A plain underlined field. */
function Line({ id, field, label, hint, value, onChange, error, ...rest }: { id: string; field: string; label: string; hint?: string; value: string; onChange: (value: string) => void; error?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "value" | "onChange">) {
  return (
    <div className="bks-line" data-invalid={error ? true : undefined}>
      <label className="field" htmlFor={id}>
        <span>
          {label}
          {hint && <i> {hint}</i>}
        </span>
      </label>
      <span className="field field-line">
        <input id={id} data-field={field} value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} {...rest} />
      </span>
      {error && (
        <p id={`${id}-error`} className="field-error" data-testid={`error-${field}`}>
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Book, one question at a time: HOW MANY? (a huge number that flips like a counter), WHEN? (the
 * next seven days as tall cards, then the times), WHO'S COMING? (name, phone, a note) and CONFIRM
 * (one line, and for a function the package, for catering the platters). Four thin bars show
 * where you are; Back, and Enter to go on. The limits (Table 1–8, Function 9–40, Catering 10+),
 * the carry-over between the tabs, the validation and the saving are as before; each answer is
 * also reflected by the cup crew beside it (lib/bookCarry → CupCrew).
 */
export function BookStepper({ kind }: { kind: BookKind }) {
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  const range = kind === "table" ? { min: LIMITS.table.min, max: LIMITS.table.max } : kind === "function" ? FUNCTION_GUESTS : CATERING_PEOPLE;
  const start = carry.get();
  const [step, setStep] = useState<Step>(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [count, setCountState] = useState(() => Math.max(range.min, Math.min(range.max, start.guests)));
  const [countDir, setCountDir] = useState<1 | -1>(1);
  /** one past the top: Table at 9 ("that's a function"), Function past 40 ("talk to us") */
  const [over, setOver] = useState(false);
  const [date, setDate] = useState(start.date);
  const [time, setTime] = useState(start.time);
  const [name, setName] = useState(start.name);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [occasion, setOccasionState] = useState(occasions[0]);
  const [packageId, setPackageId] = useState(packages.some((p) => p.id === "brunch-table") ? "brunch-table" : packages[0].id);
  const [method, setMethodState] = useState<"pick-up" | "delivery">("pick-up");
  const [counts, setCounts] = useState<Record<string, number>>({ [platters[0].id]: 2 });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [confirmed, setConfirmed] = useState<SavedBooking | null>(null);
  const [sent, setSent] = useState<SavedEnquiry | null>(null);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState("");

  // the object follows this tab from the moment it opens, with nothing written on it yet
  useEffect(() => {
    carry.set(kind === "function" ? { guests: count, occasion, answered: 0, done: false } : kind === "catering" ? { guests: count, method, occasion: "", answered: 0, done: false } : { guests: count, answered: 0, done: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setCount = (next: number) => {
    setCountDir(next >= count ? 1 : -1);
    setCountState(next);
    carry.set({ guests: next });
  };
  const stepCount = (delta: number) => {
    if (delta > 0 && count >= range.max && kind !== "catering") {
      setOver(true);
      return;
    }
    setOver(false);
    setCount(Math.max(range.min, Math.min(range.max, count + delta)));
  };
  const setOccasion = (value: string) => {
    setOccasionState(value);
    carry.set({ occasion: value });
  };
  const setMethod = (value: "pick-up" | "delivery") => {
    setMethodState(value);
    carry.set({ method: value });
  };
  const chooseDate = (iso: string) => {
    setDate(iso);
    carry.set({ date: iso });
    const free = slotGroups(iso).some((g) => g.slots.some((s) => s.time === time && !s.disabled));
    if (!free) {
      setTime("");
      carry.set({ time: "" });
    }
  };
  const chooseTime = (value: string) => {
    setTime(value);
    carry.set({ time: value });
  };
  const changeName = (value: string) => {
    setName(value);
    carry.set({ name: value });
  };

  const bookingInput = (): BookingInput => ({ name, phone, email, date, time, guests: String(count), notes });
  const enquiryInput = (): EnquiryInput =>
    kind === "function"
      ? { kind, people: count, date, time, phone, email, notes, occasion, packageId }
      : { kind: "catering", people: count, date, time, phone, email, notes, method, platters: counts };
  const isPast = (iso: string) => iso < toIsoDate(new Date());
  const validate = (): Partial<Record<Field, string>> => {
    if (kind === "table") {
      const result = validateBooking(bookingInput());
      return result.ok ? {} : result.errors;
    }
    const found: Partial<Record<Field, string>> = { ...validateEnquiry(enquiryInput(), isPast) };
    if (name.trim().length < 2) found.name = "Please tell us your name.";
    return found;
  };
  const focus = (field: Field) => window.setTimeout(() => formRef.current?.querySelector<HTMLElement>(`[data-field="${field}"]`)?.focus(), 30);
  const go = (next: Step) => {
    setDir(next > step ? 1 : -1);
    setStep(next);
    setErrors({});
    carry.set({ answered: Math.max(carry.get().answered, next) });
  };

  /** the server found a problem the form didn't: back to that question, with its message */
  const serverErrors = (error: string, errors: Record<string, string>) => {
    const fields = (Object.keys(errors) as Field[]).filter((field) => field in STEP_OF);
    if (fields.length === 0) {
      setFailed(error);
      return;
    }
    const first = fields.sort((a, b) => (STEP_OF[a] ?? 3) - (STEP_OF[b] ?? 3))[0];
    const back = STEP_OF[first] ?? 3;
    setDir(-1);
    setStep(back);
    setErrors(Object.fromEntries(fields.filter((field) => STEP_FIELDS[back].includes(field)).map((field) => [field, errors[field]])));
    focus(first);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    const found = validate();
    if (step < 3) {
      // this question only
      const here = STEP_FIELDS[step].filter((field) => found[field]);
      if (step === 0 && over) return;
      if (here.length) {
        setErrors(Object.fromEntries(here.map((field) => [field, found[field]])));
        focus(here[0]);
        return;
      }
      go((step + 1) as Step);
      return;
    }
    const first = (Object.keys(found) as Field[]).sort((a, b) => (STEP_OF[a] ?? 3) - (STEP_OF[b] ?? 3))[0];
    if (first) {
      const back = STEP_OF[first] ?? 3;
      setDir(-1);
      setStep(back);
      setErrors(Object.fromEntries(STEP_FIELDS[back].filter((field) => found[field]).map((field) => [field, found[field]])));
      focus(first);
      return;
    }
    setFailed("");
    if (kind === "table") {
      const result = validateBooking(bookingInput());
      if (!result.ok) return;
      setSending(true);
      const res = await bookings.saveBooking(result.booking);
      setSending(false);
      if (!res.ok) return serverErrors(res.error, res.errors);
      setConfirmed(res.saved);
    } else {
      const data = enquiryInput();
      const details: Record<string, string | number> =
        kind === "function"
          ? { name: name.trim(), occasion, package: packages.find((p) => p.id === packageId)?.name ?? packageId }
          : { name: name.trim(), method, ...Object.fromEntries(Object.entries(counts).filter(([, n]) => n > 0).map(([id, n]) => [platters.find((p) => p.id === id)?.name ?? id, n])) };
      setSending(true);
      const res = await bookings.saveEnquiry({ kind, summary: enquirySummary(data), people: count, date, time, phone: phone.trim(), email: email.trim(), notes: notes.trim(), details });
      setSending(false);
      if (!res.ok) return serverErrors(res.error, res.errors);
      setSent(res.saved);
    }
    carry.set({ answered: 3, done: true });
    carry.lift();
  };

  const again = () => {
    setConfirmed(null);
    setSent(null);
    setStep(0);
    carry.set({ answered: 0, done: false });
  };

  if (confirmed) {
    const ics = bookingIcs(confirmed, confirmed.reference, { name: business.fullName, address: `${business.address.value}${business.address.demo ? " (sample address)" : ""}`, phone: "" });
    const party = confirmed.guests === 1 ? "1 guest" : `${confirmed.guests} guests`;
    return (
      <SealedLetter label="Table reservation" lines={[confirmed.name, party, `${shortDate(confirmed.date)} · ${formatTime(confirmed.time)}`]} flap={[confirmed.phone, confirmed.notes].filter(Boolean)} message={site.book.requested} testId="booking-confirmation">
        <p className="rv-received">
          A table for {party} on {shortDate(confirmed.date)} at {formatTime(confirmed.time)}, under the name {confirmed.name}. Request received, {confirmed.name.split(" ")[0]}. We&rsquo;ll call you on{" "}
          <span className="tabular-nums">{confirmed.phone}</span>.
        </p>
        <div className="rv-actions">
          <Button variant="secondary" onClick={again} data-testid="booking-change">
            Change details
          </Button>
          <Button external variant="secondary" href={`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`} download="sole-table.ics" data-testid="booking-ics">
            Add to calendar (.ics)
          </Button>
        </div>
        <p className="note rv-demo">
          {live ? `Sent to the café. Reference ${confirmed.reference}.` : `Demo only: this request stayed in your browser and was not sent to the café. Reference ${confirmed.reference}.`}
        </p>
      </SealedLetter>
    );
  }
  if (sent) {
    return (
      <SealedLetter label={kind === "function" ? "Function enquiry" : "Catering enquiry"} lines={[sent.summary, `${shortDate(sent.date)} · ${formatTime(sent.time)}`]} flap={[sent.phone, sent.notes].filter(Boolean)} message={site.book.quoted} testId="enquiry-sent">
        <p className="rv-received">
          {sent.summary}, {shortDate(sent.date)} at {formatTime(sent.time)}. We&rsquo;ll call you on <span className="tabular-nums">{sent.phone}</span>.
        </p>
        <div className="rv-actions">
          <Button variant="secondary" onClick={again} data-testid="enquiry-again">
            Change details
          </Button>
        </div>
        <p className="note rv-demo">
          {live
            ? `Sent to the café. Reference ${sent.reference}.`
            : `Demo only: this request stayed in your browser and was not sent to the café. Reference ${sent.reference}. It’s listed under My bookings.`}
        </p>
      </SealedLetter>
    );
  }

  const days = hydrated ? bookingDays(new Date(), 7) : [];
  const groups = hydrated && date ? slotGroups(date) : [];
  const unit = kind === "catering" ? "people" : count === 1 ? "guest" : "guests";
  const pkg = packages.find((p) => p.id === packageId) ?? packages[0];
  const needed = plattersFor(count);
  const platterTotal = Object.values(counts).reduce((a, b) => a + b, 0);
  const countTestIds = kind === "table" ? { minus: "guests-minus", plus: "guests-plus", value: "guests-value" } : { minus: "people-minus", plus: "people-plus", value: "people-value" };
  const summary =
    kind === "table"
      ? `A table for ${count} ${unit} on ${date ? shortDate(date) : "…"} at ${time ? formatTime(time) : "…"}, under the name ${name.trim() || "…"}.`
      : `${enquirySummary(enquiryInput())}, ${date ? shortDate(date) : "…"} at ${time ? formatTime(time) : "…"}, for ${name.trim() || "…"}.`;

  return (
    <form
      ref={formRef}
      className="bks"
      onSubmit={(event) => void submit(event)}
      onKeyDown={(event) => {
        // Enter goes on from anywhere in the question (Space still presses a button); on a day or a time it chooses it
        const target = event.target as HTMLElement;
        if (event.key !== "Enter" || target.matches("textarea, [data-day], [data-slot], a")) return;
        if (target.matches("button")) {
          event.preventDefault();
          formRef.current?.requestSubmit();
        }
      }}
      noValidate data-testid={`${kind === "table" ? "booking" : kind}-form`} data-ready={hydrated || undefined} data-step={step}>
      <CardHead label={HEAD[kind][0]} title={HEAD[kind][1]} sub={HEAD[kind][2]} />
      <ol className="bks-bars" aria-label={`Question ${step + 1} of 4`} data-testid="book-progress">
        {QUESTIONS.map((q, i) => (
          <li key={q} data-done={i < step || undefined} data-now={i === step || undefined}>
            <span className="sr-only">{q}</span>
          </li>
        ))}
      </ol>

      <div key={step} className="bks-step" role="group" aria-labelledby={`${uid}-q`} data-dir={dir} data-testid={`book-step-${step + 1}`}>
        <h2 id={`${uid}-q`} className="bks-q cond">
          {QUESTIONS[step]}
        </h2>

        {step === 0 && (
          <>
            <div className="bks-count" role="group" aria-label={kind === "catering" ? "People" : "Guests"}>
              <button type="button" className="bks-pm" onClick={() => stepCount(-1)} disabled={count <= range.min && !over} aria-label="One fewer" data-testid={countTestIds.minus}>
                <IconMinus size={22} />
              </button>
              <output className="bks-num" aria-live="polite" data-testid={countTestIds.value} data-field={kind === "table" ? "guests" : "people"}>
                <span key={over ? "over" : count} className="bks-digits cond" data-dir={over ? 1 : countDir}>
                  {over && kind === "table" ? range.max + 1 : count}
                </span>
                <span className="sr-only"> </span>
                <span className="bks-unit">{unit}</span>
              </output>
              <button type="button" className="bks-pm" onClick={() => stepCount(1)} disabled={over} aria-label="One more" data-testid={countTestIds.plus}>
                <IconPlus size={22} />
              </button>
            </div>
            {over && kind === "table" && (
              <p className="bks-calm" data-testid="table-suggest">
                Nine or more? That&rsquo;s a function.{" "}
                <Button variant="secondary" className="bks-switch" onClick={() => {
                    carry.set({ guests: range.max + 1 });
                    switchKind("function");
                  }}
                  data-testid="switch-function"
                >
                  Switch to Function
                </Button>
              </p>
            )}
            {over && kind === "function" && (
              <p className="bks-calm" data-testid="talk-to-us">
                More than {range.max}? Let&rsquo;s talk it through:{" "}
                <a href={business.instagramUrl} target="_blank" rel="noreferrer" className="text-link">
                  message us on Instagram<span className="sr-only"> (opens in a new tab)</span>
                </a>
                .
              </p>
            )}
            {kind === "function" && <SelectLine id={`${uid}-occasion`} field="occasion" label="Occasion" value={occasion} onChange={setOccasion} options={occasions.map((o) => [o, o])} testId="token-occasion" />}
            {kind === "catering" && (
              <div className="bks-method">
                <span className="rv-label" id={`${uid}-method`}>
                  Pick-up or delivery
                </span>
                <span className="rv-toggle" role="radiogroup" aria-labelledby={`${uid}-method`} data-testid="token-method">
                  {(["pick-up", "delivery"] as const).map((m) => (
                    <button key={m} type="button" role="radio" aria-checked={method === m} onClick={() => setMethod(m)} data-method={m}>
                      {m === "pick-up" ? "Pick-up" : "Delivery"}
                    </button>
                  ))}
                </span>
              </div>
            )}
          </>
        )}

        {step === 1 && (
          <>
            <ul className="bks-days" aria-label="Day" data-testid="day-chips" data-field="date" tabIndex={-1}>
              {days.map((day) => (
                <li key={day.iso}>
                  <button type="button" className="bks-day" aria-pressed={date === day.iso} disabled={day.disabled} onClick={() => chooseDate(day.iso)} data-day={day.iso}>
                    <span className="bks-day-wd">{weekday(day.iso)}</span>
                    <span className="bks-day-n cond">{dayOfMonth(day.iso)}</span>
                    <span className="bks-day-m">{monthShort(day.iso)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {errors.date && (
              <p className="field-error" data-testid="error-date">
                {errors.date}
              </p>
            )}
            <div className="bks-times" data-field="time" tabIndex={-1} data-testid="token-time" data-value={time ? formatTime(time) : ""}>
              {date ? (
                groups.map((group) => (
                  <div key={group.label} className="bks-slot-group">
                    <p className="bks-slot-label">{group.label}</p>
                    <ul className="bks-chips" data-testid={`slots-${group.label.toLowerCase()}`}>
                      {group.slots.map((slot) => (
                        <li key={slot.time}>
                          <button type="button" className="bks-chip" aria-pressed={time === slot.time} disabled={slot.disabled} onClick={() => chooseTime(slot.time)} data-slot={slot.time}>
                            {slot.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              ) : (
                <p className="bks-hint">Choose a day, then a time.</p>
              )}
            </div>
            {errors.time && (
              <p className="field-error" data-testid="error-time">
                {errors.time}
              </p>
            )}
          </>
        )}

        {step === 2 && (
          <div className="bks-lines">
            <Line id={`${uid}-name`} field="name" label="Name" value={name} onChange={changeName} error={errors.name} autoComplete="name" data-testid="token-name" />
            <Line id={`${uid}-phone`} field="phone" label="Phone" value={phone} onChange={setPhone} error={errors.phone} type="tel" inputMode="tel" autoComplete="tel" />
            <Line id={`${uid}-email`} field="email" label="Email" hint="(optional)" value={email} onChange={setEmail} error={errors.email} type="email" autoComplete="email" />
            <Line id={`${uid}-notes`} field="notes" label={kind === "table" ? "Anything we should know?" : "Notes"} hint={kind === "table" ? "(optional)" : "(dietaries, budget)"} value={notes} onChange={setNotes} error={errors.notes} maxLength={kind === "table" ? MAX_NOTES : 600} />
          </div>
        )}

        {step === 3 && (
          <>
            <p className="bks-summary" data-testid="book-summary">
              {summary}
            </p>
            {kind === "function" && (
              <>
                <SelectLine id={`${uid}-package`} field="package" label="Package" value={packageId} onChange={setPackageId} options={packages.map((p) => [p.id, p.name])} testId="token-package" wide />
                <div className="rv-list" data-testid="package-detail">
                  <p className="rv-list-name">
                    {pkg.name} <span className="rv-price">{formatPP(pkg.perPerson)}</span>
                  </p>
                  <p className="rv-list-line">{pkg.line}</p>
                  <ul className="rv-courses">
                    {pkg.courses.map((course) => (
                      <li key={course.label}>
                        <b>{course.label}:</b> {course.choices.map((c) => c.name).join(", ")}
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="note">Demo pricing, from the sample menu prices; your quote may differ.</p>
              </>
            )}
            {kind === "catering" && (
              <>
                <div className="rv-list" data-testid="platter-list">
                  <ul>
                    {platters.map((platter) => (
                      <li key={platter.id} className="rv-platter">
                        <span>
                          <span className="rv-list-name">
                            {platter.name} <span className="rv-price">{formatPP(platter.perPerson)}</span>
                          </span>
                          <span className="rv-list-line">
                            {platter.line} Serves {platter.serves}.
                          </span>
                        </span>
                        <span className="qty" role="group" aria-label={`${platter.name} platters`}>
                          <button type="button" onClick={() => setCounts((c) => ({ ...c, [platter.id]: Math.max(0, (c[platter.id] ?? 0) - 1) }))} disabled={!counts[platter.id]} aria-label={`One fewer ${platter.name} platter`} data-testid={`platter-minus-${platter.id}`}>
                            <IconMinus size={14} />
                          </button>
                          <span className="price" data-testid={`platter-qty-${platter.id}`}>
                            {counts[platter.id] ?? 0}
                          </span>
                          <button
                            type="button"
                            onClick={() => setCounts((c) => ({ ...c, [platter.id]: Math.min(20, (c[platter.id] ?? 0) + 1) }))}
                            aria-label={`One more ${platter.name} platter`}
                            data-field={platter.id === platters[0].id ? "platters" : undefined}
                            data-testid={`platter-plus-${platter.id}`}
                          >
                            <IconPlus size={14} />
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="rv-list-note" data-testid="platter-note">
                    {platterTotal} {platterTotal === 1 ? "platter" : "platters"} chosen; about {needed} {needed === 1 ? "feeds" : "feed"} {count} people.
                  </p>
                  {errors.platters && (
                    <p className="field-error" data-testid="error-platters">
                      {errors.platters}
                    </p>
                  )}
                </div>
                <p className="note">Demo pricing, from the sample menu prices; your quote may differ.</p>
              </>
            )}
          </>
        )}
      </div>

      <div className="bks-nav">
        {step > 0 && (
          <Button variant="secondary" className="bks-back" onClick={() => go((step - 1) as Step)} data-testid="book-back">
            Back
          </Button>
        )}
        {step < 3 ? (
          <Button className="bks-next" hint="↵ Enter" type="submit" disabled={step === 0 && over} data-testid="book-next">
            Continue
          </Button>
        ) : (
          <Button className="bks-next" type="submit" disabled={sending} data-testid={kind === "table" ? "booking-submit" : "enquiry-submit"}>
            {sending ? "Sending…" : kind === "table" ? "Request this table" : "Request a quote"}
          </Button>
        )}
      </div>
      {failed && (
        <p className="field-error bks-failed" role="alert" data-testid="book-error">
          {failed}
        </p>
      )}
      <p className="note bks-demo">{live ? "Sent straight to the café. We’ll call you to confirm." : "Demo form: nothing is sent."}</p>
    </form>
  );
}

/** "See you Saturday, Ada." */
export const seeYou = (date: string, name: string) => `See you ${weekdayLong(date)}, ${firstName(name.trim())}.`;
