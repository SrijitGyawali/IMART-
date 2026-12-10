import { createClient, createPublicClient } from "@/lib/supabase/server";
import { CATALOGUE_PAGE_SIZE, MAX_CATALOGUE_PAGE, type ProductFilters } from "@/lib/catalogue-filters";
import type { Brand, Category, Customer, Product, PublicProduct, Sale, SaleItem, Supplier } from "@/lib/types";

export async function getCategories({ publishedOnly = false } = {}): Promise<Category[]> {
  const supabase = publishedOnly ? createPublicClient() : await createClient();
  const { data } = await (publishedOnly
    ? supabase.from("categories").select("*,products!inner()").eq("products.active", true)
    : supabase.from("categories").select("*")).order("name");
  const categories: Category[] = data ?? [];
  return categories.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name));
}

export async function getBrands({ publishedOnly = false } = {}): Promise<Brand[]> {
  const supabase = publishedOnly ? createPublicClient() : await createClient();
  const { data } = await (publishedOnly
    ? supabase.from("brands").select("*,products!inner()").eq("products.active", true)
    : supabase.from("brands").select("*")).order("name");
  return data ?? [];
}

export async function getSuppliers(): Promise<Supplier[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("suppliers").select("*").order("name");
  return data ?? [];
}

export type { ProductFilters } from "@/lib/catalogue-filters";

export const PUBLIC_PRODUCT_COLUMNS = "id,name,slug,price,description,category_id,images,stock,featured,active,created_at,brand_id,model,color,storage,ram,warranty_months,product_group_id";
const GROUP_COLUMNS = "variant_count,variant_colours,variant_storages,min_price,max_price";
const MERCHANDISING_PRODUCT_COLUMNS = `${PUBLIC_PRODUCT_COLUMNS},compare_at_price,specifications,on_sale`;

type ProductQueryError = { code: string; message: string };
type ProductQueryResult = {
  rows: PublicProduct[];
  total: number;
  saleAvailable: boolean;
};

function missingMerchandisingField(error: ProductQueryError | null) {
  return error && (error.code === "42703" || error.code === "PGRST204")
    && /\b(compare_at_price|specifications|on_sale)\b/.test(error.message);
}

function missingVariantGroup(error: ProductQueryError | null) {
  return error && (error.code === "42703" || error.code === "PGRST204")
    && /\bproduct_group_id\b/.test(error.message);
}

async function readPublicProducts(
  read: (columns: string) => PromiseLike<{ data: unknown; error: ProductQueryError | null; count: number | null }>,
  saleOnly = false,
): Promise<ProductQueryResult> {
  let includeVariantGroup = true;
  async function readCompatible(columns: string) {
    const withoutGroup = columns.replace(",product_group_id", "");
    if (!includeVariantGroup) return read(withoutGroup);
    const result = await read(columns);
    if (!missingVariantGroup(result.error)) return result;
    includeVariantGroup = false;
    return read(withoutGroup);
  }

  let result = await readCompatible(MERCHANDISING_PRODUCT_COLUMNS);
  const saleAvailable = !missingMerchandisingField(result.error);
  if (!saleAvailable && saleOnly) return { rows: [], total: 0, saleAvailable };
  if (!saleAvailable) result = await readCompatible(PUBLIC_PRODUCT_COLUMNS);

  if (result.error) {
    console.error("Storefront product query failed", result.error.code);
    throw new Error("Could not load products");
  }
  const rows = (result.data ?? []) as PublicProduct[];
  return { rows, total: result.count ?? rows.length, saleAvailable };
}

async function getFilteredProducts(
  filters: ProductFilters,
  options: { offset?: number; pageSize?: number } = {},
) {
  const supabase = createPublicClient();
  return readPublicProducts(columns => {
    const categoryJoin = filters.categorySlug ? "categories!inner(slug)" : "";
    const brandJoin = filters.brandSlug ? "brands!inner(slug)" : "";
    const select = [columns, GROUP_COLUMNS, categoryJoin, brandJoin].filter(Boolean).join(", ");
    let query = supabase.from("storefront_products")
      .select(select, options.pageSize ? { count: "exact" } : undefined)
      .eq("active", true);

    if (filters.sort === "price-low") query = query.order("price", { ascending: true });
    else if (filters.sort === "price-high") query = query.order("price", { ascending: false });
    else if (filters.sort === "name") query = query.order("name");
    else query = query.order("created_at", { ascending: false });
    query = query.order("id");

    if (filters.inStock) query = query.gt("stock", 0);
    if (filters.minPrice !== undefined) query = query.gte("price", filters.minPrice);
    if (filters.maxPrice !== undefined) query = query.lte("price", filters.maxPrice);
    if (filters.onSale) query = query.eq("on_sale", true);
    if (filters.categorySlug) query = query.eq("categories.slug", filters.categorySlug);
    if (filters.brandSlug) query = query.eq("brands.slug", filters.brandSlug);

    const term = filters.search?.trim().slice(0, 80);
    if (term) {
      const pattern = JSON.stringify(`%${term.replace(/[%_\\]/g, "\\$&")}%`);
      query = query.or(`search_text.ilike.${pattern},model.ilike.${pattern},description.ilike.${pattern}`);
    }
    if (options.pageSize) {
      const offset = options.offset ?? 0;
      query = query.range(offset, offset + options.pageSize - 1);
    }
    return query;
  }, filters.onSale);
}

export async function getProducts(filtersOrCategorySlug?: string | ProductFilters): Promise<PublicProduct[]> {
  const filters = typeof filtersOrCategorySlug === "string"
    ? { categorySlug: filtersOrCategorySlug }
    : (filtersOrCategorySlug ?? {});
  return (await getFilteredProducts(filters)).rows;
}

export async function getProductPage(filters: ProductFilters) {
  const requestedPage = Number.isSafeInteger(filters.page)
    ? Math.min(MAX_CATALOGUE_PAGE, Math.max(1, filters.page ?? 1))
    : 1;
  // Count the first page before sending an arbitrary offset. PostgREST returns
  // a range error if a requested page starts beyond the filtered row count.
  let result = await getFilteredProducts(filters, { pageSize: CATALOGUE_PAGE_SIZE });
  const totalPages = Math.min(MAX_CATALOGUE_PAGE, Math.max(1, Math.ceil(result.total / CATALOGUE_PAGE_SIZE)));
  const page = Math.min(requestedPage, totalPages);
  if (page > 1) {
    result = await getFilteredProducts(filters, {
      pageSize: CATALOGUE_PAGE_SIZE,
      offset: (page - 1) * CATALOGUE_PAGE_SIZE,
    });
  }
  return { products: result.rows, total: result.total, page, totalPages, saleAvailable: result.saleAvailable };
}

export async function getProductGroupSiblings(
  groupId: string,
  excludeId?: string,
): Promise<PublicProduct[]> {
  const supabase = createPublicClient();
  const { rows } = await readPublicProducts(columns => {
    let query = supabase.from("products").select(columns)
      .eq("product_group_id", groupId).eq("active", true).order("price").order("id");
    if (excludeId) query = query.neq("id", excludeId);
    return query;
  });
  return rows;
}

export async function getRelatedProducts(product: PublicProduct): Promise<PublicProduct[]> {
  if (!product.category_id && !product.brand_id) return [];
  const supabase = createPublicClient();
  const { rows } = await readPublicProducts(columns => {
    let query = supabase.from("storefront_products").select(`${columns},${GROUP_COLUMNS}`).neq("id", product.id);
    if (product.category_id) query = query.eq("category_id", product.category_id);
    else if (product.brand_id) query = query.eq("brand_id", product.brand_id);
    if (product.product_group_id) {
      query = query.or(`product_group_id.is.null,product_group_id.neq.${product.product_group_id}`);
    }
    return query.order("created_at", { ascending: false }).order("id").limit(4);
  });
  return rows;
}
export async function getAdminProductOptions(): Promise<
  Pick<Product, "id" | "name" | "color" | "storage">[]
> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("id, name, color, storage")
    .order("name")
    .limit(500);
  return data ?? [];
}

export async function getProductsWithImages(): Promise<PublicProduct[]> {
  const supabase = createPublicClient();
  const { rows } = await readPublicProducts(columns =>
    supabase.from("storefront_products").select(`${columns},${GROUP_COLUMNS}`).not("images", "eq", "{}")
      .order("created_at", { ascending: false }).order("id"),
  );
  return rows;
}

export async function getHomeCollection(featured = false): Promise<PublicProduct[]> {
  const supabase = createPublicClient();
  const { rows } = await readPublicProducts(columns => {
    let query = supabase.from("storefront_products").select(`${columns},${GROUP_COLUMNS}`);
    if (featured) query = query.eq("featured", true);
    return query.order("created_at", { ascending: false }).order("id").limit(10);
  });
  return rows;
}

export async function getProductBySlug(slug: string): Promise<PublicProduct | null> {
  const supabase = createPublicClient();
  const { rows } = await readPublicProducts(columns =>
    supabase.from("products").select(`${columns},phone_photos`).eq("slug", slug).eq("active", true).limit(1),
  );
  return rows[0] ?? null;
}
export async function getPosProducts(): Promise<Product[]> {
  const supabase = await createClient();
  const products: Product[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from("products").select("*")
      .eq("active", true).order("name").order("id").range(offset, offset + pageSize - 1);
    if (error) throw new Error("Could not load the POS catalogue");
    products.push(...data);
    if (data.length < pageSize) return products;
  }
}

export async function getCustomerList(): Promise<Customer[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("customers")
    .select("*")
    .order("name")
    .limit(500);
  return data ?? [];
}

export interface SaleFilters {
  status?: string;
  paymentMethod?: string;
  from?: string;
  to?: string;
}

export async function getSales(filters: SaleFilters = {}): Promise<Sale[]> {
  const supabase = await createClient();
  let query = supabase.from("sales").select("*").order("created_at", { ascending: false }).limit(200);

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.paymentMethod) query = query.eq("payment_method", filters.paymentMethod);
  if (filters.from) query = query.gte("created_at", filters.from);
  if (filters.to) query = query.lte("created_at", filters.to);

  const { data } = await query;
  return data ?? [];
}

export async function getSaleWithItems(
  id: string
): Promise<{ sale: Sale; items: SaleItem[] } | null> {
  const supabase = await createClient();
  const { data: sale } = await supabase.from("sales").select("*").eq("id", id).single();
  if (!sale) return null;

  const { data: items } = await supabase
    .from("sale_items")
    .select("*")
    .eq("sale_id", id)
    .order("id");

  return { sale, items: items ?? [] };
}

export interface SalesSummary {
  todayTotal: number;
  todayCount: number;
  monthTotal: number;
  monthProfit: number;
  monthCount: number;
}

export async function getSalesSummary(): Promise<SalesSummary> {
  const supabase = await createClient();
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const [{ data: todaySales }, { data: monthSales }, { data: monthItems }] = await Promise.all([
    supabase.from("sales").select("total").eq("status", "completed").gte("created_at", startOfToday),
    supabase.from("sales").select("total").eq("status", "completed").gte("created_at", startOfMonth),
    supabase
      .from("sale_items")
      .select("quantity, unit_price, cost_price, sales!inner(created_at, status)")
      .gte("sales.created_at", startOfMonth)
      .eq("sales.status", "completed"),
  ]);

  const todayTotal = (todaySales ?? []).reduce((sum, s) => sum + s.total, 0);
  const monthTotal = (monthSales ?? []).reduce((sum, s) => sum + s.total, 0);
  const monthProfit = (monthItems ?? []).reduce(
    (sum, i) => sum + (i.unit_price - i.cost_price) * i.quantity,
    0
  );

  return {
    todayTotal,
    todayCount: todaySales?.length ?? 0,
    monthTotal,
    monthProfit,
    monthCount: monthSales?.length ?? 0,
  };
}
