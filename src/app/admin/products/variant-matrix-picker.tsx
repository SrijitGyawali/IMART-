"use client";

import { useEffect, useState } from "react";
import { IPHONE_CATALOG, IPHONE_MODEL_NAMES, colourSwatch } from "@/lib/iphone-catalog";

const field = "w-full rounded-lg border border-border bg-white px-2.5 py-2 text-sm outline-none focus:border-accent";

export function VariantMatrixPicker() {
  const [model, setModel] = useState("");
  const [colours, setColours] = useState<string[]>([]);
  const [storages, setStorages] = useState<string[]>([]);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [stock, setStock] = useState<Record<string, string>>({});
  const [customColour, setCustomColour] = useState("");
  const spec = model ? IPHONE_CATALOG[model] : null;
  const allColours = spec ? [...new Set([...spec.colours, ...colours])] : colours;

  useEffect(() => {
    const inputs = ["price", "stock"].map(id => document.getElementById(id) as HTMLInputElement | null);
    inputs.forEach(input => {
      if (!input) return;
      input.required = false;
      input.closest("div")?.setAttribute("data-matrix-hidden", "");
    });
    return () => inputs.forEach(input => {
      if (!input) return;
      input.required = true;
      input.closest("div")?.removeAttribute("data-matrix-hidden");
    });
  }, []);

  function chooseModel(next: string) {
    setModel(next);
    const s = IPHONE_CATALOG[next];
    setColours(s ? [...s.colours] : []);
    setStorages(s ? [...s.storage] : []);
  }
  const toggle = (list: string[], set: (v: string[]) => void, value: string) =>
    set(list.includes(value) ? list.filter(v => v !== value) : [...list, value]);
  const key = (colour: string, storage: string) => `${colour}|${storage}`;
  const count = colours.length * storages.length;
  const value = JSON.stringify({
    model,
    colours: allColours.filter(c => colours.includes(c)),
    storages: (spec?.storage ?? []).filter(s => storages.includes(s)).map(s => ({ storage: s, price: prices[s] ?? "" })),
    stock: Object.fromEntries(colours.flatMap(c => storages.map(s => [key(c, s), stock[key(c, s)] ?? "0"]))),
  });

  return <div className="grid gap-4">
    <input type="hidden" name="variant_matrix" value={model ? value : ""} />
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor="matrix-model" className="mb-1.5 block text-sm">iPhone model</label>
        <select id="matrix-model" value={model} onChange={e => chooseModel(e.target.value)} required className={field}>
          <option value="" disabled>Choose a model…</option>
          {[...IPHONE_MODEL_NAMES].reverse().map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>
      {spec && <p className="self-end text-xs text-muted">Official colours and storage for {model} are filled in. Untick anything you don&apos;t stock.</p>}
    </div>

    {spec && <>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Colours</legend>
        <div className="flex flex-wrap gap-2">
          {allColours.map(c => <label key={c} className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${colours.includes(c) ? "border-accent bg-white" : "border-border bg-white opacity-50"}`}>
            <input type="checkbox" className="sr-only" checked={colours.includes(c)} onChange={() => toggle(colours, setColours, c)} />
            <span className="h-4 w-4 rounded-full border border-black/15" style={{ background: colourSwatch(c) }} />{c}
          </label>)}
          <span className="flex items-center gap-1">
            <input value={customColour} onChange={e => setCustomColour(e.target.value)} placeholder="Other colour" className={`${field} w-32 py-1.5 text-xs`} />
            <button type="button" className="ops-button" disabled={!customColour.trim()} onClick={() => { const c = customColour.trim(); if (c && !colours.includes(c)) setColours([...colours, c]); setCustomColour(""); }}>Add</button>
          </span>
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Storage and price</legend>
        <div className="grid gap-2">
          {spec.storage.map(s => <div key={s} className="grid grid-cols-[110px_minmax(0,220px)] items-center gap-3">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" className="h-4 w-4" checked={storages.includes(s)} onChange={() => toggle(storages, setStorages, s)} />{s}
            </label>
            {storages.includes(s) && <input type="number" min="0" step="1" required placeholder="Price (Rs.)" aria-label={`Price for ${s}`}
              value={prices[s] ?? ""} onChange={e => setPrices({ ...prices, [s]: e.target.value })} className={field} />}
          </div>)}
        </div>
      </fieldset>

      {count > 0 && <fieldset>
        <legend className="mb-2 text-sm font-semibold">Opening stock per combination</legend>
        <div className="overflow-x-auto">
          <table className="ops-table min-w-[420px]">
            <thead><tr><th>Colour</th>{(spec.storage.filter(s => storages.includes(s))).map(s => <th key={s}>{s}</th>)}</tr></thead>
            <tbody>{allColours.filter(c => colours.includes(c)).map(c => <tr key={c}>
              <td className="whitespace-nowrap"><span className="mr-2 inline-block h-3 w-3 rounded-full border border-black/15 align-middle" style={{ background: colourSwatch(c) }} />{c}</td>
              {spec.storage.filter(s => storages.includes(s)).map(s => <td key={s}><input type="number" min="0" step="1" aria-label={`Stock for ${c} ${s}`}
                value={stock[key(c, s)] ?? "0"} onChange={e => setStock({ ...stock, [key(c, s)]: e.target.value })} className={`${field} w-20`} /></td>)}
            </tr>)}</tbody>
          </table>
        </div>
        <p className="mt-2 text-sm font-semibold">{count} listing{count === 1 ? "" : "s"} will be created, e.g. “{model} {storages[0]} {colours[0]}”.</p>
      </fieldset>}
    </>}
  </div>;
}
