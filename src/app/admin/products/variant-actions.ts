"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { uploadProductImages } from "@/lib/supabase/product-images";
import { getStorefrontStaff, storefrontAccessMessage } from "../content/staff";
import { isStorefrontId } from "@/lib/storefront/validation";
import { modelCode, modelSlug } from "@/lib/iphone-models";
import { findAppleModel } from "@/lib/apple-catalog";
import { stripNameSuffix, stripSlugSuffix } from "@/lib/product-options";

type Combo = { colour: string; storage: string; price: number; stock: number };
type Result = { ok: true; created: number } | { ok: false; error: string };
type Service = ReturnType<typeof createServiceClient>;

const clean = (v: unknown, max = 40) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function upload(service: Service, file: File, folder: string) {
  const result = await uploadProductImages(service, [file], folder);
  if (!result.ok) throw new Error(result.error);
  return result.urls[0];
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

  let input: { model?: unknown; keepColour?: unknown; keepStorage?: unknown; combos?: Combo[] };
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
  const keepStorage = clean(input.keepStorage, 60);
  const { data: linked } = product.product_group_id
    ? await service.from("products").select("model,color,storage,images,phone_photos").eq("product_group_id", product.product_group_id).neq("id", productId)
    : { data: [] };
  const others = (linked ?? []).filter(o => (o.model ?? "").trim() === (product.model ?? "").trim());
  const own: string[] = product.images ?? [];
  const sameColour = (a: string | null, b: string | null) => (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
  const onPhones: string[] = Object.values(product.phone_photos ?? {});
  const general = own.filter(url => !onPhones.includes(url));
  const shared = others.length && product.color
    ? general.filter(url => others.some(o => !sameColour(o.color, product.color) && (o.images ?? []).includes(url)))
    : general;

  const picked = linked?.length ? undefined : findAppleModel(clean(input.model, 80));
  if (picked) {
    const [{ data: category }, { data: brand }] = await Promise.all([
      service.from("categories").select("id").eq("slug", picked.family.categorySlug).limit(1).maybeSingle(),
      service.from("brands").select("id").ilike("name", "apple").limit(1).maybeSingle(),
    ]);
    product.model = picked.model.name;
    product.category_id = category?.id ?? product.category_id;
    product.brand_id = brand?.id ?? product.brand_id;
  }
  const baseName = stripNameSuffix(stripNameSuffix(product.name.trim(), product.color), product.storage);
  const baseSlug = others.length
    ? stripSlugSuffix(stripSlugSuffix(product.slug, modelSlug(product.color ?? "")), modelSlug(product.storage ?? ""))
    : product.slug;
  const variantName = (colour: string, storage: string) => [baseName, storage, colour].filter(Boolean).join(" ");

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

  const taken = new Set([{ color: keepColour, storage: keepStorage }, ...others].map(s => `${(s.color ?? "").toLowerCase()}|${(s.storage ?? "").toLowerCase()}`));

  const rows: Record<string, unknown>[] = [];
  for (const raw of (Array.isArray(input.combos) ? input.combos : []).slice(0, 120)) {
    const colour = clean(raw.colour);
    const storage = clean(raw.storage, 60);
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
    const twinRow = sameColour(colour, keepColour) ? product : others.find(o => sameColour(o.color, colour));
    const twin: string[] | undefined = twinRow?.images ?? undefined;
    rows.push({
      ...copy,
      color: colour,
      storage,
      price,
      stock,
      name: variantName(colour, storage),
      phone_photos: twinRow?.phone_photos ?? {},
      images: photo ? [photo, ...shared] : twin ?? shared,
      compare_at_price: product.compare_at_price && product.compare_at_price > price ? product.compare_at_price : null,
      slug: `${baseSlug}-${[storage, colour].filter(Boolean).map(modelSlug).join("-")}`.slice(0, 120),
      sku: product.sku ? `${product.sku}-${[storage, colour].filter(Boolean).map(modelCode).join("-")}` : null,
      barcode: null,
      product_group_id: groupId,
    });
  }

  const ownPhoto = keepColour ? photos.get(keepColour) : undefined;
  const { error: selfError } = await service.from("products").update({
    product_group_id: groupId,
    color: keepColour,
    storage: keepStorage,
    model: product.model,
    category_id: product.category_id,
    brand_id: product.brand_id,
    ...(others.length ? {} : { name: variantName(keepColour, keepStorage) }),
    ...(ownPhoto ? { images: [ownPhoto, ...own] } : {}),
  }).eq("id", productId);
  if (selfError) return { ok: false, error: "Could not update this product." };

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
  const { data: product } = await service.from("products").select("id,slug,color,model,images,phone_photos,product_group_id").eq("id", productId).single();
  if (!product) return { ok: false, error: "Product not found." };

  let url: string;
  try {
    url = await upload(service, file, `${product.slug}`);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Upload failed." };
  }

  const { data: linked } = product.product_group_id
    ? await service.from("products").select("id,color,model,images,phone_photos").eq("product_group_id", product.product_group_id).neq("id", productId)
    : { data: [] };
  const others = linked ?? [];
  const same = (a: string | null, b: string | null) => (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
  const twins = product.color ? others.filter(o => same(o.color, product.color) && same(o.model, product.model)) : [];
  const rest = others.filter(o => !twins.includes(o));

  for (const item of [product, ...twins]) {
    const images: string[] = item.images ?? [];
    const keepFirst = !others.length || Object.values(item.phone_photos ?? {}).includes(images[0]) || rest.some(o => (o.images ?? []).includes(images[0]));
    const { error } = await service.from("products").update({ images: [url, ...(keepFirst ? images : images.slice(1))] }).eq("id", item.id);
    if (error) return { ok: false, error: "Could not save the photo." };
  }
  refresh(productId, product.slug);
  return { ok: true };
}
