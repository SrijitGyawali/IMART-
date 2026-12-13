"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { APPLE_FAMILIES, findAppleModel } from "@/lib/apple-catalog";
import { colourSwatch } from "@/lib/iphone-catalog";
import { compareOptions } from "@/lib/product-options";
import { formatPrice } from "@/lib/format";
import { MAX_UPLOAD_BYTES, shrinkAllImages } from "@/lib/shrink-image";
import { addProductVariants, setVariantPhoto } from "./variant-actions";
import { AddOwn } from "./add-own";
import { ColourPhotoInput } from "./colour-photo-input";

type Variant = { id: string; name: string; color: string | null; storage: string | null; price: number; stock: number; images: string[] };
const field = "w-full rounded-lg border border-border bg-white px-2.5 py-2 text-sm outline-none focus:border-accent";
const split = (v: string | null | undefined) => (v ?? "").split(/[,/]/).map(s => s.trim()).filter(Boolean);

function VariantPhoto({ variant }: { variant: Variant }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const cover = variant.images[0];
  return <div className="flex items-center gap-3">
    <span className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-surface text-xs text-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {cover ? <img src={cover} alt="" className="h-full w-full object-contain" /> : "No photo"}
    </span>
    <label className={`ops-button cursor-pointer ${pending ? "opacity-50" : ""}`}>
      {pending ? "Uploading…" : "Change photo"}
      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={pending} aria-label={`Change photo for ${variant.color ?? variant.name}`}
        onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setError("");
          start(async () => {
            const fd = new FormData();
            fd.append("photo", file);
            try { await shrinkAllImages(fd); } catch (err) { setError(err instanceof Error ? err.message : "Photo could not be read."); return; }
            const res = await setVariantPhoto(variant.id, fd);
            if (res.ok) router.refresh(); else setError(res.error);
          });
        }} />
    </label>
    {error && <span className="text-xs text-red-700">{error}</span>}
  </div>;
}

const toggled = (list: string[], value: string) => (list.includes(value) ? list.filter(v => v !== value) : [...list, value]);
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function VariantsPanel({ product, siblings, accessory = false }: {
  product: Variant & { model: string | null };
  siblings: Variant[];
  accessory?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const grouped = siblings.length > 0;
  const all = [product, ...siblings].sort((a, b) => (a.color ?? "").localeCompare(b.color ?? "") || compareOptions(a.storage ?? "", b.storage ?? ""));
  const firstOfColour = (v: Variant) => !v.color || all.find(o => o.color === v.color)?.id === v.id;
  const existing = new Set(all.map(v => `${(v.color ?? "").toLowerCase()}|${(v.storage ?? "").toLowerCase()}`));

  const [picked, setPicked] = useState("");
  const known = accessory ? undefined : findAppleModel(product.model);
  const found = known ?? findAppleModel(picked);
  const matchOption = (value: string, options: string[]) => {
    const v = /^\d+$/.test(value) ? `${value}GB` : value;
    const ending = options.filter(o => o.toLowerCase().endsWith(`/ ${v.toLowerCase()}`));
    return options.find(o => same(o, v)) ?? (ending.length === 1 ? ending[0] : v);
  };
  const startColours = (spec = known) => {
    const own = grouped ? all.map(v => v.color ?? "").filter(Boolean) : split(product.color);
    const official = spec?.model.colours ?? [];
    return [...new Set([...own.map(c => official.find(o => same(o, c)) ?? c), ...(official.length ? official : ["Black", "White"])])];
  };
  const ownOptions = (spec = known) => {
    const values = grouped ? all.map(v => v.storage ?? "") : (product.storage ?? "").split(",").map(v => v.trim());
    return [...new Set(values.filter(Boolean).map(v => (grouped ? v : matchOption(v, spec?.model.options ?? []))))];
  };
  const [colourList, setColourList] = useState(() => startColours());
  const [colours, setColours] = useState<string[]>(() => (grouped ? [] : startColours().slice(0, split(product.color).length)));
  const [optionList, setOptionList] = useState(() => [...new Set([...ownOptions(), ...(known?.model.options ?? [])])].sort(compareOptions));
  const [options, setOptions] = useState<string[]>(() => ownOptions());
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [stock, setStock] = useState<Record<string, string>>({});
  const key = (c: string, s: string) => `${c}|${s}`;

  function pickModel(name: string) {
    setPicked(name);
    const spec = findAppleModel(name);
    if (!spec) return;
    const mine = ownOptions(spec);
    setColourList(startColours(spec));
    setColours(startColours(spec).slice(0, split(product.color).length || spec.model.colours.length));
    setOptionList([...new Set([...mine, ...spec.model.options])].sort(compareOptions));
    setOptions(mine.length ? mine : spec.model.options.slice(0, 1));
  }

  const chosenOptions = optionList.filter(o => options.includes(o));
  const combos = colourList.filter(c => colours.includes(c)).flatMap(c => (chosenOptions.length ? chosenOptions : [""]).map(o => ({ colour: c, storage: o })));
  const keep = grouped ? { colour: product.color ?? "", storage: product.storage ?? "" } : combos[0];
  const fresh = (grouped ? combos : combos.slice(1)).filter(c => !existing.has(`${c.colour.toLowerCase()}|${c.storage.toLowerCase()}`));
  const priceFor = (option: string) => all.find(v => (v.storage ?? "") === option)?.price || product.price;

  function save(form: HTMLFormElement) {
    if (!keep) return;
    setMessage(null);
    const fd = new FormData(form);
    fd.set("payload", JSON.stringify({
      model: picked, keepColour: keep.colour, keepStorage: keep.storage,
      combos: fresh.map(({ colour, storage }) => ({ colour, storage, price: Number(prices[storage] || priceFor(storage)), stock: Number(stock[key(colour, storage)] || 0) })),
    }));
    start(async () => {
      try {
        if (await shrinkAllImages(fd) > MAX_UPLOAD_BYTES) { setMessage({ ok: false, text: "These photos are too large to upload together. Save with fewer photos, then add the rest." }); return; }
      } catch (err) { setMessage({ ok: false, text: err instanceof Error ? err.message : "A photo could not be read." }); return; }
      const res = await addProductVariants(product.id, fd);
      if (res.ok) {
        setMessage({ ok: true, text: res.created ? `Saved. ${res.created} new variant${res.created === 1 ? "" : "s"} created.` : "Saved." });
        setColours([]);
        router.refresh();
      } else setMessage({ ok: false, text: res.error });
    });
  }

  const swatch = (c: string) => <span className="mr-2 inline-block h-3 w-3 rounded-full border border-black/15 align-middle" style={{ background: colourSwatch(c) }} />;
  const photoCell = (colour: string, first: boolean) => grouped && all.some(v => same(v.color ?? "", colour))
    ? <span className="text-xs text-muted">uses the {colour} photo</span>
    : first ? <ColourPhotoInput colour={colour} /> : <span className="text-xs text-muted">same as above</span>;

  return <section className="mb-6 grid gap-5 rounded-xl border border-border bg-white p-5" aria-labelledby="variants-heading">
    <div>
      <h2 id="variants-heading" className="font-semibold">{accessory ? "Case colours" : <>Colours &amp; sizes</>}</h2>
      <p className="mt-1 text-sm text-muted">{accessory ? "Only needed if the case itself comes in different colours." : "Customers see one product and pick the colour and size. Each colour has its own photo."}</p>
    </div>

    {grouped && <div className="overflow-x-auto">
      <table className="ops-table min-w-[560px]">
        <thead><tr><th>Variant</th><th>Photo</th><th>Price</th><th>Stock</th><th></th></tr></thead>
        <tbody>{all.map(v => <tr key={v.id}>
          <td>
            {v.color && swatch(v.color)}
            {[v.color, v.storage].filter(Boolean).join(" · ") || v.name}
            {v.id === product.id && <em className="ml-2 text-xs text-muted not-italic">this one</em>}
          </td>
          <td>{accessory ? <span className="grid h-14 w-14 place-items-center overflow-hidden rounded-lg border border-border bg-surface text-xs text-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {v.images[0] ? <img src={v.images[0]} alt="" className="h-full w-full object-contain" /> : "None"}
          </span> : firstOfColour(v) ? <VariantPhoto variant={v} /> : <span className="text-xs text-muted">same as above</span>}</td>
          <td className="tabular-nums">{formatPrice(v.price)}</td>
          <td className="tabular-nums">{v.stock}</td>
          <td>{v.id !== product.id && <Link href={`/admin/products/${v.id}/edit`} className="whitespace-nowrap text-sm text-accent">Edit →</Link>}</td>
        </tr>)}</tbody>
      </table>
      <p className="mt-2 text-xs text-muted">{accessory ? "Use Edit to change a case colour's price, stock or photos." : "“Change photo” updates that colour in every size. Use Edit to change a price or stock."}</p>
    </div>}

    <form onSubmit={e => { e.preventDefault(); save(e.currentTarget); }} className={`grid gap-4 ${grouped ? "border-t border-border pt-4" : ""}`}>
      {grouped && <p className="text-sm font-semibold">{accessory ? "Add another case colour" : "Add more colours or sizes"}</p>}
      {!grouped && !known && !accessory && <div className="grid gap-1.5 sm:max-w-md">
        <label htmlFor="variant-model" className="text-sm">Is this an Apple product? <span className="text-muted">Pick it to fill in its colours and sizes.</span></label>
        <select id="variant-model" value={picked} onChange={e => pickModel(e.target.value)} className={field}>
          <option value="">No, or not listed</option>
          {APPLE_FAMILIES.map(f => <optgroup key={f.id} label={f.label}>{f.models.map(m => <option key={m.name} value={m.name}>{m.name}</option>)}</optgroup>)}
        </select>
      </div>}

      <fieldset>
        <legend className="mb-2 text-sm">Colours</legend>
        <div className="flex flex-wrap gap-2">
          {colourList.map(c => <label key={c} className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${colours.includes(c) ? "border-accent" : "border-border opacity-50"}`}>
            <input type="checkbox" className="sr-only" checked={colours.includes(c)} onChange={() => setColours(toggled(colours, c))} />
            <span className="h-4 w-4 rounded-full border border-black/15" style={{ background: colourSwatch(c) }} />{c}
          </label>)}
          <AddOwn placeholder="Other colour" onAdd={c => {
            const value = colourList.find(v => same(v, c)) ?? c;
            if (!colourList.includes(value)) setColourList([...colourList, value]);
            if (!colours.includes(value)) setColours([...colours, value]);
          }} />
        </div>
      </fieldset>

      {(optionList.length > 0 || (!found && !accessory) || (found?.model.options.length ?? 0) > 0) && <fieldset>
        <legend className="mb-2 text-sm">{found?.family.optionTitle ?? "Sizes"} <span className="text-muted">(leave off if it has none)</span></legend>
        <div className="flex flex-wrap gap-2">
          {optionList.map(o => <label key={o} className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium ${options.includes(o) ? "border-accent" : "border-border opacity-50"}`}>
            <input type="checkbox" className="sr-only" checked={options.includes(o)} onChange={() => setOptions(toggled(options, o))} />{o}
          </label>)}
          <AddOwn placeholder={`Other, e.g. ${found?.family.optionExample || "256GB"}`} onAdd={o => {
            const value = optionList.find(v => same(v, o)) ?? o;
            if (!optionList.includes(value)) setOptionList([...optionList, value]);
            if (!options.includes(value)) setOptions([...options, value]);
          }} />
        </div>
      </fieldset>}

      {(fresh.length > 0 || (!grouped && keep)) && <div className="overflow-x-auto">
        <table className="ops-table min-w-[560px]">
          <thead><tr><th>New variant</th><th>Photo</th><th>Price (Rs.)</th><th>Stock</th></tr></thead>
          <tbody>
            {!grouped && keep && <tr>
              <td>{swatch(keep.colour)}{[keep.colour, keep.storage].filter(Boolean).join(" · ")} <em className="ml-1 text-xs text-muted not-italic">this one</em></td>
              <td><ColourPhotoInput colour={keep.colour} /></td>
              <td className="text-sm text-muted">{formatPrice(product.price)}</td>
              <td className="text-sm text-muted">{product.stock}</td>
            </tr>}
            {fresh.map(({ colour, storage }, i) => <tr key={key(colour, storage)}>
              <td>{swatch(colour)}{[colour, storage].filter(Boolean).join(" · ")}</td>
              <td>{photoCell(colour, !(keep && !grouped && keep.colour === colour) && fresh.findIndex(f => f.colour === colour) === i)}</td>
              <td><input type="number" min="1" max="99999999" aria-label={`Price for ${storage || colour}`} value={prices[storage] ?? ""} placeholder={String(priceFor(storage) || "Rs.")} required={!priceFor(storage)} onChange={e => setPrices({ ...prices, [storage]: e.target.value })} className={`${field} w-32`} /></td>
              <td><input type="number" min="0" max="100000" aria-label={`Stock for ${colour} ${storage}`.trim()} value={stock[key(colour, storage)] ?? ""} placeholder="0" onChange={e => setStock({ ...stock, [key(colour, storage)]: e.target.value })} className={`${field} w-24`} /></td>
            </tr>)}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-muted">One price per size, shared by every colour.</p>
      </div>}

      <div className="flex items-center gap-3">
        <button type="submit" className="ops-button ops-primary" disabled={pending || !keep || (grouped && fresh.length === 0)}>{pending ? "Saving…" : grouped ? "Add these" : accessory ? "Save case colours" : "Save colours and sizes"}</button>
        {message && <p className={`text-sm ${message.ok ? "text-green-700" : "text-red-700"}`} role="status">{message.text}</p>}
      </div>
    </form>
  </section>;
}
