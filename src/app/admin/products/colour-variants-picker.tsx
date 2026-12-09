"use client";

import { useEffect, useState } from "react";
import { colourSwatch } from "@/lib/iphone-catalog";
import { ColourPhotoInput } from "./colour-photo-input";

const field = "w-full rounded-lg border border-border bg-white px-2.5 py-2 text-sm outline-none focus:border-accent";
const PRESETS = ["Black", "White", "Grey", "Blue", "Red", "Pink"];

export function ColourVariantsPicker() {
  const [options, setOptions] = useState<string[]>(PRESETS);
  const [colours, setColours] = useState<string[]>(["Black", "White"]);
  const [stock, setStock] = useState<Record<string, string>>({});
  const [customColour, setCustomColour] = useState("");

  useEffect(() => {
    const input = document.getElementById("stock") as HTMLInputElement | null;
    if (!input) return;
    input.required = false;
    input.closest("div")?.setAttribute("data-matrix-hidden", "");
    return () => {
      input.required = true;
      input.closest("div")?.removeAttribute("data-matrix-hidden");
    };
  }, []);

  const chosen = options.filter(c => colours.includes(c));
  const toggle = (c: string) => setColours(colours.includes(c) ? colours.filter(v => v !== c) : [...colours, c]);
  function addCustom() {
    const c = customColour.trim();
    if (!c) return;
    if (!options.some(o => o.toLowerCase() === c.toLowerCase())) setOptions([...options, c]);
    if (!colours.includes(c)) setColours([...colours, c]);
    setCustomColour("");
  }
  const value = JSON.stringify({ colours: chosen, stock: Object.fromEntries(chosen.map(c => [c, stock[c] ?? "0"])) });

  return <div className="grid gap-4">
    <input type="hidden" name="colour_variants" value={chosen.length ? value : ""} />
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">Colours</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(c => <label key={c} className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${colours.includes(c) ? "border-accent bg-white" : "border-border bg-white opacity-50"}`}>
          <input type="checkbox" className="sr-only" checked={colours.includes(c)} onChange={() => toggle(c)} />
          <span className="h-4 w-4 rounded-full border border-black/15" style={{ background: colourSwatch(c) }} />{c}
        </label>)}
        <span className="flex items-center gap-1">
          <input value={customColour} onChange={e => setCustomColour(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addCustom(); } }}
            placeholder="Other colour" className={`${field} w-32 py-1.5 text-xs`} />
          <button type="button" className="ops-button" disabled={!customColour.trim()} onClick={addCustom}>Add</button>
        </span>
      </div>
    </fieldset>

    {chosen.length > 0 && <fieldset>
      <legend className="mb-2 text-sm font-semibold">Photo and stock for each colour</legend>
      <table className="ops-table">
        <thead><tr><th>Colour</th><th>Photo of this colour</th><th>Stock</th></tr></thead>
        <tbody>{chosen.map(c => <tr key={c}>
          <td className="whitespace-nowrap"><span className="mr-2 inline-block h-3 w-3 rounded-full border border-black/15 align-middle" style={{ background: colourSwatch(c) }} />{c}</td>
          <td><ColourPhotoInput colour={c} /></td>
          <td><input type="number" min="0" step="1" aria-label={`Stock for ${c}`} value={stock[c] ?? "0"} onChange={e => setStock({ ...stock, [c]: e.target.value })} className={`${field} w-24`} /></td>
        </tr>)}</tbody>
      </table>
      <p className="mt-2 text-sm font-semibold">{chosen.length} listing{chosen.length === 1 ? "" : "s"} will be created at the price above and shown in the shop as one product.</p>
    </fieldset>}
  </div>;
}
