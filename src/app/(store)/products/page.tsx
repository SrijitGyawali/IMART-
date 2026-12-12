import Link from "next/link";
import type { Metadata } from "next";
import { getBrands, getCategories, getProductPage } from "@/lib/queries";
import { catalogueHref, catalogueParams, parseCatalogueFilters, type ProductFilters } from "@/lib/catalogue-filters";
import { APPLE_FAMILIES } from "@/lib/apple-catalog";
import { ProductCard } from "@/components/product-card";
import { StoreIcon } from "@/components/store-icon";

export const revalidate = 60;
export const metadata: Metadata = { title: "Shop Apple products & accessories" };

function HiddenFilters({ filters }: { filters: ProductFilters }) {
  return Array.from(catalogueParams({ ...filters, page: undefined }), ([name, value]) => (
    <input key={name} type="hidden" name={name} value={value} />
  ));
}

export default async function ProductsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseCatalogueFilters(await searchParams);
  const { categorySlug, brandSlug, search, sort, inStock, minPrice, maxPrice, onSale } = filters;
  const [categories, brands, result] = await Promise.all([
    getCategories({ publishedOnly: true }), getBrands({ publishedOnly: true }), getProductPage(filters),
  ]);
  const { products, page, total, totalPages, saleAvailable } = result;
  const categoryName = categories.find(category => category.slug === categorySlug)?.name
    ?? APPLE_FAMILIES.find(family => family.categorySlug === categorySlug)?.label;
  const brandName = brands.find(brand => brand.slug === brandSlug)?.name;
  const heading = search ? "Search results" : onSale ? "Sale" : categoryName ?? brandName ?? "All products";
  const hasFilters = categorySlug || brandSlug || search || inStock || minPrice !== undefined || maxPrice !== undefined || onSale;
  const filteredHref = (changes: Partial<ProductFilters>) => catalogueHref({ ...filters, page: undefined, ...changes });

  return (
    <main className="store-container">
      <nav className="store-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link><StoreIcon name="chevron" width={11} />
        <span aria-current="page">{heading}</span>
      </nav>
      <div className="catalog-heading">
        <h1>{heading}</h1>
        {search && (
          <Link className="active-search" href={filteredHref({ search: undefined })}>
            {search}<StoreIcon name="close" width={13} /><span className="sr-only">Clear search</span>
          </Link>
        )}
      </div>
      <div className="catalog-layout">
        <aside className="catalog-sidebar" aria-label="Product filters">
          <section>
            <h2>Shop by category</h2>
            <div>
              <Link className={!categorySlug ? "active" : ""} href={filteredHref({ categorySlug: undefined })}>All categories</Link>
              {categories.map(category => (
                <Link key={category.id} className={categorySlug === category.slug ? "active" : ""} href={filteredHref({ categorySlug: category.slug })}>{category.name}</Link>
              ))}
            </div>
          </section>
          {brands.length > 0 && (
            <section>
              <h2>Brands</h2>
              <Link className={!brandSlug ? "active" : ""} href={filteredHref({ brandSlug: undefined })}>All brands</Link>
              {brands.map(brand => (
                <Link key={brand.id} className={brandSlug === brand.slug ? "active" : ""} href={filteredHref({ brandSlug: brand.slug })}>{brand.name}</Link>
              ))}
            </section>
          )}
          <section>
            <h2>Price range (Rs.)</h2>
            <form key={`${minPrice ?? ""}-${maxPrice ?? ""}`} action="/products" method="get" className="catalog-price-filter">
              <HiddenFilters filters={{ ...filters, minPrice: undefined, maxPrice: undefined }} />
              <label>Minimum<input name="min" type="number" min="0" step="0.01" defaultValue={minPrice} /></label>
              <label>Maximum<input name="max" type="number" min="0" step="0.01" defaultValue={maxPrice} /></label>
              <button type="submit">Apply price</button>
            </form>
          </section>
          <section>
            <h2>Availability</h2>
            <Link className={inStock ? "active" : ""} href={filteredHref({ inStock: !inStock })}>In stock only</Link>
            {(saleAvailable || onSale) && <Link className={onSale ? "active" : ""} href={filteredHref({ onSale: !onSale })}>On sale only</Link>}
          </section>
          {hasFilters && <Link href="/products" className="store-text-link">Clear all filters</Link>}
        </aside>
        <div>
          <div className="catalog-toolbar">
            <p>{total} product{total === 1 ? "" : "s"} found</p>
            <form key={sort ?? "newest"} action="/products" method="get" className="catalog-sort">
              <HiddenFilters filters={{ ...filters, sort: undefined }} />
              <label htmlFor="product-sort">Sort by</label>
              <select name="sort" id="product-sort" defaultValue={sort ?? "newest"}>
                <option value="newest">Newest arrivals</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="name">Name: A to Z</option>
              </select>
              <button type="submit">Apply</button>
            </form>
          </div>
          {products.length ? (
            <div className="catalog-products">
              {products.map(product => <ProductCard product={product} key={product.id} />)}
            </div>
          ) : (
            <div className="store-empty">
              <StoreIcon name="search" width={34} height={34} className="mx-auto mb-4 text-muted" />
              <h2>{onSale && !saleAvailable ? "Sale products are temporarily unavailable" : "No products found"}</h2>
              {!(onSale && !saleAvailable) && <p>Try a different search or clear a filter.</p>}
              <Link className="store-button" href="/products">Browse all products <StoreIcon name="arrow" width={17} /></Link>
            </div>
          )}
          {totalPages > 1 && (
            <nav className="catalog-pagination" aria-label="Product pages">
              {page > 1 && <Link rel="prev" href={catalogueHref({ ...filters, page: page - 1 })}>Previous</Link>}
              <span>Page {page} of {totalPages}</span>
              {page < totalPages && <Link rel="next" href={catalogueHref({ ...filters, page: page + 1 })}>Next</Link>}
            </nav>
          )}
        </div>
      </div>
    </main>
  );
}
