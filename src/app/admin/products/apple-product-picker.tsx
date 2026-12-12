"use client";

import { useState } from "react";
import { APPLE_FAMILIES, findAppleModel, modelsByLine } from "@/lib/apple-catalog";
import { colourSwatch } from "@/lib/iphone-catalog";
import { AddOwn } from "./add-own";
import { ColourPhotoInput } from "./colour-photo-input";

const field = "w-full rounded-lg border border-border bg-white px-2.5 py-2 text-sm outline-none focus:border-accent";
const key = (colour: string, option: string) => `${colour}|${option}`;

export function AppleProductPicker({ onModel }: { onModel: (model: string) => void }) {
  const [familyId, setFamilyId] = useState(APPLE_FAMILIES[0].id);
  const [model, setModel] = useState("");
  const [colourList, setColourList] = useState<string[]>([]);
  const [colours, setColours] = useState<string[]>([]);
  const [options, setOptions] = useState<string[]>([]);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [stock, setStock] = useState<Record<string, string>>({});
  const family = APPLE_FAMILIES.find(f => f.id === familyId) ?? APPLE_FAMILIES[0];

  const chosenColours = colourList.filter(c => colours.includes(c));
  const chosenOptions = options.filter(o => Number(prices[o]) > 0);
  const count = chosenColours.length * chosenOptions.length;
  const value = JSON.stringify({
    model,
    colours: chosenColours,
    storages: chosenOptions.map(o => ({ storage: o, price: prices[o] })),
    stock: Object.fromEntries(chosenColours.flatMap(c => chosenOptions.map(o => [key(c, o), stock[key(c, o)] || "0"]))),
  });

  function chooseModel(next: string) {
    const spec = findAppleModel(next)?.model;
    setModel(next);
    setColourList(spec?.colours ?? []);
    setColours(spec?.colours ?? []);
    setOptions(spec?.options.length ? spec.options : [""]);
    setPrices({});
    setStock({});
    if (next) onModel(next);
  }

  return <div className="grid gap-5">
    <input type="hidden" name="variant_matrix" value={model ? value : ""} />
    <div>
      <p className="mb-2 text-sm font-semibold">1. What are you adding?</p>
      <div role="radiogroup" aria-label="Apple product type" className="flex flex-wrap gap-2">
        {APPLE_FAMILIES.map(f => <button key={f.id} type="button" role="radio" aria-checked={f.id === familyId}
          onClick={() => { if (f.id !== familyId) { setFamilyId(f.id); chooseModel(""); } }}
          className={`rounded-full border px-4 py-2 text-sm font-medium transition ${f.id === familyId ? "border-accent bg-accent text-white" : "border-border bg-white hover:border-accent"}`}>{f.label}</button>)}
      </div>
    </div>

    <div className="grid gap-1.5 sm:max-w-md">
      <label htmlFor="matrix-model" className="text-sm font-semibold">2. Which model?</label>
      <select id="matrix-model" value={model} onChange={e => chooseModel(e.target.value)} required className={field}>
        <option value="" disabled>Choose the {family.label} model…</option>
        {modelsByLine(family).map(group => <optgroup key={group.line} label={group.line}>
          {group.models.map(m => <option key={m.name} value={m.name}>{m.name}</option>)}
        </optgroup>)}
      </select>
    </div>

    {model && <>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">3. Colours you sell <span className="font-normal text-muted">(tap to turn off the ones you don&apos;t)</span></legend>
        <div className="flex flex-wrap gap-2">
          {colourList.map(c => <label key={c} className={`flex cursor-pointer items-center gap-2 rounded-full border bg-white px-3 py-1.5 text-xs font-medium transition ${colours.includes(c) ? "border-accent" : "border-border opacity-50"}`}>
            <input type="checkbox" className="sr-only" checked={colours.includes(c)} onChange={() => setColours(colours.includes(c) ? colours.filter(v => v !== c) : [...colours, c])} />
            <span className="h-4 w-4 rounded-full border border-black/15" style={{ background: colourSwatch(c) }} />{c}
          </label>)}
          <AddOwn placeholder="Other colour" onAdd={c => {
            const known = colourList.find(v => v.toLowerCase() === c.toLowerCase()) ?? c;
            if (!colourList.includes(known)) setColourList([...colourList, known]);
            if (!colours.includes(known)) setColours([...colours, known]);
          }} />
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">4. Price {options.length > 1 && <span className="font-normal text-muted">(fill in only the ones you sell, leave the rest empty)</span>}</legend>
        <div className="grid gap-2">
          {options.map(o => <label key={o} className="grid grid-cols-[minmax(0,1fr)_minmax(0,180px)] items-center gap-3 text-sm font-medium sm:max-w-lg">
            <span>{o || "Selling price"}</span>
            <input type="number" min="1" max="99999999" step="1" placeholder="Rs." aria-label={`Price for ${o || model}`} value={prices[o] ?? ""} onChange={e => setPrices({ ...prices, [o]: e.target.value })} className={field} />
          </label>)}
          {family.optionExample && <AddOwn placeholder={`Other, e.g. ${family.optionExample}`} onAdd={o => { if (!options.some(v => v.toLowerCase() === o.toLowerCase())) setOptions([...options, o]); }} />}
        </div>
      </fieldset>

      {count > 0 ? <fieldset>
        <legend className="mb-2 text-sm font-semibold">5. Photo and stock</legend>
        <div className="overflow-x-auto">
          <table className="ops-table">
            <thead><tr><th>Colour</th><th>Photo</th>{chosenOptions.map(o => <th key={o}>Stock{o && <span className="block font-normal">{o}</span>}</th>)}</tr></thead>
            <tbody>{chosenColours.map(c => <tr key={c}>
              <td className="whitespace-nowrap"><span className="mr-2 inline-block h-3 w-3 rounded-full border border-black/15 align-middle" style={{ background: colourSwatch(c) }} />{c}</td>
              <td><ColourPhotoInput colour={c} /></td>
              {chosenOptions.map(o => <td key={o}><input type="number" min="0" max="100000" step="1" placeholder="0" aria-label={`Stock for ${c} ${o}`.trim()}
                value={stock[key(c, o)] ?? ""} onChange={e => setStock({ ...stock, [key(c, o)]: e.target.value })} className={`${field} w-20`} /></td>)}
            </tr>)}</tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">Customers see one product and pick the colour{options.length > 1 ? " and size" : ""}. Anything with 0 stock shows as “Out of stock”.</p>
      </fieldset> : <p className="text-sm text-muted">{chosenColours.length ? "Enter a price to add photos and stock." : "Choose at least one colour."}</p>}
    </>}
  </div>;
}
