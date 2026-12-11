"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveProduct, deleteProduct } from "../actions";
import { ListingMode, type ListingModeId } from "./listing-mode";
import { MAX_UPLOAD_BYTES, shrinkAllImages } from "@/lib/shrink-image";
import { appleProductName } from "@/lib/apple-catalog";
import type { ProductDraft } from "@/lib/admin-chat";
import type { Brand, Category, Product, Supplier } from "@/lib/types";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function ProductForm({
  product,
  draft,
  returnHref,
  categories,
  brands,
  suppliers,
}: {
  product: Product | null;
  draft?: ProductDraft;
  returnHref: string;
  categories: Category[];
  brands: Brand[];
  suppliers: Pick<Supplier, "id" | "name">[];
  allProducts?: Pick<Product, "id" | "name" | "color" | "storage">[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [keptImages, setKeptImages] = useState<string[]>(
    product?.images ?? []
  );
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [mode, setMode] = useState<ListingModeId>(draft ? "single" : "matrix");
  const applePicker = !product && mode === "matrix";
  const multi = !product && (mode === "matrix" || mode === "colours" || mode === "case");
  const addingCase = !product && mode === "case";
  const nameRef = useRef<HTMLInputElement>(null);
  const autoName = useRef("");
  const slugRef = useRef<HTMLInputElement>(null);
  const draftBrand = brands.find(brand => brand.name.toLowerCase() === draft?.brand?.toLowerCase());
  const draftCategory = categories.find(category => category.name.toLowerCase() === draft?.category?.toLowerCase());
  const draftSpecs = draft?.specifications?.map(({ label, value }) => [label, value]);

  function handleNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!slugTouched && slugRef.current) {
      slugRef.current.value = slugify(e.target.value);
    }
  }

  function handleModel(model: string) {
    const input = nameRef.current;
    if (!input || (input.value.trim() && input.value !== autoName.current)) return;
    autoName.current = appleProductName(model);
    input.value = autoName.current;
    if (!slugTouched && slugRef.current) slugRef.current.value = slugify(autoName.current);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("kept_images", JSON.stringify(keptImages));
    if (draft) formData.delete("active");

    startTransition(async () => {
      let uploadBytes = 0;
      try {
        uploadBytes = await shrinkAllImages(formData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An image couldn't be prepared.");
        return;
      }
      if (uploadBytes > MAX_UPLOAD_BYTES) {
        setError("These photos are too large to upload together. Use fewer or smaller photos.");
        return;
      }
      const result = await saveProduct(product?.id ?? null, formData);
      if (result.ok) {
        router.push(returnHref);
        router.refresh();
      } else {
        setError(result.error ?? "Save failed");
      }
    });
  }

  function handleDelete() {
    if (!product) return;
    if (!confirm(`Delete "${product.name}"? This cannot be undone.`)) return;

    startTransition(async () => {
      const result = await deleteProduct(product.id);
      if (result.ok) {
        router.push(returnHref);
        router.refresh();
      } else {
        setError(result.error ?? "Delete failed");
      }
    });
  }

  const inputClass =
    "w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none transition placeholder:text-muted focus:border-accent";

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pb-16">
      {!product && <ListingMode mode={mode} onChange={setMode} onModel={handleModel} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm">
            Name
          </label>
          <input
            id="name"
            name="name"
            ref={nameRef}
            required
            defaultValue={product?.name ?? draft?.name}
            onChange={handleNameChange}
            placeholder="Product name"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="slug" className="mb-1.5 block text-sm">
            Web address <span className="text-muted">(fills in by itself)</span>
          </label>
          <input
            id="slug"
            name="slug"
            required
            ref={slugRef}
            defaultValue={product?.slug ?? (draft ? slugify(draft.name) : undefined)}
            onChange={() => setSlugTouched(true)}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            placeholder="product-name"
            className={inputClass}
          />
        </div>
      </div>

      {!applePicker && <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <label htmlFor="price" className="mb-1.5 block text-sm">
            Price (Rs.)
          </label>
          <input
            id="price"
            name="price"
            required
            type="number"
            min="0"
            step="0.01"
            defaultValue={product?.price ?? draft?.price}
            placeholder="185000"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="compare_at_price" className="mb-1.5 block text-sm">
            Comparison price (Rs.)
          </label>
          <input
            id="compare_at_price"
            name="compare_at_price"
            type="number"
            min="0"
            max="99999999.99"
            step="0.01"
            defaultValue={product?.compare_at_price ?? ""}
            className={inputClass}
          />
          <p className="mt-1 text-xs text-muted">Optional previous price. Must be higher than the selling price.</p>
        </div>
        {!product && <div>
          <label htmlFor="stock" className="mb-1.5 block text-sm">
            Opening stock
          </label>
          <input
            id="stock"
            name="stock"
            required
            type="number"
            min="0"
            step="1"
            defaultValue={draft ? draft.stock : 1}
            className={inputClass}
          />
        </div>}
        {!addingCase && <div>
          <label htmlFor="category_id" className="mb-1.5 block text-sm">
            Category
          </label>
          <select
            id="category_id"
            name="category_id"
            defaultValue={product?.category_id ?? draftCategory?.id ?? ""}
            className={inputClass}
          >
            <option value="">— None —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>}
      </div>}

      <input type="hidden" name="color" value={product?.color ?? draft?.color ?? ""} />
      <input type="hidden" name="storage" value={product?.storage ?? draft?.storage ?? ""} />
      <input type="hidden" name="ram" value={product?.ram ?? ""} />
      <input type="hidden" name="sku" value={product?.sku ?? draft?.sku ?? ""} />
      <input type="hidden" name="barcode" value={product?.barcode ?? ""} />
      {product?.imei_tracked && <input type="hidden" name="imei_tracked" value="on" />}
      <input type="hidden" name="specifications" value={product?.specifications && Object.keys(product.specifications).length > 0 ? JSON.stringify(product.specifications) : draftSpecs?.length ? JSON.stringify(Object.fromEntries(draftSpecs)) : ""} />

      {!applePicker && <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label htmlFor="brand_id" className="mb-1.5 block text-sm">Brand</label>
            <select id="brand_id" name="brand_id" defaultValue={product?.brand_id ?? draftBrand?.id ?? ""} className={inputClass}>
              <option value="">— None —</option>
              {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          {!addingCase && <div>
            <label htmlFor="model" className="mb-1.5 block text-sm">Model <span className="text-muted">(optional)</span></label>
            <input id="model" name="model" defaultValue={product?.model?.trim() ?? draft?.model} placeholder="iPhone 16" className={inputClass} />
          </div>}
      </div>}

      <div>
        <label htmlFor="description" className="mb-1.5 block text-sm">
          Description {applePicker && <span className="text-muted">(optional)</span>}
        </label>
        <textarea
          id="description"
          name="description"
          rows={5}
          defaultValue={product?.description ?? draft?.description}
          placeholder="Condition, warranty, what's included…"
          className={inputClass}
        />
      </div>

      {keptImages.length > 0 && (
        <div>
          <p className="mb-1.5 text-sm">Current images</p>
          <div className="flex flex-wrap gap-3">
            {keptImages.map((img) => (
              <div
                key={img}
                className="relative h-24 w-24 overflow-hidden rounded-xl bg-surface"
              >
                <Image
                  src={img}
                  alt=""
                  fill
                  sizes="96px"
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setKeptImages((prev) => prev.filter((i) => i !== img))
                  }
                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-bg/80 text-xs backdrop-blur transition hover:bg-red-500"
                  aria-label="Remove image"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <label htmlFor="new_images" className="mb-1.5 block text-sm">
          {multi ? "Extra photos (optional)" : keptImages.length > 0 ? "Add more images" : "Images"}
        </label>
        <input
          id="new_images"
          name="new_images"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="w-full rounded-xl border border-dashed border-border bg-surface px-4 py-6 text-sm text-muted file:mr-4 file:rounded-full file:border-0 file:bg-accent file:px-4 file:py-1.5 file:text-sm file:font-semibold file:text-white"
        />
        <p className="mt-1 text-xs text-muted">
          {multi ? "Optional photos shown after the colour photos, such as a group photo or the box." : "JPG, PNG or WebP. Large photos are resized automatically. First image is the cover."}
        </p>
      </div>

      <details open={Boolean(product)} className="rounded-xl border border-border bg-white p-4">
        <summary className="cursor-pointer text-sm font-semibold">Warranty, cost and supplier <span className="font-normal text-muted">(optional)</span></summary>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="warranty_months" className="mb-1.5 block text-sm">Warranty (months)</label>
          <input id="warranty_months" name="warranty_months" type="number" min="0" step="1" defaultValue={product?.warranty_months ?? (draft ? 0 : 12)} className={inputClass} />
        </div>
        <div>
          <label htmlFor="purchase_price" className="mb-1.5 block text-sm">
            Purchase price (Rs.)
          </label>
          <input
            id="purchase_price"
            name="purchase_price"
            type="number"
            min="0"
            step="1"
            defaultValue={product?.purchase_price ?? 0}
            className={inputClass}
          />
          <p className="mt-1 text-xs text-muted">Used for profit reports</p>
        </div>
        <div>
          <label htmlFor="min_stock" className="mb-1.5 block text-sm">
            Low stock threshold
          </label>
          <input
            id="min_stock"
            name="min_stock"
            type="number"
            min="0"
            step="1"
            defaultValue={product?.min_stock ?? 2}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="supplier_id" className="mb-1.5 block text-sm">
            Supplier
          </label>
          <select
            id="supplier_id"
            name="supplier_id"
            defaultValue={product?.supplier_id ?? ""}
            className={inputClass}
          >
            <option value="">— None —</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      </details>

      <div className="flex gap-6">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="featured"
            defaultChecked={product?.featured ?? false}
            className="h-4 w-4 accent-[#0071E3]"
          />
          Featured on homepage
        </label>
        {!product && !draft && <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="active"
            defaultChecked
            className="h-4 w-4 accent-[#0071E3]"
          />
          Visible in store
        </label>}
      </div>

      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-accent px-8 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Saving…" : draft ? "Save draft" : product ? "Save changes" : "Create product"}
        </button>
        {product && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={pending}
            className="text-sm text-red-600 underline-offset-2 transition hover:underline disabled:opacity-50"
          >
            Delete product
          </button>
        )}
      </div>
    </form>
  );
}
