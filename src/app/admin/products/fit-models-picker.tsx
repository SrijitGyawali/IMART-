"use client";

import { useState } from "react";
import { IPHONE_SERIES } from "@/lib/iphone-models";

export function FitModelsPicker() {
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const all = IPHONE_SERIES.flatMap(group => group.models);
  const toggle = (model: string) => setSelected(list => (list.includes(model) ? list.filter(m => m !== model) : [...list, model]));
  const setSeries = (models: string[], on: boolean) =>
    setSelected(list => (on ? [...new Set([...list, ...models])] : list.filter(m => !models.includes(m))));

  return <fieldset className="rounded-xl border border-dashed border-border p-4">
    <input type="hidden" name="fit_models" value={JSON.stringify(all.filter(m => selected.includes(m)))} />
    <legend className="px-1 text-sm font-semibold">Create one listing per iPhone model (optional)</legend>
    <p className="text-xs text-muted">
      For accessories like screen protectors or cases. Tick the models it fits and one listing is created for each,
      named “Product name for iPhone 16 Pro Max”, with the same price, photos, stock and details. Customers can switch
      model on the product page.
    </p>
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button type="button" className="ops-button" onClick={() => setOpen(o => !o)} aria-expanded={open}>
        {open ? "Hide models" : "Choose iPhone models"}
      </button>
      {selected.length > 0 && <>
        <span className="text-sm font-semibold">{selected.length} listing{selected.length === 1 ? "" : "s"} will be created</span>
        <button type="button" className="text-sm text-muted underline" onClick={() => setSelected([])}>Clear</button>
      </>}
    </div>
    {open && <div className="mt-4 grid gap-3">
      <div className="flex gap-3 text-sm">
        <button type="button" className="font-semibold text-accent" onClick={() => setSelected(all)}>Select every model</button>
      </div>
      {IPHONE_SERIES.map(group => {
        const chosen = group.models.filter(m => selected.includes(m)).length;
        const allChosen = chosen === group.models.length;
        return <div key={group.series} className="grid gap-1.5 sm:grid-cols-[130px_minmax(0,1fr)] sm:items-start">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" className="h-4 w-4" checked={allChosen}
              ref={el => { if (el) el.indeterminate = chosen > 0 && !allChosen; }}
              onChange={e => setSeries(group.models, e.target.checked)} />
            {group.series}
          </label>
          <div className="flex flex-wrap gap-1.5">
            {group.models.map(model => <label key={model}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${selected.includes(model) ? "border-accent bg-accent text-white" : "border-border bg-white hover:border-accent"}`}>
              <input type="checkbox" className="sr-only" checked={selected.includes(model)} onChange={() => toggle(model)} />
              {model.replace(/^iPhone /, "")}
            </label>)}
          </div>
        </div>;
      })}
    </div>}
  </fieldset>;
}
