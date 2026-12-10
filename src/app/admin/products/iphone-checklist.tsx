"use client";

import { IPHONE_SERIES } from "@/lib/iphone-models";

export function IphoneChecklist({ selected, onChange }: { selected: string[]; onChange: (models: string[]) => void }) {
  const toggle = (model: string) => onChange(selected.includes(model) ? selected.filter(m => m !== model) : [...selected, model]);
  const setSeries = (models: string[], on: boolean) => onChange(on ? [...new Set([...selected, ...models])] : selected.filter(m => !models.includes(m)));

  return <div className="grid gap-3">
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
  </div>;
}
