export const inventoryPath = "/admin/products";

type SearchParams = Record<string, string | string[] | undefined>;

export function parseInventoryFilters(params: SearchParams) {
  const page = typeof params.page === "string" ? Number(params.page) : 1;
  return {
    q: typeof params.q === "string" ? params.q.trim().slice(0, 100) : "",
    brand: typeof params.brand === "string" ? params.brand.trim().slice(0, 300).toLowerCase() : "",
    stock: params.stock === "out" || params.stock === "in" ? params.stock : "",
    status: params.status === "draft" || params.status === "active" ? params.status : "",
    page: Number.isSafeInteger(page) ? Math.min(10000, Math.max(1, page)) : 1,
  };
}

export function inventoryHref(filters: ReturnType<typeof parseInventoryFilters>, page = filters.page) {
  const query = new URLSearchParams();
  if (filters.q) query.set("q", filters.q);
  if (filters.brand) query.set("brand", filters.brand);
  if (filters.stock) query.set("stock", filters.stock);
  if (filters.status) query.set("status", filters.status);
  if (page > 1) query.set("page", String(page));
  return query.size ? `${inventoryPath}?${query}` : inventoryPath;
}

type InventoryBrand = { key: string; name: string; ids: string[]; sourceNames: string[] };

export function inventoryBrands(brands: { id: string; name: string }[], sourceNames: (string | null)[]) {
  const options = new Map<string, InventoryBrand>();
  function optionFor(name: string) {
    const key = name.toLowerCase();
    const option = options.get(key) ?? { key, name, ids: [], sourceNames: [] };
    options.set(key, option);
    return option;
  }
  for (const brand of brands) {
    optionFor(brand.name.trim()).ids.push(brand.id);
  }
  for (const rawName of new Set(sourceNames)) {
    const name = rawName?.trim();
    if (name && name.length <= 300 && rawName) optionFor(name).sourceNames.push(rawName);
  }
  return [...options.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function inventoryBrandFilter(brand: InventoryBrand) {
  const linked = brand.ids.map(id => `brand_id.eq.${id}`);
  if (!brand.sourceNames.length) return linked.join(",");
  const sources = brand.sourceNames.map(name => JSON.stringify(name)).join(",");
  return [...linked, `and(brand_id.is.null,specifications->>Brand.in.(${sources}))`].join(",");
}
