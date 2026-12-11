"use client";

import { FitModelsPicker } from "./fit-models-picker";
import { AppleProductPicker } from "./apple-product-picker";
import { ColourVariantsPicker } from "./colour-variants-picker";
import { PhoneCasePicker } from "./phone-case-picker";

export const LISTING_MODES = [
  { id: "matrix", label: "Apple product", hint: "iPhone, MacBook, iPad, Apple Watch, AirPods or Mac. Colours and sizes fill in for you." },
  { id: "case", label: "Phone case", hint: "Pick the iPhone, then add a photo of the case on each iPhone colour." },
  { id: "colours", label: "Accessory in colours", hint: "A cable, charger or accessory in Black, White and so on, each with its own photo." },
  { id: "fit", label: "Accessory for many iPhones", hint: "A screen protector or similar, listed once for each iPhone it fits." },
  { id: "single", label: "Anything else", hint: "One simple product." },
] as const;
export type ListingModeId = (typeof LISTING_MODES)[number]["id"];

export function ListingMode({ mode, onChange, onModel }: { mode: ListingModeId; onChange: (mode: ListingModeId) => void; onModel: (model: string) => void }) {
  return <section className="grid gap-5 rounded-xl border border-border bg-white p-4">
    <div role="radiogroup" aria-label="How to list this product" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      {LISTING_MODES.map(m => <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => onChange(m.id)}
        className={`rounded-lg border p-3 text-left transition ${mode === m.id ? "border-accent bg-accent/5" : "border-border hover:border-accent"}`}>
        <span className="block text-sm font-semibold">{m.label}</span>
        <span className="mt-1 block text-xs text-muted">{m.hint}</span>
      </button>)}
    </div>
    {mode === "matrix" && <AppleProductPicker onModel={onModel} />}
    {mode === "case" && <PhoneCasePicker />}
    {mode === "colours" && <ColourVariantsPicker />}
    {mode === "fit" && <FitModelsPicker />}
  </section>;
}
