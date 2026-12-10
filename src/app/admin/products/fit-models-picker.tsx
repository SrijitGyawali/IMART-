"use client";

import { useState } from "react";
import { IPHONE_SERIES } from "@/lib/iphone-models";
import { IphoneChecklist } from "./iphone-checklist";

export function FitModelsPicker() {
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState(true);
  const all = IPHONE_SERIES.flatMap(group => group.models);
  return <fieldset className="rounded-xl border border-dashed border-border p-4">
    <input type="hidden" name="fit_models" value={JSON.stringify(all.filter(m => selected.includes(m)))} />
    <legend className="px-1 text-sm font-semibold">Create one listing per iPhone model (optional)</legend>
    <p className="text-xs text-muted">
      For accessories like screen protectors. Tick the models it fits and one listing is created for each,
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
      <IphoneChecklist selected={selected} onChange={setSelected} />
    </div>}
  </fieldset>;
}
