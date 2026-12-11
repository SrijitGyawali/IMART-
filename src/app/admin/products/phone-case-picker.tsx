"use client";

import { useEffect, useState } from "react";
import { colourSwatch } from "@/lib/iphone-catalog";
import { IPHONE_SERIES } from "@/lib/iphone-models";
import { phonePhotoField, photoGroups } from "@/lib/phone-cases";
import { AddOwn } from "./add-own";
import { ColourPhotoInput } from "./colour-photo-input";
import { IphoneChecklist } from "./iphone-checklist";

const field = "w-full rounded-lg border border-border bg-white px-2.5 py-2 text-sm outline-none focus:border-accent";
const ALL_MODELS = IPHONE_SERIES.flatMap(group => group.models);
const CASE_COLOURS = ["Black", "White", "Clear", "Blue", "Green", "Red", "Pink"];
const dot = (colour: string) => <span className="inline-block h-4 w-4 shrink-0 rounded-full border border-black/15" style={{ background: colourSwatch(colour) }} />;

export function PhoneCasePicker() {
  const [selected, setSelected] = useState<string[]>([]);
  const [choosing, setChoosing] = useState(true);
  const [colourList, setColourList] = useState(CASE_COLOURS);
  const [colours, setColours] = useState<string[]>([]);
  const [stock, setStock] = useState<Record<string, string>>({});
  const models = ALL_MODELS.filter(m => selected.includes(m));
  const groups = photoGroups(models);
  const caseColours = colourList.filter(c => colours.includes(c));
  const versions = caseColours.length ? caseColours : [""];
  const key = (colour: string, model: string) => `${colour}|${model}`;
  const value = JSON.stringify({
    models, colours: caseColours,
    stock: Object.fromEntries(versions.flatMap(c => models.map(m => [key(c, m), stock[key(c, m)] || "0"]))),
  });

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

  return <div className="grid gap-6">
    <input type="hidden" name="phone_case" value={value} />
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">1. Which iPhone is this case for?</legend>
      {choosing || !models.length ? <>
        <IphoneChecklist selected={selected} onChange={setSelected} />
        {models.length > 0 && <button type="button" className="ops-button ops-primary mt-4" onClick={() => setChoosing(false)}>Done, {models.length} chosen</button>}
      </> : <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">{models.join(", ")}</span>
        <button type="button" className="ops-button" onClick={() => setChoosing(true)}>Change</button>
      </div>}
    </fieldset>

    {models.length > 0 && <>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">2. Does the case itself come in different colours? <span className="font-normal text-muted">(skip if it has only one)</span></legend>
        <div className="flex flex-wrap gap-2">
          {colourList.map(c => <label key={c} className={`flex cursor-pointer items-center gap-2 rounded-full border bg-white px-3 py-1.5 text-xs font-medium transition ${colours.includes(c) ? "border-accent" : "border-border opacity-60"}`}>
            <input type="checkbox" className="sr-only" checked={colours.includes(c)} onChange={() => setColours(colours.includes(c) ? colours.filter(v => v !== c) : [...colours, c])} />
            {dot(c)}{c}
          </label>)}
          <AddOwn placeholder="Other case colour" onAdd={c => {
            const known = colourList.find(v => v.toLowerCase() === c.toLowerCase()) ?? c;
            if (!colourList.includes(known)) setColourList([...colourList, known]);
            if (!colours.includes(known)) setColours([...colours, known]);
          }} />
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-semibold">3. Photo of the case on each iPhone colour</legend>
        <p className="mb-3 mt-1 text-xs text-muted">Add the ones you have. A colour without a photo is not shown to customers.</p>
        <div className="grid gap-4">
          {versions.flatMap(version => groups.map(group => <div key={`${version}|${group.key}`} className="rounded-xl border border-border p-4">
            <p className="mb-3 flex flex-wrap items-center gap-2 text-sm font-semibold">{version && <>{dot(version)}{version} case on </>}{group.models.join(" and ")}</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.colours.map(colour => <div key={colour} className="grid gap-2 rounded-lg bg-surface p-3">
                <span className="flex items-center gap-2 text-xs font-medium">{dot(colour)}{colour} iPhone</span>
                <ColourPhotoInput colour={`${version} case on ${colour} ${group.models[0]}`.trim()} name={phonePhotoField(version, group.key, colour)} />
              </div>)}
            </div>
          </div>))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">4. How many do you have?</legend>
        <div className="grid gap-2 sm:max-w-lg">
          {versions.flatMap(version => models.map(model => <label key={key(version, model)} className="grid grid-cols-[minmax(0,1fr)_110px] items-center gap-3 text-sm">
            <span className="flex items-center gap-2">{version && dot(version)}{[version, model].filter(Boolean).join(" · ")}</span>
            <input type="number" min="0" max="100000" step="1" placeholder="0" aria-label={`Stock for ${version} ${model}`.replace("  ", " ")} value={stock[key(version, model)] ?? ""} onChange={e => setStock({ ...stock, [key(version, model)]: e.target.value })} className={field} />
          </label>))}
        </div>
      </fieldset>
    </>}
  </div>;
}
