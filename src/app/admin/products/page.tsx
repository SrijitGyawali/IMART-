import Link from "next/link";
import { redirect } from "next/navigation";
import { StoreIcon } from "@/components/store-icon";
import { inventoryBrandFilter, inventoryBrands, inventoryHref, inventoryPath, parseInventoryFilters } from "@/lib/admin-inventory";
import { isStorefrontId } from "@/lib/storefront/validation";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/lib/types";
import { InventoryTable } from "./inventory-table";

export const dynamic = "force-dynamic";

const pageSize = 50;
type ProductRow = Pick<Product, "id" | "name" | "images" | "sku" | "barcode" | "price" | "stock" | "min_stock" | "active" | "featured"> & {
  brand: { name: string } | null;
  source_brand: string | null;
};

async function readSourceBrands(supabase: Awaited<ReturnType<typeof createClient>>) {
  const names = new Set<string>();
  const size = 500;
  for (let offset = 0; ; offset += size) {
    const { data, error } = await supabase.from("products").select("source_brand:specifications->>Brand")
      .is("brand_id", null).not("specifications->>Brand", "is", null).order("id").range(offset, offset + size - 1);
    if (error) return { names: [...names], error };
    for (const row of data) if (row.source_brand) names.add(row.source_brand);
    if (data.length < size) return { names: [...names], error: null };
  }
}

export default async function AdminProductsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseInventoryFilters(params);
  const { q: term, brand, status, stock, page } = filters;
  const returnQuery = inventoryHref(filters).slice(inventoryPath.length);
  if (typeof params.selected === "string" && isStorefrontId(params.selected)) {
    redirect(`${inventoryPath}/${params.selected}/edit${returnQuery}`);
  }

  const supabase = await createClient();
  const [linkedBrands, sourceBrands] = await Promise.all([
    supabase.from("brands").select("id,name").order("name"),
    readSourceBrands(supabase),
  ]);
  const brandsUnavailable = Boolean(linkedBrands.error || sourceBrands.error);
  const brandOptions = inventoryBrands(linkedBrands.data ?? [], sourceBrands.names);
  const selectedBrand = brandOptions.find(option => option.key === brand);
  const validBrand = !brand || selectedBrand;
  let query = supabase.from("products")
    .select("id,name,images,sku,barcode,price,stock,min_stock,active,featured,brand:brands(name),source_brand:specifications->>Brand", { count: "exact" })
    .order("created_at", { ascending: false }).order("id");
  if (term) {
    const pattern = JSON.stringify(`%${term.replace(/[%_\\]/g, "\\$&")}%`);
    query = query.or(`name.ilike.${pattern},sku.ilike.${pattern},barcode.ilike.${pattern}`);
  }
  if (status) query = query.eq("active", status === "active");
  if (stock === "out") query = query.lte("stock", 0);
  if (stock === "in") query = query.gt("stock", 0);
  if (selectedBrand) query = query.or(inventoryBrandFilter(selectedBrand));
  const { data, count, error } = validBrand
    ? await query.range((page - 1) * pageSize, page * pageSize - 1).overrideTypes<ProductRow[], { merge: false }>()
    : { data: [], count: 0, error: null };
  if (page > 1 && error?.code === "PGRST103") redirect(inventoryHref(filters, 1));
  const products = data ?? [];
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));
  const hasFilters = term || brand || stock || status;

  return (
    <main className="ops-page">
      <header className="ops-page-heading">
        <div>
          <h1>Inventory</h1>
          <p className="ops-subtitle">Manage products, stock levels, and storefront visibility.</p>
        </div>
        <Link href={`${inventoryPath}/new${returnQuery}`} className="ops-button ops-primary">
          <StoreIcon name="plus" width={17} height={17} /> Add product
        </Link>
      </header>
      <form key={JSON.stringify(filters)} className="ops-filters" action={inventoryPath}>
        <label className="relative">
          <span className="sr-only">Search by product name, SKU, or barcode</span>
          <StoreIcon name="search" width={17} height={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-500" />
          <input className="w-full pl-9!" name="q" defaultValue={term} maxLength={100} type="search" placeholder="Search name, SKU, or barcode" />
        </label>
        <label>
          <span className="sr-only">Brand</span>
          <select name="brand" defaultValue={brand} className="max-w-52!">
            <option value="">All brands</option>
            {!validBrand && <option value={brand}>{brand}</option>}
            {brandOptions.map(option => <option key={option.key} value={option.key}>{option.name}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Stock availability</span>
          <select name="stock" defaultValue={stock}>
            <option value="">Any stock level</option>
            <option value="in">In stock</option>
            <option value="out">Out of stock</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Storefront visibility</span>
          <select name="status" defaultValue={status}>
            <option value="">All listings</option>
            <option value="active">Published</option>
            <option value="draft">Hidden</option>
          </select>
        </label>
        <button className="ops-button" type="submit">Search</button>
        {hasFilters && <Link href={inventoryPath} className="ops-button">Clear filters</Link>}
      </form>
      {brandsUnavailable && <p role="status" className="ops-subtitle mb-3">Some brand options could not be loaded.</p>}
      <div className="ops-table-wrap">
        <div className="flex items-center gap-2 px-4 py-3">
          <h2 className="font-semibold">Products</h2>
          {count !== null && <span className="ops-count">{count}</span>}
        </div>
        {error ? (
          <p role="alert" className="ops-empty p-4 text-sm">Products could not be loaded.{" "}
            <Link href={inventoryHref(filters, 1)} className="underline">Return to the first page</Link>
          </p>
        ) : (
          <InventoryTable key={returnQuery} returnQuery={returnQuery}
            products={products.map(({ images, brand, source_brand, ...row }) => ({
              ...row,
              brand: brand?.name || source_brand,
              cover: images[0] ?? null,
              sku: row.sku ?? null,
              barcode: row.barcode ?? null,
              min_stock: row.min_stock ?? 2,
            }))}
            empty={<p className="ops-empty p-4 text-sm">
              {hasFilters ? "No products match your filters." : "No products on this page."}
              {page > 1 && <> <Link href={inventoryHref(filters, 1)} className="underline">Return to the first page</Link></>}
            </p>}
          />
        )}
        {!error && products.length > 0 && (
          <nav className="ops-table-footer flex flex-wrap items-center gap-3 px-4 py-3 text-sm" aria-label="Product pages">
            <span className="mr-auto text-neutral-600">Page {page} of {totalPages}</span>
            {page > 1 && <Link className="ops-button" href={inventoryHref(filters, page - 1)}>Previous</Link>}
            {page < totalPages && <Link className="ops-button" href={inventoryHref(filters, page + 1)}>Next</Link>}
          </nav>
        )}
      </div>
    </main>
  );
}
