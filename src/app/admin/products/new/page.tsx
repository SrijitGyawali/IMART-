import Link from "next/link";
import { inventoryHref, parseInventoryFilters } from "@/lib/admin-inventory";
import { getAdminProductOptions, getBrands, getCategories, getSuppliers } from "@/lib/queries";
import { ProductForm } from "../product-form";

export const dynamic = "force-dynamic";

export default async function NewProductPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [categories, brands, suppliers, allProducts, filters] = await Promise.all([
    getCategories(),
    getBrands(),
    getSuppliers(),
    getAdminProductOptions(),
    searchParams,
  ]);
  const returnHref = inventoryHref(parseInventoryFilters(filters));

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-8">
      <Link href={returnHref} className="ops-button">
        ← Back to inventory
      </Link>
      <h1 className="mb-8 mt-4 text-2xl font-semibold tracking-tight">
        New product
      </h1>
      <ProductForm
        product={null}
        returnHref={returnHref}
        categories={categories}
        brands={brands}
        suppliers={suppliers}
        allProducts={allProducts}
      />
    </main>
  );
}
