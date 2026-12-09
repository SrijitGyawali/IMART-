"use client";

import { useEffect, useState } from "react";
import { IPHONE_CATALOG, IPHONE_MODEL_NAMES, colourSwatch } from "@/lib/iphone-catalog";
import { ColourPhotoInput } from "./colour-photo-input";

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
  const chosenColours = allColours.filter(c => colours.includes(c));
  const chosenStorages = (spec?.storage ?? []).filter(s => storages.includes(s));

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
    const name = document.getElementById("name") as HTMLInputElement | null;
    if (name && (!name.value.trim() || IPHONE_MODEL_NAMES.some(m => name.value.trim() === `Apple ${m}`))) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(name, `Apple ${next}`);
      name.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }
  const toggle = (list: string[], set: (v: string[]) => void, value: string) =>
    set(list.includes(value) ? list.filter(v => v !== value) : [...list, value]);
  const key = (colour: string, storage: string) => `${colour}|${storage}`;
  const count = chosenColours.length * chosenStorages.length;
  const value = JSON.stringify({
    model,
    colours: chosenColours,
    storages: chosenStorages.map(s => ({ storage: s, price: prices[s] ?? "" })),
    stock: Object.fromEntries(chosenColours.flatMap(c => chosenStorages.map(s => [key(c, s), stock[key(c, s)] ?? "0"]))),
  });

  return <div className="grid gap-5">
    <input type="hidden" name="variant_matrix" value={model ? value : ""} />
    <div className="grid gap-1.5 sm:max-w-sm">
      <label htmlFor="matrix-model" className="text-sm font-semibold">1. Which iPhone?</label>
      <select id="matrix-model" value={model} onChange={e => chooseModel(e.target.value)} required className={field}>
        <option value="" disabled>Choose a model…</option>
        {[...IPHONE_MODEL_NAMES].reverse().map(m => <option key={m} value={m}>{m}</option>)}
      </select>
    </div>

    {spec && <>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">2. Colours you stock <span className="font-normal text-muted">(untick the ones you don&apos;t have)</span></legend>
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
        <legend className="mb-2 text-sm font-semibold">3. Storage and price</legend>
        <div className="grid gap-2">
          {spec.storage.map(s => <div key={s} className="grid grid-cols-[110px_minmax(0,220px)] items-center gap-3">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" className="h-4 w-4" checked={storages.includes(s)} onChange={() => toggle(storages, setStorages, s)} />{s}
            </label>
            {storages.includes(s) && <input type="number" min="1" step="1" required placeholder="Price (Rs.)" aria-label={`Price for ${s}`}
              value={prices[s] ?? ""} onChange={e => setPrices({ ...prices, [s]: e.target.value })} className={field} />}
          </div>)}
        </div>
      </fieldset>

      {count > 0 && <fieldset>
        <legend className="mb-2 text-sm font-semibold">4. Photo and stock for each colour</legend>
        <div className="overflow-x-auto">
          <table className="ops-table min-w-[560px]">
            <thead><tr><th>Colour</th><th>Photo of this colour</th>{chosenStorages.map(s => <th key={s}>Stock {s}</th>)}</tr></thead>
            <tbody>{chosenColours.map(c => <tr key={c}>
              <td className="whitespace-nowrap"><span className="mr-2 inline-block h-3 w-3 rounded-full border border-black/15 align-middle" style={{ background: colourSwatch(c) }} />{c}</td>
              <td><ColourPhotoInput colour={c} /></td>
              {chosenStorages.map(s => <td key={s}><input type="number" min="0" step="1" aria-label={`Stock for ${c} ${s}`}
                value={stock[key(c, s)] ?? "0"} onChange={e => setStock({ ...stock, [key(c, s)]: e.target.value })} className={`${field} w-20`} /></td>)}
            </tr>)}</tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">Each colour shows its own photo when a customer taps that colour. A group photo of all colours can go in “Extra photos” below.</p>
        <p className="mt-1 text-sm font-semibold">{count} listing{count === 1 ? "" : "s"} will be created and shown in the shop as one product.</p>
      </fieldset>}
    </>}
  </div>;
}
