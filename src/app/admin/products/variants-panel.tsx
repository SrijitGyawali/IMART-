"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { IPHONE_CATALOG, colourSwatch } from "@/lib/iphone-catalog";
import { addProductVariants } from "./variant-actions";

type Sibling = { id: string; name: string; color: string | null; storage: string | null; price: number; stock: number };
const field = "w-full rounded-lg border border-border bg-white px-2.5 py-2 text-sm outline-none focus:border-accent";
const split = (v: string | null | undefined) => (v ?? "").split(/[,/]/).map(s => s.trim()).filter(Boolean);

export function VariantsPanel({ product, siblings }: {
  product: { id: string; model: string | null; color: string | null; storage: string | null; price: number };
  siblings: Sibling[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const model = product.model?.trim();
  const spec = model ? IPHONE_CATALOG[model] ?? IPHONE_CATALOG[`iPhone ${model.replace(/^iphone\s*/i, "")}`] : undefined;
  const ownColours = split(product.color);
  const ownStorages = split(product.storage).map(s => (/^\d+$/.test(s) ? `${s}GB` : s));
  const [options, setOptions] = useState<string[]>([...new Set([...ownColours, ...(spec?.colours ?? []), "Black", "White"])]);
  const [colours, setColours] = useState<string[]>(ownColours.length ? ownColours : []);
  const [storageText, setStorageText] = useState(ownStorages.join(", "));
  const [custom, setCustom] = useState("");
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [stock, setStock] = useState<Record<string, string>>({});
  const storages = [...new Set(storageText.split(",").map(s => s.trim()).filter(Boolean))];
  const storageList = storages.length ? storages : [""];
  const combos = colours.flatMap(c => storageList.map(s => ({ colour: c, storage: s })));
  const [keep, ...rest] = combos;
  const key = (c: string, s: string) => `${c}|${s}`;

  function save() {
    if (!keep) return;
    setMessage(null);
    start(async () => {
      const res = await addProductVariants(product.id, {
        keepColour: keep.colour, keepStorage: keep.storage,
        combos: rest.map(({ colour, storage }) => ({ colour, storage, price: Number(prices[storage] || product.price), stock: Number(stock[key(colour, storage)] || 0) })),
      });
      if (res.ok) { setMessage({ ok: true, text: `Saved. ${res.created} new variant${res.created === 1 ? "" : "s"} created.` }); router.refresh(); }
      else setMessage({ ok: false, text: res.error });
    });
  }

  return <section className="mb-6 grid gap-4 rounded-xl border border-border bg-white p-5" aria-labelledby="variants-heading">
    <div>
      <h2 id="variants-heading" className="font-semibold">Colours &amp; storage</h2>
      <p className="mt-1 text-sm text-muted">Each colour and storage becomes its own listing with its own stock, linked so customers see one product with a colour and capacity chooser.</p>
    </div>

    {siblings.length > 0 && <div>
      <p className="mb-2 text-sm font-semibold">Linked variants</p>
      <div className="flex flex-wrap gap-2">
        {siblings.map(s => <Link key={s.id} href={`/admin/products/${s.id}/edit`} className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:border-accent">
          {s.color && <span className="h-3 w-3 rounded-full border border-black/15" style={{ background: colourSwatch(s.color) }} />}
          {[s.color, s.storage].filter(Boolean).join(" · ") || s.name} <span className="text-muted">({s.stock})</span>
        </Link>)}
      </div>
    </div>}

    <fieldset>
      <legend className="mb-2 text-sm font-semibold">Colours</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(c => <label key={c} className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${colours.includes(c) ? "border-accent" : "border-border opacity-50"}`}>
          <input type="checkbox" className="sr-only" checked={colours.includes(c)} onChange={() => setColours(colours.includes(c) ? colours.filter(x => x !== c) : [...colours, c])} />
          <span className="h-4 w-4 rounded-full border border-black/15" style={{ background: colourSwatch(c) }} />{c}
        </label>)}
        <span className="flex items-center gap-1">
          <input value={custom} onChange={e => setCustom(e.target.value)} placeholder="Other colour" className={`${field} w-32 py-1.5 text-xs`} />
          <button type="button" className="ops-button" disabled={!custom.trim()} onClick={() => { const c = custom.trim(); if (!options.includes(c)) setOptions([...options, c]); if (!colours.includes(c)) setColours([...colours, c]); setCustom(""); }}>Add</button>
        </span>
      </div>
    </fieldset>

    <div className="grid gap-1.5 sm:max-w-md">
      <label htmlFor="variant-storages" className="text-sm font-semibold">Storage options <span className="font-normal text-muted">(comma separated, leave empty for none)</span></label>
      <input id="variant-storages" value={storageText} onChange={e => setStorageText(e.target.value)} placeholder={spec ? spec.storage.join(", ") : "128GB, 256GB"} className={field} />
    </div>

    {combos.length > 0 && <div className="overflow-x-auto">
      <table className="ops-table min-w-[460px]">
        <thead><tr><th>Variant</th><th>Price (Rs.)</th><th>Stock</th></tr></thead>
        <tbody>{combos.map(({ colour, storage }, i) => <tr key={key(colour, storage)}>
          <td className="whitespace-nowrap"><span className="mr-2 inline-block h-3 w-3 rounded-full border border-black/15 align-middle" style={{ background: colourSwatch(colour) }} />{[colour, storage].filter(Boolean).join(" · ")}{i === 0 && <em className="ml-2 text-xs text-muted not-italic">this listing</em>}</td>
          <td>{i === 0 ? <span className="text-sm text-muted">{product.price}</span> : <input type="number" min="1" aria-label={`Price for ${storage || colour}`} value={prices[storage] ?? ""} placeholder={String(product.price)} onChange={e => setPrices({ ...prices, [storage]: e.target.value })} className={`${field} w-32`} />}</td>
          <td>{i === 0 ? <span className="text-sm text-muted">use Adjust stock</span> : <input type="number" min="0" aria-label={`Stock for ${colour} ${storage}`} value={stock[key(colour, storage)] ?? "0"} onChange={e => setStock({ ...stock, [key(colour, storage)]: e.target.value })} className={`${field} w-24`} />}</td>
        </tr>)}</tbody>
      </table>
      <p className="mt-2 text-xs text-muted">Price is per storage size. Variants that already exist are skipped. New variants copy this listing&apos;s photos; open each one to upload its own colour photo.</p>
    </div>}

    <div className="flex items-center gap-3">
      <button type="button" className="ops-button ops-primary" disabled={pending || !keep} onClick={save}>{pending ? "Saving…" : "Save colours & storage"}</button>
      {message && <p className={`text-sm ${message.ok ? "text-green-700" : "text-red-700"}`} role="status">{message.text}</p>}
    </div>
  </section>;
}
