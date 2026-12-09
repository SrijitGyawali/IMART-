"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { getStorefrontStaff, storefrontAccessMessage } from "../content/staff";
import { isStorefrontId } from "@/lib/storefront/validation";
import { modelCode, modelSlug } from "@/lib/iphone-models";

type Combo = { colour: string; storage: string; price: number; stock: number };
type Result = { ok: true; created: number } | { ok: false; error: string };
type Service = ReturnType<typeof createServiceClient>;

const clean = (v: unknown, max = 40) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function upload(service: Service, file: File, folder: string) {
  if (file.size > 5 * 1024 * 1024) throw new Error(`${file.name} is over 5 MB`);
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await service.storage.from("product-images").upload(path, file, { contentType: file.type });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return service.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}

function fileOf(formData: FormData, key: string) {
  const f = formData.get(key);
  return f instanceof File && f.size > 0 ? f : null;
}

function refresh(productId: string, slug: string) {
  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}/edit`);
  revalidatePath("/products");
  revalidatePath(`/products/${slug}`);
  revalidatePath("/products/[slug]", "page");
  revalidatePath("/");
}

export async function addProductVariants(productId: string, formData: FormData): Promise<Result> {
  const { access } = await getStorefrontStaff();
  if (access !== "allowed") return { ok: false, error: storefrontAccessMessage(access) };
  if (!isStorefrontId(productId)) return { ok: false, error: "Product not found." };

  let input: { keepColour?: unknown; keepStorage?: unknown; combos?: Combo[] };
  try {
    input = JSON.parse(String(formData.get("payload") ?? "{}"));
  } catch {
    return { ok: false, error: "Something went wrong. Refresh and try again." };
  }

  const service = createServiceClient();
  const { data: product } = await service.from("products").select("*").eq("id", productId).single();
  if (!product) return { ok: false, error: "Product not found." };

  const groupId: string = product.product_group_id ?? randomUUID();
  const keepColour = clean(input.keepColour);
  const keepStorage = clean(input.keepStorage, 20);
  const shared: string[] = product.images ?? [];

  const photos = new Map<string, string>();
  try {
    for (const [key, value] of formData.entries()) {
      if (!key.startsWith("colour_image:") || !(value instanceof File) || value.size === 0) continue;
      const colour = key.slice("colour_image:".length);
      if (!photos.has(colour)) photos.set(colour, await upload(service, value, `${product.slug}-${modelSlug(colour)}`));
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Upload failed." };
  }

  const ownPhoto = keepColour ? photos.get(keepColour) : undefined;
  const { error: selfError } = await service.from("products").update({
    product_group_id: groupId,
    color: keepColour,
    storage: keepStorage,
    ...(ownPhoto ? { images: [ownPhoto, ...shared] } : {}),
  }).eq("id", productId);
  if (selfError) return { ok: false, error: "Could not update this product." };

  const { data: siblings } = await service.from("products").select("color,storage").eq("product_group_id", groupId);
  const taken = new Set((siblings ?? []).map(s => `${(s.color ?? "").toLowerCase()}|${(s.storage ?? "").toLowerCase()}`));

  const rows: Record<string, unknown>[] = [];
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
    const copy: Record<string, unknown> = { ...product };
    for (const k of ["id", "created_at", "updated_at", "on_sale"]) delete copy[k];
    const photo = photos.get(colour);
    rows.push({
      ...copy,
      color: colour,
      storage,
      price,
      stock,
      images: photo ? [photo, ...shared] : shared,
      compare_at_price: product.compare_at_price && product.compare_at_price > price ? product.compare_at_price : null,
      slug: `${product.slug}-${[storage, colour].filter(Boolean).map(modelSlug).join("-")}`.slice(0, 120),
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
  refresh(productId, product.slug);
  return { ok: true, created: rows.length };
}

export async function setVariantPhoto(productId: string, formData: FormData): Promise<{ ok: true } | { ok: false; error: string }> {
  const { access } = await getStorefrontStaff();
  if (access !== "allowed") return { ok: false, error: storefrontAccessMessage(access) };
  if (!isStorefrontId(productId)) return { ok: false, error: "Product not found." };
  const file = fileOf(formData, "photo");
  if (!file) return { ok: false, error: "Choose a photo." };

  const service = createServiceClient();
  const { data: product } = await service.from("products").select("id,slug,color,images,product_group_id").eq("id", productId).single();
  if (!product) return { ok: false, error: "Product not found." };

  let url: string;
  try {
    url = await upload(service, file, `${product.slug}`);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Upload failed." };
  }

  const images: string[] = product.images ?? [];
  let keepFirst = true;
  if (images[0] && product.product_group_id) {
    const { data: others } = await service.from("products").select("images").eq("product_group_id", product.product_group_id).neq("id", productId);
    keepFirst = (others ?? []).some(o => (o.images ?? []).includes(images[0]));
  }
  const next = [url, ...(keepFirst ? images : images.slice(1))];
  const { error } = await service.from("products").update({ images: next }).eq("id", productId);
  if (error) return { ok: false, error: "Could not save the photo." };
  refresh(productId, product.slug);
  return { ok: true };
}
