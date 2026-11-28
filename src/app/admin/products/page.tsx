import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { StockAdjust } from "./stock-adjust";

export const dynamic = "force-dynamic";

const pageSize = 50;

export default async function AdminProductsPage({ searchParams }: {
  searchParams: Promise<{ q?: string; page?: string; status?: string }>;
}) {
  const params = await searchParams;
  const term = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const status = params.status === "draft" || params.status === "active" ? params.status : "";
  const desiredPage = Number(params.page);
  const page = Number.isSafeInteger(desiredPage) ? Math.min(10000, Math.max(1, desiredPage)) : 1;
  const supabase = await createClient();
  let query = supabase
    .from("products")
    .select("id,name,slug,images,sku,barcode,price,stock,min_stock,active,featured", { count: "exact" })
    .order("created_at", { ascending: false }).order("id");
  if (term) query = query.ilike("name", `%${term.replace(/[%_\\]/g, "\\$&")}%`);
  if (status) query = query.eq("active", status === "active");
  const { data, count, error } = await query.range((page - 1) * pageSize, page * pageSize - 1);
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));
  function pageHref(next: number) {
    const filters = new URLSearchParams({ page: String(next) });
    if (term) filters.set("q", term);
    if (status) filters.set("status", status);
    return `/admin/products?${filters}`;
  }

  const products: Pick<Product, "id" | "name" | "slug" | "images" | "sku" | "barcode" | "price" | "stock" | "min_stock" | "active" | "featured">[] = data ?? [];

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
        <Link
          href="/admin/products/new"
          className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90"
        >
          + New product
        </Link>
      </div>
      <form className="mt-5 flex flex-wrap items-end gap-3" action="/admin/products">
        <label className="grid gap-1 text-sm">Search products
          <input className="rounded-md border border-border px-3 py-2" name="q" defaultValue={term} maxLength={100} type="search" />
        </label>
        <label className="grid gap-1 text-sm">Visibility
          <select className="rounded-md border border-border px-3 py-2" name="status" defaultValue={status}>
            <option value="">All products</option><option value="active">Published</option><option value="draft">Drafts</option>
          </select>
        </label>
        <button className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white" type="submit">Apply filters</button>
      </form>

      {error ? <p role="alert" className="mt-6 text-sm">Products could not be loaded. <Link href={pageHref(1)} className="text-accent">Return to the first page.</Link></p> : products.length === 0 ? (
        <p className="mt-16 text-center text-sm text-muted">
          No products match this view.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-border">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">SKU / Barcode</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Flags</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {products.map((product) => (
                <tr key={product.id} className="transition hover:bg-surface">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surface">
                        {product.images[0] ? (
                          <Image
                            src={product.images[0]}
                            alt=""
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        ) : (
                          <span className="flex h-full items-center justify-center text-[7px] font-semibold tracking-widest text-muted">
                            iMart
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{product.name}</p>
                        <p className="truncate text-xs text-muted">
                          /{product.slug}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {product.sku || product.barcode || "—"}
                  </td>
                  <td className="px-4 py-3">{formatPrice(product.price)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <span
                        className={
                          product.stock === 0
                            ? "font-semibold text-red-600"
                            : product.stock <= (product.min_stock ?? 2)
                              ? "font-semibold text-amber-600"
                              : ""
                        }
                      >
                        {product.stock}
                      </span>
                      <StockAdjust productId={product.id} stock={product.stock} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {product.stock === 0 && (
                        <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs text-red-600">
                          out of stock
                        </span>
                      )}
                      {product.stock > 0 && product.stock <= (product.min_stock ?? 2) && (
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-600">
                          low stock
                        </span>
                      )}
                      {!product.active && (
                        <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs text-red-600">
                          hidden
                        </span>
                      )}
                      {product.featured && (
                        <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs text-accent">
                          featured
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/products/${product.id}/edit`}
                      className="text-sm text-accent"
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!error && <nav className="my-6 flex flex-wrap items-center gap-4 text-sm" aria-label="Product pages">
        {page > 1 && <Link className="text-accent" href={pageHref(page - 1)}>Previous</Link>}
        <span>Page {page} of {totalPages} · {count ?? 0} products</span>
        {page < totalPages && <Link className="text-accent" href={pageHref(page + 1)}>Next</Link>}
      </nav>}
    </main>
  );
}
