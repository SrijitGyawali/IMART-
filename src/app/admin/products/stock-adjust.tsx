"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { adjustProductStock, setProductVisibility } from "../actions";

const maxStock = 2147483647;
const reasonLimit = 250;
type Feedback = { text: string; error?: boolean };

export function StockAdjust({ productId, stock }: { productId: string; stock: number }) {
  const router = useRouter();
  const [direction, setDirection] = useState<"add" | "remove">("add");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, startTransition] = useTransition();
  const removing = direction === "remove";
  const maxQuantity = Math.min(100000, Math.max(0, removing ? stock : maxStock - stock));

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const quantity = Number(data.get("quantity"));
    const reason = String(data.get("reason") ?? "").trim();
    const delta = removing ? -quantity : quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > maxQuantity || stock + delta < 0) {
      setFeedback({
        error: true,
        text: removing ? "Enter a whole number up to the stock on hand." : "Enter a whole number that leaves the stock within its allowed range.",
      });
      return;
    }
    if (!reason || reason.length > reasonLimit) {
      setFeedback({ error: true, text: "Enter a reason for this adjustment." });
      return;
    }

    setFeedback(null);
    startTransition(async () => {
      try {
        const result = await adjustProductStock(productId, delta, reason);
        if (!result.ok) {
          setFeedback({ error: true, text: result.error ?? "Stock could not be adjusted." });
          return;
        }
        form.reset();
        setFeedback({ text: "Stock updated." });
        router.refresh();
      } catch {
        setFeedback({ error: true, text: "Stock could not be adjusted. Refresh the page before trying again." });
      }
    });
  }

  return (
    <form onSubmit={apply} className="grid gap-2">
      <fieldset disabled={pending} className="grid min-w-0 gap-2">
        <legend className="mb-2 text-sm font-semibold">Adjust stock</legend>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="ops-button" aria-pressed={!removing} onClick={() => setDirection("add")}>+ Add</button>
          <button type="button" className="ops-button" aria-pressed={removing} disabled={stock <= 0} onClick={() => setDirection("remove")}>− Remove</button>
        </div>
        <label className="grid gap-1 text-sm">
          Quantity
          <input className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2" name="quantity" type="number" min="1" max={maxQuantity} step="1" defaultValue="1" inputMode="numeric" required />
        </label>
        <label className="grid gap-1 text-sm">
          Reason
          <input className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2" name="reason" maxLength={reasonLimit} placeholder={removing ? "e.g. Damaged item" : "e.g. Restock delivery"} required />
        </label>
        <button type="submit" className="ops-button ops-primary justify-self-start" disabled={maxQuantity === 0}>
          {pending ? "Updating stock…" : removing ? "Remove stock" : "Add stock"}
        </button>
      </fieldset>
      {feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-sm text-red-700" : "text-sm text-emerald-700"}>{feedback.text}</p>}
    </form>
  );
}

export function ProductVisibility({ productId, active }: { productId: string; active: boolean }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle() {
    setFeedback(null);
    startTransition(async () => {
      try {
        const result = await setProductVisibility(productId, !active);
        if (!result.ok) {
          setFeedback({ error: true, text: result.error ?? "Listing visibility could not be updated." });
          return;
        }
        setFeedback({ text: active ? "Listing hidden from the storefront." : "Listing published to the storefront." });
        router.refresh();
      } catch {
        setFeedback({ error: true, text: "Listing visibility could not be updated." });
      }
    });
  }

  return (
    <div className="max-w-full">
      <button type="button" className="ops-button" disabled={pending} onClick={toggle}>
        {pending ? "Updating listing…" : active ? "Hide listing" : "Publish listing"}
      </button>
      {feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "mt-1 text-sm text-red-700" : "mt-1 text-sm text-emerald-700"}>{feedback.text}</p>}
    </div>
  );
}
