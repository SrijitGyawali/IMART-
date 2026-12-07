"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { StoreIcon } from "@/components/store-icon";
import { formatPrice } from "@/lib/format";
import { inventoryPath } from "@/lib/admin-inventory";
import { deleteProducts, setProductsVisibility } from "../actions";
import { SelectionToolbar, useBulkSelection } from "../bulk-selection";

export type InventoryRow = {
  id: string;
  name: string;
  brand: string | null;
  cover: string | null;
  sku: string | null;
  barcode: string | null;
  price: number;
  stock: number;
  min_stock: number;
  active: boolean;
  featured: boolean;
};

function StockBadge({ stock, minimum }: { stock: number; minimum: number }) {
  if (stock <= 0) return <span className="ops-status" data-tone="danger">Out of stock</span>;
  if (stock <= minimum) return <span className="ops-status" data-tone="warning">{stock} · Low stock</span>;
  return <span className="tabular-nums">{stock}</span>;
}
export function InventoryTable({ products, returnQuery, empty }: { products: InventoryRow[]; returnQuery: string; empty: ReactNode }) {
  const selection = useBulkSelection(products.map(product => product.id));
  const { selecting, checked, pending, toggle, apply } = selection;
  const picked = products.filter(row => checked.has(row.id));
  const canHide = picked.some(row => row.active);
  const canPublish = picked.some(row => !row.active && row.price > 0);
  const missingPrice = picked.filter(row => !row.active && row.price <= 0).length;

  function update(active: boolean) {
    const targets = picked.filter(row => row.active !== active && (!active || row.price > 0)).map(row => row.id);
    apply(ids => setProductsVisibility(ids, active), (changed, requested) => {
      const result = `${changed} ${changed === 1 ? "product" : "products"} ${active ? "published" : "hidden"}.`;
      const changedSinceSelection = requested === changed ? "" : " Some listings had already changed.";
      const skipped = active && missingPrice > 0 ? ` ${missingPrice} without a selling price stayed hidden.` : "";
      return result + changedSinceSelection + skipped;
    }, undefined, targets);
  }

  function remove() {
    const n = picked.length;
    apply(deleteProducts, changed => `${changed} ${changed === 1 ? "product" : "products"} deleted.`,
      `Delete ${n} ${n === 1 ? "product" : "products"}? This can't be undone.`);
  }

  return <>
    <SelectionToolbar selection={selection} visibleCount={products.length} label="Product selection">
      <button type="button" className="ops-button" onClick={() => update(false)} disabled={pending || !canHide}>Hide selected</button>
      <button type="button" className="ops-button" onClick={() => update(true)} disabled={pending || !canPublish}>Publish selected</button>
      <button type="button" className="ops-button text-red-700" onClick={remove} disabled={pending || picked.length === 0}>Delete selected</button>
      {missingPrice > 0 && <span className="ops-count">{missingPrice} {missingPrice === 1 ? "needs" : "need"} a selling price to publish.</span>}
    </SelectionToolbar>
    {products.length === 0 ? empty : <table className="ops-table">
      <thead><tr>
        <th scope="col">Product</th><th scope="col">SKU / Barcode</th><th scope="col">Price</th>
        <th scope="col">Stock</th><th scope="col">Listing</th>
      </tr></thead>
      <tbody>{products.map(row => {
        const identity = <>
          <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-neutral-100">
            {row.cover ? <Image src={row.cover} alt="" fill sizes="40px" className="object-contain p-0.5" /> : <StoreIcon name="bag" className="text-neutral-400" />}
          </span>
          <span>{row.name}{row.brand && <span className="block text-xs font-normal text-neutral-600">{row.brand}</span>}</span>
        </>;
        return <tr key={row.id} className={selecting && checked.has(row.id) ? "ops-selected" : undefined}>
          <td>
            {selecting ? (
              <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
                <input type="checkbox" checked={checked.has(row.id)} disabled={pending} onChange={() => toggle(row.id)} aria-label={`Select ${row.name}`} className="ops-selection-check" />
                {identity}
              </label>
            ) : (
              <Link href={`${inventoryPath}/${row.id}/edit${returnQuery}`} prefetch={false} className="ops-identity flex items-center gap-3 font-semibold">{identity}</Link>
            )}
          </td>
          <td className="text-neutral-600">{row.sku || row.barcode || "—"}</td>
          <td className="whitespace-nowrap tabular-nums">{formatPrice(row.price)}</td>
          <td><StockBadge stock={row.stock} minimum={row.min_stock} /></td>
          <td><div className="flex flex-wrap gap-1.5">
            <span className="ops-status" data-tone={row.active ? "success" : "neutral"}>{row.active ? "Published" : "Hidden"}</span>
            {row.featured && <span className="ops-status" data-tone="neutral">Featured</span>}
          </div></td>
        </tr>;
      })}</tbody>
    </table>}
  </>;
}
