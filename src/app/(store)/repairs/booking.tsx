"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { StoreIcon } from "@/components/store-icon";
import { repairWindows } from "@/lib/store-notifications";
import { requestRepair } from "./actions";

export function RepairBooking({ earliestDate }: { earliestDate: string }) {
  const requestId = useRef<string | null>(null);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    requestId.current ??= crypto.randomUUID();
    form.set("requestId", requestId.current);
    setError("");
    startTransition(async () => {
      try {
        const result = await requestRepair(form);
        if (result.ok) setReference(result.reference);
        else setError(result.error);
      } catch {
        setError("We couldn't confirm the request. Please try again.");
      }
    });
  }

  return <section className="store-container repair-booking" id="book-repair" aria-labelledby="repair-title">
    <div className="repair-booking-copy">
      <StoreIcon name="headset" width={35} height={35} />
      <h2 id="repair-title">Book a repair</h2>
      <p>Tell us what’s wrong and when you’d like to visit iMart in Amarpath, Butwal. We’ll call to confirm your appointment.</p>
    </div>
    {reference ? (
      <div className="repair-booking-form">
        <div role="status">
          <strong>Request received · {reference}</strong>
          <p>We’ll call the number you provided to confirm a time. Save this reference for follow-up.</p>
        </div>
        <button type="button" className="store-button" onClick={() => { requestId.current = null; setReference(""); }}>Request another repair</button>
      </div>
    ) : (
      <form className="repair-booking-form" onSubmit={submit}>
        <fieldset disabled={pending}>
          <label>Your name<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
          <label>Phone number<input name="phone" type="tel" autoComplete="tel" required maxLength={30} /></label>
          <label className="repair-booking-wide">Device model<input name="device" placeholder="e.g. iPhone 16" required minLength={2} maxLength={100} /></label>
          <label>Preferred date<input name="date" type="date" min={earliestDate} required /></label>
          <label>Preferred time<select name="window" defaultValue="flexible">
            {Object.entries(repairWindows).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>
          <label className="repair-booking-wide">What needs fixing?<textarea name="issue" rows={3} required minLength={5} maxLength={800} /></label>
          <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
          {error && <p className="repair-booking-wide text-red-700" role="alert">{error}</p>}
          <button type="submit" className="store-button">{pending ? "Sending request…" : "Request appointment"} <StoreIcon name="arrow" width={16} /></button>
        </fieldset>
      </form>
    )}
  </section>;
}
