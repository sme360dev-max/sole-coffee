"use client";

import { type FormEvent, useId, useState, useSyncExternalStore } from "react";
import { opening } from "@/lib/content";
import { bookings } from "@/lib/store";
import { live } from "@/lib/api";
import { CardHead, InkField, SealedLetter, noSubscription } from "@/components/Reservation";
import { Button } from "@/components/Button";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * While ŚOLE is not open yet (status "opening-soon"), /book is the opening
 * list: a name and an email on the same reservation card. Sent to the café in
 * live mode, kept in this browser in the demo.
 */
export function OpeningList() {
  const uid = useId();
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string; form?: string }>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ name: string } | null>(null);
  const copy = opening.list;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    const found: typeof errors = {};
    if (name.trim().length < 2) found.name = "Please tell us your name.";
    if (!EMAIL.test(email.trim())) found.email = "Enter a valid email address.";
    setErrors(found);
    if (found.name || found.email) return;
    setSending(true);
    const res = await bookings.joinList({ name: name.trim(), email: email.trim() });
    setSending(false);
    if (!res.ok) {
      setErrors({ name: res.errors.name, email: res.errors.email, form: res.errors.name || res.errors.email ? undefined : res.error });
      return;
    }
    setDone({ name: name.trim() });
  };

  if (done) {
    return (
      <SealedLetter label={copy.title} lines={[done.name]} flap={[]} message={copy.thanks} testId="list-sent">
        <p className="note rv-demo">{live ? "You’re on the list. We’ll email you when the doors open." : "Demo only: kept in your browser, not sent to the café."}</p>
      </SealedLetter>
    );
  }
  return (
    <form className="rv-form" onSubmit={(event) => void submit(event)} noValidate data-testid="list-form" data-ready={hydrated || undefined}>
      <CardHead label="The opening list" title={copy.title} sub={copy.sub} />
      <div className="rv-lines">
        <InkField id={`${uid}-name`} field="name" label="Name" value={name} onChange={setName} error={errors.name} autoComplete="name" />
        <InkField id={`${uid}-email`} field="email" label="Email" value={email} onChange={setEmail} error={errors.email} type="email" autoComplete="email" />
      </div>
      <div className="rv-submit">
        <Button type="submit" disabled={sending}>
          {sending ? "Sending…" : copy.submit}
        </Button>
        {errors.form && (
          <p className="field-error" role="alert">
            {errors.form}
          </p>
        )}
        <p className="note">{live ? "Just your name and email, for the opening news." : "Demo form: nothing is sent."}</p>
      </div>
    </form>
  );
}
