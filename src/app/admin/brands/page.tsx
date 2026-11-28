import Link from "next/link";
import { getBrands } from "@/lib/queries";
import { BrandTable } from "./brand-table";

export const dynamic = "force-dynamic";

export default async function AdminBrandsPage() {
  const brands = await getBrands();

  return (
    <main className="ops-page">
      <header className="ops-page-heading">
        <div>
          <h1>Brands</h1>
          <p className="ops-subtitle">Manage the brands shoppers can browse.</p>
        </div>
        <Link
          href="/admin/brands/new"
          className="ops-button ops-primary"
        >
          + New brand
        </Link>
      </header>

      <BrandTable brands={brands.map(({ id, name, slug }) => ({ id, name, slug }))} />
    </main>
  );
}
