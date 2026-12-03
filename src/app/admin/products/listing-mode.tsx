"use client";

import { useState } from "react";
import { FitModelsPicker } from "./fit-models-picker";
import { VariantMatrixPicker } from "./variant-matrix-picker";
import { ColourVariantsPicker } from "./colour-variants-picker";

const modes = [
  { id: "single", label: "Single product", hint: "One listing, as usual." },
  { id: "matrix", label: "iPhone in colours & storage", hint: "One listing per colour and storage, with a colour and capacity chooser on the product page." },
  { id: "colours", label: "Cable or accessory in colours", hint: "One listing per colour, such as Black and White, with a colour chooser on the product page." },
  { id: "fit", label: "Accessory for many iPhones", hint: "One listing per iPhone model it fits, such as a case or screen protector." },
] as const;

export function ListingMode() {
  const [mode, setMode] = useState<(typeof modes)[number]["id"]>("single");
  return <section className="grid gap-4 rounded-xl border border-border bg-white p-4">
    <div role="radiogroup" aria-label="How to list this product" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {modes.map(m => <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)}
        className={`rounded-lg border p-3 text-left transition ${mode === m.id ? "border-accent bg-accent/5" : "border-border hover:border-accent"}`}>
        <span className="block text-sm font-semibold">{m.label}</span>
        <span className="mt-1 block text-xs text-muted">{m.hint}</span>
      </button>)}
    </div>
    {mode === "matrix" && <VariantMatrixPicker />}
    {mode === "colours" && <ColourVariantsPicker />}
    {mode === "fit" && <FitModelsPicker />}
  </section>;
}
