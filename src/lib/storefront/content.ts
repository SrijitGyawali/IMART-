import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import type { ContentKind, StoreContent } from "./types";
import { isSafeStorefrontUrl, isStorefrontId, isStorefrontSlug } from "./validation";

export type { ContentKind, StoreContent } from "./types";

const publicFields = "id,kind,slug,title,summary,body,image_url,link_url,sort_order,metadata,product_id";

function contentQuery(kind: ContentKind) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );

  return supabase
    .from("storefront_content")
    .select(publicFields)
    .eq("kind", kind)
    .eq("published", true);
}

function publicContent(row: StoreContent): StoreContent {
  return {
    ...row,
    image_url: row.image_url && isSafeStorefrontUrl(row.image_url, "image") ? row.image_url : null,
    link_url: row.link_url && isSafeStorefrontUrl(row.link_url) ? row.link_url : null,
  };
}

function handleReadError(error: { code: string }, kind: ContentKind) {
  if (error.code === "42P01" || error.code === "PGRST205") return;
  console.error("Storefront content query failed", { kind, code: error.code });
  throw new Error("Storefront content is temporarily unavailable.");
}

export async function getStoreContent(
  kind: ContentKind,
  { productId, limit }: { productId?: string; limit?: number } = {},
): Promise<StoreContent[]> {
  if (productId !== undefined && !isStorefrontId(productId)) return [];
  await connection();
  let query = contentQuery(kind).order("sort_order").order("slug");
  if (productId) query = query.eq("product_id", productId);
  if (limit !== undefined && Number.isSafeInteger(limit)) {
    query = query.limit(Math.min(1000, Math.max(0, limit)));
  }
  const { data, error } = await query.returns<StoreContent[]>();
  if (error) {
    handleReadError(error, kind);
    return [];
  }
  return data.map(publicContent);
}

export async function getStoreContentBySlug(kind: ContentKind, slug: string): Promise<StoreContent | null> {
  if (!isStorefrontSlug(slug)) return null;
  await connection();
  const { data, error } = await contentQuery(kind).eq("slug", slug).maybeSingle<StoreContent>();
  if (error) {
    handleReadError(error, kind);
    return null;
  }
  return data ? publicContent(data) : null;
}
