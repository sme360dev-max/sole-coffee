"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { site } from "@/lib/content";
import { auth, firstName, useSession } from "@/lib/auth";
import { societyActions, useSocietyCard } from "@/lib/store";
import { live } from "@/lib/api";
import { tierFor, tierInfo } from "@/lib/society";
import { noSubscription, useReducedMotion } from "@/components/Reservation";
import { Invitation, letterName, monogram, welcomeName } from "@/components/Invitation";
import { Button } from "@/components/Button";
import { useT } from "@/lib/i18n";

type Mode = "login" | "signup";
type Field = "name" | "email" | "password";
type Errors = Partial<Record<Field | "form", string>>;
/** what the invitation is doing: waiting, shaking after a mistake, or opening */
type CupState = "rest" | "error" | "success";

/** success: the seal cracks (0–0.5s), the flap opens (0.3–0.9s), the card slides up (0.8–1.4s), then on ~1.2s later */
const DONE_MS = 2600;

/**
 * Sign in / Create account: a wax-sealed invitation to the Society. A big envelope under the
 * spotlight, its seal pressed with two initials from the email (never the email itself, never
 * anything of the password); the form beside it. The seal warms while the password is typed. A
 * mistake shakes the envelope, with a plain message under the field. Success cracks the seal,
 * opens the flap and slides the member card out in the tier's colours, then goes on to /society
 * (or ?next=). The inputs are real (labels, keyboard, password managers); all auth goes through
 * lib/auth.
 */
export function AuthForm({ mode: initialMode }: { mode: Mode }) {
  const uid = useId();
  const router = useRouter();
  const session = useSession();
  const card = useSocietyCard();
  const reduced = useReducedMotion();
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  // the card's tier, from the Society card on this browser (as on /society)
  const tier = hydrated ? tierFor(card.visits) : "member";
  const [mode, setMode] = useState<Mode>(initialMode);
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<CupState>("rest");
  const [attempt, setAttempt] = useState(0);
  const [warm, setWarm] = useState(false);
  // the letter comes out on the first focus of the form (or a tab switch); with reduced motion it is simply out
  const [letterOut, setLetterOut] = useState(false);
  const letter = letterOut || reduced;
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const switchMode = (next: Mode) => {
    setMode(next);
    setLetterOut(true);
    setErrors({});
    setState("rest");
    window.history.replaceState(null, "", next === "signup" ? "/signup/" : "/login/");
  };

  const validate = (): Errors => {
    const next: Errors = {};
    if (mode === "signup" && values.name.trim().length < 2) next.name = "Please tell us your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) next.email = "Enter a valid email address.";
    if (values.password.length < 8) next.password = "Use at least 8 characters.";
    return next;
  };

  const fail = (found: Errors) => {
    setErrors(found);
    setState("error");
    setAttempt((n) => n + 1);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validate();
    if (Object.keys(found).length > 0) return fail(found);
    setBusy(true);
    const result = mode === "signup" ? await auth.signUp(values.name, values.email, values.password) : await auth.signIn(values.email, values.password);
    setBusy(false);
    if (!result.ok) return fail({ form: result.error });
    setErrors({});
    // a new member's first stamp is on us (live: the server adds it when the account is made)
    const first = mode === "signup" && card.stamps === 0;
    if (first) societyActions.stamp("Welcome");
    const next = new URLSearchParams(window.location.search).get("next");
    const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/society/";
    setState("success");
    // on a phone the envelope is above the form: bring it into view to watch it open
    document.querySelector("[data-testid=invitation]")?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    // reduced motion: the card is simply out, then on
    timers.current.push(window.setTimeout(() => router.push(target), reduced ? 1200 : DONE_MS));
  };

  // what the letter says: "Dear {name}," then the line, or "You're invited, {name}."; the name is only what comes before the @
  const who = mode === "signup" ? values.name.trim().split(/\s+/)[0] || letterName(values.email) : letterName(values.email);
  // the letter is written glyph by glyph, so its words are put in the chosen language first
  const t = useT();
  const L = { dear: t(site.auth.letter.dear), line: t(site.auth.letter.line), invite: t(site.auth.letter.invite), signed: t(site.auth.letter.signed) };
  const lines = who ? (mode === "signup" ? [L.invite.replace("{name}", who)] : [L.dear.replace("{name}", who), L.line]) : [];
  // the password: one ink star a letter, never the letters themselves
  if (values.password) lines.push(`${L.signed}${"✱".repeat(Math.min(values.password.length, 20))}`);

  if (session && (state === "rest" || state === "error")) {
    return (
      <div className="cupgate" data-testid="login-cup">
        <Invitation initials={monogram(session.email)} state="open" attempt={0} signup={false} tier={tier} tierName={tierInfo(tier).name} name={welcomeName(session.email)} />
        <div className="cupgate-body" data-testid="account-panel">
          <h1 className="cupgate-title cond">Hello, {firstName(session.name)}.</h1>
          <p className="cupgate-sub">You&rsquo;re signed in as {session.email}.</p>
          <div className="cupgate-actions">
            <Button href="/society/">
              Your Society card
            </Button>
            <Button variant="secondary" href="/account/">
              Your account
            </Button>
            <Button variant="secondary" onClick={() => void auth.signOut()} data-testid="log-out">
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const field = (name: Field, label: string, type: string, autoComplete: string) => (
    <div>
      <label className="field">
        <span>{label}</span>
        <span className="field-line">
          <input
            name={name}
            type={type}
            value={values[name]}
            autoComplete={autoComplete}
            aria-invalid={errors[name] ? true : undefined}
            aria-describedby={errors[name] ? `${uid}-${name}-error` : undefined}
            onChange={(e) => setValues({ ...values, [name]: e.target.value })}
            onFocus={name === "password" ? () => setWarm(true) : undefined}
            onBlur={name === "password" ? () => setWarm(false) : undefined}
            data-testid={`login-${name}`}
          />
        </span>
      </label>
      {errors[name] && (
        <p id={`${uid}-${name}-error`} className="gate-error" data-testid={`error-${name}`}>
          {errors[name]}
        </p>
      )}
    </div>
  );

  return (
    <div className="cupgate" data-state={state} data-testid="login-cup">
      <Invitation
        initials={monogram(values.email)}
        state={state === "success" ? "open" : state === "error" ? "error" : warm ? "warm" : "rest"}
        attempt={attempt}
        signup={mode === "signup"}
        tier={tier}
        tierName={tierInfo(tier).name}
        name={welcomeName(values.email)}
        letter={letter}
        lines={lines}
      />
      <div className="cupgate-body">
        <p className="label">The ŚOLE Society</p>
        <h1 className="cupgate-title cond">{mode === "signup" ? site.auth.signup : site.auth.login}</h1>
        <div className="gate-tabs" role="tablist" aria-label="Sign in or create an account">
          <button type="button" role="tab" aria-selected={mode === "login"} onClick={() => switchMode("login")} data-testid="tab-login">
            Sign in
          </button>
          <button type="button" role="tab" aria-selected={mode === "signup"} onClick={() => switchMode("signup")} data-testid="tab-signup">
            Create account
          </button>
        </div>
        <form className="gate-fields" onSubmit={submit} onFocus={() => setLetterOut(true)} noValidate data-testid={`${mode}-form`} data-ready={hydrated || undefined}>
          {mode === "signup" && field("name", "Your name", "text", "name")}
          {field("email", "Email", "email", "email")}
          {field("password", "Password", "password", mode === "signup" ? "new-password" : "current-password")}
          {errors.form && (
            <p className="gate-error" role="alert" data-testid="error-form">
              {errors.form}
            </p>
          )}
          <Button className="gate-submit" type="submit" disabled={busy || state === "success"} data-testid={`${mode}-submit`}>
            {mode === "signup" ? "Create account" : "Sign in"}
          </Button>
          <p className="note">{live ? "Your ŚOLE account: your Society card, bookings and orders, on any device." : "Demo account: saved in this browser only. Don’t reuse a real password."}</p>
        </form>
      </div>
    </div>
  );
}
