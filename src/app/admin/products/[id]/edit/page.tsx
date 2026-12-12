import Link from "next/link";
import { notFound } from "next/navigation";
import { inventoryHref, parseInventoryFilters } from "@/lib/admin-inventory";
import { isStorefrontId } from "@/lib/storefront/validation";
import { createClient } from "@/lib/supabase/server";
import { getAdminProductOptions, getBrands, getCategories, getSuppliers } from "@/lib/queries";
import type { Product } from "@/lib/types";
import { ProductForm } from "../../product-form";
import { ProductVisibility, StockAdjust } from "../../stock-adjust";
import { VariantsPanel } from "../../variants-panel";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, filters] = await Promise.all([params, searchParams]);
  if (!isStorefrontId(id)) notFound();
  const returnHref = inventoryHref(parseInventoryFilters(filters));
  const supabase = await createClient();

  const [{ data }, categories, brands, suppliers, allProducts] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).single(),
    getCategories(),
    getBrands(),
    getSuppliers(),
    getAdminProductOptions(),
  ]);
  const product = data as Product | null;

  if (!product) notFound();
  const { data: siblingRows } = product.product_group_id
    ? await supabase.from("products").select("id,name,color,storage,price,stock,images").eq("product_group_id", product.product_group_id).neq("id", product.id).order("price")
    : { data: [] };

  return (
    <main className="ops-page w-full max-w-4xl!">
      <Link href={returnHref} className="ops-button">← Back to inventory</Link>
      <header className="ops-page-heading mt-5">
        <div>
          <h1>{product.name}</h1>
          <p className="ops-subtitle">Change the price, stock, photos or details.</p>
        </div>
      </header>
      <section className="mb-6 grid gap-5 rounded-xl border border-border bg-white p-5 sm:grid-cols-2" aria-labelledby="inventory-heading">
        <div>
          <h2 id="inventory-heading" className="font-semibold">Inventory</h2>
          <p className="mt-1 text-sm text-muted">{product.stock} units on hand</p>
          <div className="mt-3">
            <ProductVisibility productId={product.id} active={product.active} />
          </div>
        </div>
        <StockAdjust productId={product.id} stock={product.stock} />
      </section>
      <VariantsPanel
        product={{ id: product.id, name: product.name, model: product.model ?? null, color: product.color ?? null, storage: product.storage ?? null, price: product.price, stock: product.stock, images: product.images ?? [] }}
        siblings={siblingRows ?? []}
      />
      <ProductForm
        key={[product.name, product.model, product.color, product.storage, product.category_id, ...(product.images ?? [])].join("|")}
        product={product}
        returnHref={returnHref}
        categories={categories}
        brands={brands}
        suppliers={suppliers}
        allProducts={allProducts}
      />
    </main>
  );
}
