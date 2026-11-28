export const CATALOGUE_PAGE_SIZE = 24;
export const MAX_CATALOGUE_PAGE = 1000;

export interface ProductFilters {
  categorySlug?: string;
  brandSlug?: string;
  search?: string;
  sort?: string;
  inStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
  onSale?: boolean;
  page?: number;
}

const sortOptions = ["newest", "price-low", "price-high", "name"];

export function parseCatalogueFilters(raw: Record<string, string | string[] | undefined>): ProductFilters {
  const get = (key: string) => {
    const value = raw[key];
    return typeof value === "string" ? value : undefined;
  };
  const slug = (key: string) => {
    const value = get(key);
    return value && /^[a-z0-9-]{1,120}$/.test(value) ? value : undefined;
  };
  const price = (key: string) => {
    const value = get(key)?.trim();
    return value && /^\d{1,10}(\.\d{1,2})?$/.test(value) ? Number(value) : undefined;
  };

  const categorySlug = slug("category");
  const brandSlug = slug("brand");
  const search = get("q")?.trim().slice(0, 80);
  const sort = get("sort");
  let minPrice = price("min");
  let maxPrice = price("max");
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }
  const rawPage = get("page") ?? "";

  return {
    ...(categorySlug ? { categorySlug } : {}),
    ...(brandSlug ? { brandSlug } : {}),
    ...(search ? { search } : {}),
    ...(sort && sortOptions.includes(sort) ? { sort } : {}),
    ...(get("stock") === "in" ? { inStock: true } : {}),
    ...(minPrice !== undefined ? { minPrice } : {}),
    ...(maxPrice !== undefined ? { maxPrice } : {}),
    ...(get("sale") === "1" ? { onSale: true } : {}),
    page: /^\d+$/.test(rawPage) ? Math.min(MAX_CATALOGUE_PAGE, Math.max(1, Number(rawPage))) : 1,
  };
}

export function catalogueParams(filters: ProductFilters): URLSearchParams {
  const params = new URLSearchParams();
  const entries = {
    category: filters.categorySlug,
    brand: filters.brandSlug,
    q: filters.search,
    sort: filters.sort,
    stock: filters.inStock ? "in" : undefined,
    min: filters.minPrice,
    max: filters.maxPrice,
    sale: filters.onSale ? "1" : undefined,
    page: filters.page && filters.page > 1 ? filters.page : undefined,
  };
  for (const [key, value] of Object.entries(entries)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  return params;
}

export function catalogueHref(filters: ProductFilters): string {
  const params = catalogueParams(filters);
  return params.size ? `/products?${params}` : "/products";
}
