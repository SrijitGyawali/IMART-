"use client";

import Link from "next/link";
import { selectionLimit } from "@/lib/admin-selection";
import type { Brand } from "@/lib/types";
import { deleteBrands } from "../actions";
import { SelectionToolbar, useBulkSelection } from "../bulk-selection";

export function BrandTable({ brands }: { brands: Pick<Brand, "id" | "name" | "slug">[] }) {
  const selection = useBulkSelection(brands.map(brand => brand.id));
  const { selecting, checked, selected, pending, toggle, apply } = selection;

  function remove(ids: string[], label: string) {
    apply(deleteBrands, (changed, requested) => {
      const result = `${changed} ${changed === 1 ? "brand" : "brands"} removed.`;
      return changed === requested ? result : `${result} Some brands were already missing.`;
    }, `Remove ${label} from the brand directory? The products will stay in inventory without their brand link. This cannot be undone.`, ids);
  }

  return <div className="ops-table-wrap">
    <SelectionToolbar selection={selection} visibleCount={brands.length} label="Brand selection">
      <button type="button" className="ops-button text-red-700!" disabled={pending || !selected.length}
        onClick={() => remove(selected, `${selected.length} selected ${selected.length === 1 ? "brand" : "brands"}`)}>
        Remove selected
      </button>
    </SelectionToolbar>
    {brands.length === 0 ? <p className="p-4 text-sm text-muted">No brands yet.</p> : <table className="ops-table">
      <thead><tr>
        <th scope="col">Brand</th><th scope="col">Slug</th><th scope="col" className="text-right">Actions</th>
      </tr></thead>
      <tbody>{brands.map(brand => (
        <tr key={brand.id} className={selecting && checked.has(brand.id) ? "ops-selected" : undefined}>
          <td className="font-semibold">
            {selecting ? <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="checkbox" checked={checked.has(brand.id)}
                disabled={pending || (selected.length >= selectionLimit && !checked.has(brand.id))} onChange={() => toggle(brand.id)}
                aria-label={`Select ${brand.name}`} className="ops-selection-check" />
              {brand.name}
            </label> : brand.name}
          </td>
          <td className="text-muted">/{brand.slug}</td>
          <td>
            {!selecting && <div className="flex justify-end gap-3">
              <Link href={`/admin/brands/${brand.id}/edit`} className="ops-button">Edit</Link>
              <button type="button" className="ops-button text-red-700!" disabled={pending}
                onClick={() => remove([brand.id], `“${brand.name}”`)}>Remove</button>
            </div>}
          </td>
        </tr>
      ))}</tbody>
    </table>}
  </div>;
}
