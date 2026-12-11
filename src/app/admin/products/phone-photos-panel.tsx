"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { colourSwatch } from "@/lib/iphone-catalog";
import { IPHONE_SERIES, isIphoneModel } from "@/lib/iphone-models";
import { phoneColours } from "@/lib/phone-cases";
import { shrinkAllImages } from "@/lib/shrink-image";
import { setPhonePhoto } from "./phone-photo-actions";

export function PhonePhotosPanel({ productId, savedModel, photos, shared }: {
  productId: string; savedModel: string; photos: Record<string, string>; shared: string[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [picked, setPicked] = useState("");
  const known = isIphoneModel(savedModel.trim());
  const model = known ? savedModel.trim() : picked;

  function save(colour: string, file?: File) {
    setError("");
    setBusy(colour);
    start(async () => {
      const data = new FormData();
      data.set("model", model);
      data.set("colour", colour);
      if (file) data.set("photo", file);
      try {
        await shrinkAllImages(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "The photo could not be read.");
        return;
      }
      const result = await setPhonePhoto(productId, data);
      if (result.ok) router.refresh();
      else setError(result.error);
    });
  }

  return <section className="mb-6 grid gap-4 rounded-xl border border-border bg-white p-5" aria-labelledby="phone-photos-heading">
    <div>
      <h2 id="phone-photos-heading" className="font-semibold">Case on each iPhone colour</h2>
      <p className="mt-1 text-sm text-muted">Customers tap an iPhone colour and see this photo. Colours without a photo are not shown.</p>
      {shared.length > 0 && <p className="mt-1 text-sm text-muted">These photos are also used for {shared.join(" and ")}.</p>}
    </div>
    {!known && <div className="grid gap-1.5 sm:max-w-md">
      <label htmlFor="phone-photos-model" className="text-sm">Which iPhone is this case for?</label>
      <select id="phone-photos-model" value={picked} onChange={e => setPicked(e.target.value)} className="w-full rounded-lg border border-border bg-white px-2.5 py-2 text-sm outline-none focus:border-accent">
        <option value="">Choose the iPhone…</option>
        {IPHONE_SERIES.map(group => <optgroup key={group.series} label={group.series}>{group.models.map(m => <option key={m} value={m}>{m}</option>)}</optgroup>)}
      </select>
    </div>}
    {model && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {phoneColours(model).map(colour => <div key={colour} className="grid gap-2 rounded-lg border border-border p-3">
        <span className="flex items-center gap-2 text-sm font-medium"><span className="h-4 w-4 rounded-full border border-black/15" style={{ background: colourSwatch(colour) }} />{colour} iPhone</span>
        <div className="flex items-center gap-3">
          <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-surface text-xs text-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {photos[colour] ? <img src={photos[colour]} alt="" className="h-full w-full object-contain" /> : "None"}
          </span>
          <div className="grid justify-items-start gap-1.5">
            <label className={`ops-button cursor-pointer ${pending ? "opacity-50" : ""}`}>
              {pending && busy === colour ? "Saving…" : photos[colour] ? "Change" : "Add photo"}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={pending} aria-label={`Photo on ${colour} iPhone`}
                onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) save(colour, file); }} />
            </label>
            {photos[colour] && <button type="button" className="text-xs text-red-700 hover:underline" disabled={pending} aria-label={`Remove ${colour} iPhone photo`} onClick={() => save(colour)}>Remove</button>}
          </div>
        </div>
      </div>)}
    </div>}
    {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
  </section>;
}
