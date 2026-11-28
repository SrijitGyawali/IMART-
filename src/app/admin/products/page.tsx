import Image from "next/image";
import Link from "next/link";
import { StoreIcon } from "@/components/store-icon";
import { formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/lib/types";
import { ProductVisibility, StockAdjust } from "./stock-adjust";

export const dynamic = "force-dynamic";

const productsPath = "/admin/products";
const pageSize = 50;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type ProductRow = Pick<Product, "id" | "name" | "images" | "sku" | "barcode" | "price" | "stock" | "min_stock" | "active" | "featured">;

function ProductPhoto({ product, large = false }: {
  product: Pick<Product, "name" | "images">;
  large?: boolean;
}) {
  return (
    <div className={large ? "relative grid h-40 place-items-center overflow-hidden rounded-lg bg-neutral-100" : "relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-neutral-100"}>
      {product.images?.[0] ? (
        <Image
          src={product.images[0]}
          alt={large ? product.name : ""}
          fill
          sizes={large ? "360px" : "40px"}
          className={large ? "object-contain p-3" : "object-contain p-0.5"}
        />
      ) : (
        <StoreIcon name="bag" className="text-neutral-400" />
      )}
    </div>
  );
}

function ProductStock({ product }: { product: Pick<Product, "stock" | "min_stock"> }) {
  if (product.stock <= 0) return <span className="ops-status" data-tone="danger">Out of stock</span>;
  if (product.stock <= (product.min_stock ?? 2)) {
    return <span className="ops-status" data-tone="warning">{product.stock} · Low stock</span>;
  }
  return <span className="tabular-nums">{product.stock}</span>;
}

function ProductFlags({ product }: { product: Pick<Product, "active" | "featured"> }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className="ops-status" data-tone={product.active ? "success" : "neutral"}>
        {product.active ? "Published" : "Hidden"}
      </span>
      {product.featured && <span className="ops-status" data-tone="neutral">Featured</span>}
    </div>
  );
}

function ProductDetails({ product, closeHref }: { product: Product; closeHref: string }) {
  const facts = [
    { label: "SKU", value: product.sku },
    { label: "Barcode", value: product.barcode },
    { label: "Model", value: product.model },
    { label: "Color", value: product.color },
    { label: "Storage", value: product.storage },
    { label: "RAM", value: product.ram },
    { label: "Warranty", value: product.warranty_months ? `${product.warranty_months} months` : null },
    { label: "IMEI tracking", value: product.imei_tracked ? "Enabled" : null },
  ].filter(({ value }) => value);
  const specifications = Object.entries(product.specifications ?? {});

  return (
    <aside id="product-details" className="ops-detail scroll-mt-20" aria-labelledby="product-detail-title">
      <header className="ops-detail-header">
        <h2 id="product-detail-title" className="font-semibold">Product details</h2>
        <Link href={closeHref} className="ops-icon-button" aria-label="Close product details" scroll={false}>
          <StoreIcon name="close" width={16} height={16} />
        </Link>
      </header>
      <div className="grid gap-4 p-4">
        <ProductPhoto product={product} large />
        <div className="grid gap-2">
          <h3 className="text-lg font-semibold leading-tight">{product.name}</h3>
          <ProductFlags product={product} />
        </div>
        <dl className="grid grid-cols-2 gap-3 border-y border-neutral-200 py-3 text-sm">
          <div><dt className="text-neutral-500">Price</dt><dd className="font-semibold tabular-nums">{formatPrice(product.price)}</dd></div>
          <div><dt className="text-neutral-500">Stock on hand</dt><dd className="font-semibold tabular-nums">{product.stock} units</dd></div>
        </dl>
        <StockAdjust productId={product.id} stock={product.stock} />
        <div className="flex flex-wrap gap-2 border-b border-neutral-200 pb-4">
          <Link href={`${productsPath}/${product.id}/edit`} className="ops-button">Edit product</Link>
          <ProductVisibility productId={product.id} active={product.active} />
        </div>
        {facts.length > 0 && (
          <dl className="grid grid-cols-2 gap-3 break-words text-sm">
            {facts.map(({ label, value }) => (
              <div key={label}><dt className="text-neutral-500">{label}</dt><dd className="font-medium">{value}</dd></div>
            ))}
          </dl>
        )}
        {product.description && (
          <section className="grid gap-1">
            <h4 className="text-sm font-semibold">Description</h4>
            <p className="whitespace-pre-line break-words text-sm text-neutral-600">{product.description}</p>
          </section>
        )}
        {specifications.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold">Specifications</summary>
            <dl className="mt-2 grid gap-2 break-words">
              {specifications.map(([label, value]) => (
                <div key={label}><dt className="text-neutral-500">{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          </details>
        )}
      </div>
    </aside>
  );
}

export default async function AdminProductsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const term = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const status = params.status === "draft" || params.status === "active" ? params.status : "";
  const stock = params.stock === "out" || params.stock === "in" ? params.stock : "";
  const desiredPage = typeof params.page === "string" ? Number(params.page) : 1;
  const page = Number.isSafeInteger(desiredPage) ? Math.min(10000, Math.max(1, desiredPage)) : 1;
  const selectedId = typeof params.selected === "string" && uuid.test(params.selected) ? params.selected.toLowerCase() : null;
  const supabase = await createClient();
  let query = supabase
    .from("products")
    .select("id,name,images,sku,barcode,price,stock,min_stock,active,featured", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id");
  if (term) {
    const pattern = JSON.stringify(`%${term.replace(/[%_\\]/g, "\\$&")}%`);
    query = query.or(`name.ilike.${pattern},sku.ilike.${pattern},barcode.ilike.${pattern}`);
  }
  if (status) query = query.eq("active", status === "active");
  if (stock === "out") query = query.lte("stock", 0);
  if (stock === "in") query = query.gt("stock", 0);
  const [{ data, count, error }, selected] = await Promise.all([
    query.range((page - 1) * pageSize, page * pageSize - 1),
    selectedId ? supabase.from("products").select("*").eq("id", selectedId).maybeSingle() : null,
  ]);
  const products: ProductRow[] = data ?? [];
  const product: Product | null = selected?.data ?? null;
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  function tableHref(next = page, selection = selectedId) {
    const filters = new URLSearchParams();
    if (term) filters.set("q", term);
    if (status) filters.set("status", status);
    if (stock) filters.set("stock", stock);
    if (next > 1) filters.set("page", String(next));
    if (selection) filters.set("selected", selection);
    const search = filters.toString();
    return search ? `${productsPath}?${search}` : productsPath;
  }

  return (
    <main className="ops-page">
      <header className="ops-page-heading">
        <div>
          <h1>Inventory</h1>
          <p className="ops-subtitle">Manage products, stock levels, and storefront visibility.</p>
        </div>
        <Link href={`${productsPath}/new`} className="ops-button ops-primary">
          <StoreIcon name="plus" width={17} height={17} /> Add product
        </Link>
      </header>
      <form key={JSON.stringify([term, status, stock])} className="ops-filters" action={productsPath}>
        <label className="relative">
          <span className="sr-only">Search by product name, SKU, or barcode</span>
          <StoreIcon name="search" width={17} height={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-500" />
          <input className="w-full pl-9!" name="q" defaultValue={term} maxLength={100} type="search" placeholder="Search name, SKU, or barcode" />
        </label>
        <label>
          <span className="sr-only">Storefront visibility</span>
          <select name="status" defaultValue={status}>
            <option value="">All listings</option>
            <option value="active">Published</option>
            <option value="draft">Hidden</option>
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
        <button className="ops-button" type="submit">Search</button>
        {(term || status || stock) && <Link href={productsPath} className="ops-button">Clear filters</Link>}
      </form>

      <div className={product ? "ops-board ops-board-split" : "ops-board"}>
        <div className="ops-table-wrap">
          <div className="flex items-center gap-2 px-4 py-3">
            <h2 className="font-semibold">Products</h2>
            {count !== null && <span className="ops-count">{count}</span>}
          </div>
          {error ? (
            <p role="alert" className="ops-empty p-4 text-sm">
              Products could not be loaded.{" "}
              <Link href={tableHref(1)} className="underline">Return to the first page</Link>
            </p>
          ) : products.length === 0 ? (
            <p className="ops-empty p-4 text-sm">
              {term || status || stock ? "No products match your filters." : "No products on this page."}
              {page > 1 && <> <Link href={tableHref(1)} className="underline">Return to the first page</Link></>}
            </p>
          ) : (
            <table className="ops-table">
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">SKU / Barcode</th>
                  <th scope="col">Price</th>
                  <th scope="col">Stock</th>
                  <th scope="col">Listing</th>
                </tr>
              </thead>
              <tbody>
                {products.map((row) => (
                  <tr key={row.id} className={row.id === selectedId ? "ops-selected" : undefined}>
                    <td>
                      <Link
                        href={`${tableHref(page, row.id)}#product-details`}
                        prefetch={false}
                        className="ops-identity flex items-center gap-3 font-semibold"
                        aria-current={row.id === selectedId ? "true" : undefined}
                      >
                        <ProductPhoto product={row} />
                        <span>{row.name}</span>
                      </Link>
                    </td>
                    <td className="text-neutral-600">{row.sku || row.barcode || "—"}</td>
                    <td className="whitespace-nowrap tabular-nums">{formatPrice(row.price)}</td>
                    <td><ProductStock product={row} /></td>
                    <td><ProductFlags product={row} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!error && products.length > 0 && (
            <nav className="ops-table-footer flex flex-wrap items-center gap-3 px-4 py-3 text-sm" aria-label="Product pages">
              <span className="mr-auto text-neutral-600">Page {page} of {totalPages}</span>
              {page > 1 && <Link className="ops-button" href={tableHref(page - 1)}>Previous</Link>}
              {page < totalPages && <Link className="ops-button" href={tableHref(page + 1)}>Next</Link>}
            </nav>
          )}
        </div>
        {product && <ProductDetails key={product.id} product={product} closeHref={tableHref(page, null)} />}
      </div>
      {selectedId && !product && (
        <p role="alert" className="my-4 text-sm">
          {selected?.error ? "Product details could not be loaded." : "The selected product could not be found."}{" "}
          <Link href={tableHref(page, null)} className="underline">Clear selection</Link>
        </p>
      )}
    </main>
  );
}
