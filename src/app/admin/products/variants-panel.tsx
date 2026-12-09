"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { IPHONE_CATALOG, colourSwatch } from "@/lib/iphone-catalog";
import { formatPrice } from "@/lib/format";
import { shrinkAllImages } from "@/lib/shrink-image";
import { addProductVariants, setVariantPhoto } from "./variant-actions";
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

export function VariantsPanel({ product, siblings }: {
  product: Variant & { model: string | null };
  siblings: Variant[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const model = product.model?.trim();
  const spec = model ? IPHONE_CATALOG[model] ?? IPHONE_CATALOG[`iPhone ${model.replace(/^iphone\s*/i, "")}`] : undefined;
  const grouped = siblings.length > 0;
  const all = [product, ...siblings];
  const existing = new Set(all.map(v => `${(v.color ?? "").toLowerCase()}|${(v.storage ?? "").toLowerCase()}`));

  const ownColours = grouped ? [] : split(product.color);
  const ownStorages = split(product.storage).map(s => (/^\d+$/.test(s) ? `${s}GB` : s));
  const [options, setOptions] = useState<string[]>([...new Set([...ownColours, ...all.map(v => v.color ?? "").filter(Boolean), ...(spec?.colours ?? []), "Black", "White"])]);
  const [colours, setColours] = useState<string[]>(ownColours);
  const [storageText, setStorageText] = useState(grouped ? [...new Set(all.map(v => v.storage ?? "").filter(Boolean))].join(", ") : ownStorages.join(", "));
  const [custom, setCustom] = useState("");
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [stock, setStock] = useState<Record<string, string>>({});
  const storages = [...new Set(storageText.split(",").map(s => s.trim()).filter(Boolean))];
  const storageList = storages.length ? storages : [""];
  const key = (c: string, s: string) => `${c}|${s}`;

  const combos = colours.flatMap(c => storageList.map(s => ({ colour: c, storage: s })));
  const keep = grouped ? { colour: product.color ?? "", storage: product.storage ?? "" } : combos[0];
  const fresh = (grouped ? combos : combos.slice(1)).filter(c => !existing.has(`${c.colour.toLowerCase()}|${c.storage.toLowerCase()}`));

  function save(form: HTMLFormElement) {
    if (!keep) return;
    setMessage(null);
    const fd = new FormData(form);
    fd.set("payload", JSON.stringify({
      keepColour: keep.colour, keepStorage: keep.storage,
      combos: fresh.map(({ colour, storage }) => ({ colour, storage, price: Number(prices[storage] || product.price), stock: Number(stock[key(colour, storage)] || 0) })),
    }));
    start(async () => {
      try { await shrinkAllImages(fd); } catch (err) { setMessage({ ok: false, text: err instanceof Error ? err.message : "A photo could not be read." }); return; }
      const res = await addProductVariants(product.id, fd);
      if (res.ok) {
        setMessage({ ok: true, text: res.created ? `Saved. ${res.created} new variant${res.created === 1 ? "" : "s"} created.` : "Saved." });
        setColours([]);
        router.refresh();
      } else setMessage({ ok: false, text: res.error });
    });
  }

  return <section className="mb-6 grid gap-5 rounded-xl border border-border bg-white p-5" aria-labelledby="variants-heading">
    <div>
      <h2 id="variants-heading" className="font-semibold">Colours &amp; storage</h2>
      <p className="mt-1 text-sm text-muted">Each colour has its own photo, price and stock. Customers see one product and pick the colour.</p>
    </div>

    {grouped && <div className="overflow-x-auto">
      <table className="ops-table min-w-[560px]">
        <thead><tr><th>Variant</th><th>Photo</th><th>Price</th><th>Stock</th><th></th></tr></thead>
        <tbody>{all.map(v => <tr key={v.id}>
          <td className="whitespace-nowrap">
            {v.color && <span className="mr-2 inline-block h-3 w-3 rounded-full border border-black/15 align-middle" style={{ background: colourSwatch(v.color) }} />}
            {[v.color, v.storage].filter(Boolean).join(" · ") || v.name}
            {v.id === product.id && <em className="ml-2 text-xs text-muted not-italic">this one</em>}
          </td>
          <td><VariantPhoto variant={v} /></td>
          <td className="tabular-nums">{formatPrice(v.price)}</td>
          <td className="tabular-nums">{v.stock}</td>
          <td>{v.id !== product.id && <Link href={`/admin/products/${v.id}/edit`} className="text-sm text-accent">Edit →</Link>}</td>
        </tr>)}</tbody>
      </table>
      <p className="mt-2 text-xs text-muted">“Change photo” sets the photo customers see when they pick that colour. Use Edit to change a variant&apos;s price, stock or other photos.</p>
    </div>}

    <form onSubmit={e => { e.preventDefault(); save(e.currentTarget); }} className="grid gap-4 border-t border-border pt-4">
      <p className="text-sm font-semibold">{grouped ? "Add more colours or storage" : "Set up colours"}</p>
      <div className="flex flex-wrap gap-2">
        {options.filter(c => !grouped || !all.some(v => v.color === c) || storages.length > 1).map(c => <label key={c} className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${colours.includes(c) ? "border-accent" : "border-border opacity-50"}`}>
          <input type="checkbox" className="sr-only" checked={colours.includes(c)} onChange={() => setColours(colours.includes(c) ? colours.filter(x => x !== c) : [...colours, c])} />
          <span className="h-4 w-4 rounded-full border border-black/15" style={{ background: colourSwatch(c) }} />{c}
        </label>)}
        <span className="flex items-center gap-1">
          <input value={custom} onChange={e => setCustom(e.target.value)} placeholder="Other colour" className={`${field} w-32 py-1.5 text-xs`} />
          <button type="button" className="ops-button" disabled={!custom.trim()} onClick={() => { const c = custom.trim(); if (!options.includes(c)) setOptions([...options, c]); if (!colours.includes(c)) setColours([...colours, c]); setCustom(""); }}>Add</button>
        </span>
      </div>

      <div className="grid gap-1.5 sm:max-w-md">
        <label htmlFor="variant-storages" className="text-sm">Storage options <span className="text-muted">(comma separated, leave empty for none)</span></label>
        <input id="variant-storages" value={storageText} onChange={e => setStorageText(e.target.value)} placeholder={spec ? spec.storage.join(", ") : "128GB, 256GB"} className={field} />
      </div>

      {(fresh.length > 0 || (!grouped && keep)) && <div className="overflow-x-auto">
        <table className="ops-table min-w-[560px]">
          <thead><tr><th>Variant</th><th>Photo of this colour</th><th>Price (Rs.)</th><th>Stock</th></tr></thead>
          <tbody>
            {!grouped && keep && <tr>
              <td className="whitespace-nowrap"><span className="mr-2 inline-block h-3 w-3 rounded-full border border-black/15 align-middle" style={{ background: colourSwatch(keep.colour) }} />{[keep.colour, keep.storage].filter(Boolean).join(" · ")} <em className="ml-1 text-xs text-muted not-italic">this one</em></td>
              <td><ColourPhotoInput colour={keep.colour} /></td>
              <td className="text-sm text-muted">{formatPrice(product.price)}</td>
              <td className="text-sm text-muted">{product.stock} (use Adjust stock)</td>
            </tr>}
            {fresh.map(({ colour, storage }) => <tr key={key(colour, storage)}>
              <td className="whitespace-nowrap"><span className="mr-2 inline-block h-3 w-3 rounded-full border border-black/15 align-middle" style={{ background: colourSwatch(colour) }} />{[colour, storage].filter(Boolean).join(" · ")}</td>
              <td>{fresh.findIndex(f => f.colour === colour) === fresh.findIndex(f => f.colour === colour && f.storage === storage) ? <ColourPhotoInput colour={colour} /> : <span className="text-xs text-muted">same as above</span>}</td>
              <td><input type="number" min="1" aria-label={`Price for ${storage || colour}`} value={prices[storage] ?? ""} placeholder={String(product.price)} onChange={e => setPrices({ ...prices, [storage]: e.target.value })} className={`${field} w-32`} /></td>
              <td><input type="number" min="0" aria-label={`Stock for ${colour} ${storage}`} value={stock[key(colour, storage)] ?? "0"} onChange={e => setStock({ ...stock, [key(colour, storage)]: e.target.value })} className={`${field} w-24`} /></td>
            </tr>)}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-muted">Price is per storage size. This listing&apos;s other photos are added after each colour&apos;s own photo.</p>
      </div>}

      <div className="flex items-center gap-3">
        <button type="submit" className="ops-button ops-primary" disabled={pending || !keep || (grouped && fresh.length === 0)}>{pending ? "Saving…" : grouped ? "Add these variants" : "Save colours"}</button>
        {message && <p className={`text-sm ${message.ok ? "text-green-700" : "text-red-700"}`} role="status">{message.text}</p>}
      </div>
    </form>
  </section>;
}
