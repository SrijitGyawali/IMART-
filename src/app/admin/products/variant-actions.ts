"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { getStorefrontStaff, storefrontAccessMessage } from "../content/staff";
import { isStorefrontId } from "@/lib/storefront/validation";
import { modelCode, modelSlug } from "@/lib/iphone-models";

type Combo = { colour: string; storage: string; price: number; stock: number };
type Result = { ok: true; created: number } | { ok: false; error: string };

const clean = (v: unknown, max = 40) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function addProductVariants(productId: string, input: { keepColour: string; keepStorage: string; combos: Combo[] }): Promise<Result> {
  const { access } = await getStorefrontStaff();
  if (access !== "allowed") return { ok: false, error: storefrontAccessMessage(access) };
  if (!isStorefrontId(productId)) return { ok: false, error: "Product not found." };

  const service = createServiceClient();
  const { data: product } = await service.from("products").select("*").eq("id", productId).single();
  if (!product) return { ok: false, error: "Product not found." };

  const groupId: string = product.product_group_id ?? randomUUID();
  const keepColour = clean(input.keepColour);
  const keepStorage = clean(input.keepStorage, 20);
  const { error: selfError } = await service.from("products")
    .update({ product_group_id: groupId, color: keepColour, storage: keepStorage }).eq("id", productId);
  if (selfError) return { ok: false, error: "Could not update this product." };

  const { data: siblings } = await service.from("products").select("color,storage").eq("product_group_id", groupId);
  const taken = new Set((siblings ?? []).map(s => `${(s.color ?? "").toLowerCase()}|${(s.storage ?? "").toLowerCase()}`));

  const rows = [];
  for (const raw of (Array.isArray(input.combos) ? input.combos : []).slice(0, 60)) {
    const colour = clean(raw.colour);
    const storage = clean(raw.storage, 20);
    const price = Number(raw.price);
    const stock = Math.max(0, Math.min(100000, Math.trunc(Number(raw.stock) || 0)));
    const key = `${colour.toLowerCase()}|${storage.toLowerCase()}`;
    if (!colour && !storage) continue;
    if (!Number.isFinite(price) || price <= 0) return { ok: false, error: `Enter a price for ${[colour, storage].filter(Boolean).join(" ")}.` };
    if (taken.has(key)) continue;
    taken.add(key);
    const suffix = [storage, colour].filter(Boolean).map(modelSlug).join("-");
    const copy: Record<string, unknown> = { ...product };
    for (const k of ["id", "created_at", "updated_at", "on_sale"]) delete copy[k];
    rows.push({
      ...copy,
      color: colour,
      storage,
      price,
      stock,
      compare_at_price: product.compare_at_price && product.compare_at_price > price ? product.compare_at_price : null,
      slug: `${product.slug}-${suffix}`.slice(0, 120),
      sku: product.sku ? `${product.sku}-${[storage, colour].filter(Boolean).map(modelCode).join("-")}` : null,
      barcode: null,
      product_group_id: groupId,
    });
  }

  if (rows.length) {
    const { error } = await service.from("products").insert(rows);
    if (error) {
      return { ok: false, error: error.code === "23505" ? "One of these variants already has that web address or SKU." : "Could not create the variants. Try again." };
    }
  }
  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}/edit`);
  revalidatePath("/products");
  revalidatePath(`/products/${product.slug}`);
  revalidatePath("/");
  return { ok: true, created: rows.length };
}
