"use client";

import { type InputHTMLAttributes, type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";

/*
 * The pieces of the reservation card (/book): lines written on an ivory card
 * in gold ink, the picker tray for days and times, and the sealed letter the
 * card folds into once a request is made.
 */

export const noSubscription = () => () => {};
const reducedMotion = {
  subscribe: (listener: () => void) => {
    const list = window.matchMedia("(prefers-reduced-motion: reduce)");
    list.addEventListener("change", listener);
    return () => list.removeEventListener("change", listener);
  },
  get: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
};
export const useReducedMotion = () => useSyncExternalStore(reducedMotion.subscribe, reducedMotion.get, () => false);

export function FieldError({ id, message, field }: { id: string; message?: string; field: string }) {
  if (!message) return null;
  return (
    <p id={id} className="rv-error" data-testid={`error-${field}`}>
      {message}
    </p>
  );
}

type InkProps = {
  id: string;
  field: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  wide?: boolean;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "value" | "onChange">;

/**
 * A line on the card. While you type, the words are pencil-grey; when you
 * leave the line they are written over in gold ink, left to right (~300ms).
 */
export function InkField({ id, field, label, hint, value, onChange, error, wide, placeholder, ...rest }: InkProps) {
  const [inked, setInked] = useState(0);
  const errorId = `${id}-error`;
  return (
    <div className={`rv-line ${wide ? "rv-line--wide" : ""}`.trim()} data-invalid={error ? true : undefined}>
      <label htmlFor={id} className="rv-label">
        {label}
        {hint && <span> {hint}</span>}
      </label>
      <span className="rv-write">
        <input
          id={id}
          data-field={field}
          value={value}
          placeholder={placeholder ?? " "}
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => value.trim() && setInked((n) => n + 1)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          {...rest}
        />
        <span key={inked} className="rv-ink rv-ink--over" aria-hidden="true" data-reveal={inked > 0 || undefined}>
          {value}
        </span>
      </span>
      <FieldError id={errorId} message={error} field={field} />
    </div>
  );
}

/** A choice on the card, as a plain select written in ink. */
export function SelectLine({
  id,
  field,
  label,
  value,
  onChange,
  options,
  testId,
  wide,
}: {
  id: string;
  field: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<[string, string]>;
  testId: string;
  wide?: boolean;
}) {
  return (
    <div className={`rv-line ${wide ? "rv-line--wide" : ""}`.trim()}>
      <label htmlFor={id} className="rv-label">
        {label}
      </label>
      <span className="rv-select">
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)} data-field={field} data-testid={testId}>
          {options.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </span>
    </div>
  );
}

/** The heading at the top of each face of the card. */
export function CardHead({ label, title, sub }: { label: string; title: string; sub: string }) {
  return (
    <header className="rv-head">
      <p className="caps caps--gold">{label}</p>
      <h1 className="rv-title">{title}</h1>
      <p className="rv-sub">{sub}</p>
      <span className="diamond-rule" aria-hidden="true">
        <i />
      </span>
    </header>
  );
}

/**
 * Once a request is made, a ticket prints out (it unrolls from the top, 900ms):
 * what was asked for, in the order-docket style, then the message below it.
 */
export function SealedLetter({
  label,
  lines,
  flap,
  message,
  testId,
  children,
}: {
  label: string;
  /** what was asked for */
  lines: string[];
  /** the details under it */
  flap: string[];
  message: string;
  testId: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // the form is shorter now: bring the ticket into view if it has gone above the screen
  useEffect(() => {
    const top = ref.current?.getBoundingClientRect().top ?? 0;
    if (top < 80) window.scrollTo({ top: Math.max(0, top + window.scrollY - 96), behavior: reducedMotion.get() ? "auto" : "smooth" });
  }, []);
  return (
    <div ref={ref} className="tk" role="status" data-testid={testId}>
      <div className="tk-ticket" data-testid="ticket-card">
        <div className="tk-top">
          <span className="tk-brand">ŚOLE</span>
          <span className="tk-label">{label}</span>
        </div>
        {lines.map((line) => (
          <p key={line} className="tk-line">
            {line}
          </p>
        ))}
        {flap.map((line) => (
          <p key={line} className="tk-line tk-line--small">
            {line}
          </p>
        ))}
        <p className="tk-message" data-testid="sealed-message">
          {message}
        </p>
      </div>
      <div className="tk-after">{children}</div>
    </div>
  );
}
