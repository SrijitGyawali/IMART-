"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { productSchema, supplierSchema, brandSchema } from "@/lib/validation";
import { randomUUID } from "crypto";
import { getStorefrontStaff, storefrontAccessMessage, storefrontWriteError } from "./content/staff";
import { isStorefrontId } from "@/lib/storefront/validation";
import { isIphoneModel, listingName, modelCode, modelSlug } from "@/lib/iphone-models";
import { findAppleModel } from "@/lib/apple-catalog";
import { caseName, phonePhotoField, photoGroups } from "@/lib/phone-cases";
import { filesIn, uploadProductImages } from "@/lib/supabase/product-images";

type VariantMatrix = { model: string; categorySlug: string; colours: string[]; storages: { storage: string; price: number }[]; stock: Record<string, number> };

function readColourVariants(raw: FormDataEntryValue | null): { colours: string[]; stock: Record<string, number> } | null | "invalid" {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const data = JSON.parse(raw) as { colours?: unknown; stock?: unknown };
    if (!Array.isArray(data.colours)) return "invalid";
    const colours = [...new Set(data.colours.filter((c): c is string => typeof c === "string").map(c => c.trim()).filter(c => c && c.length <= 40))].slice(0, 20);
    if (!colours.length) return "invalid";
    const stockIn = (data.stock && typeof data.stock === "object" ? data.stock : {}) as Record<string, unknown>;
    const stock: Record<string, number> = {};
    for (const c of colours) {
      const n = Math.trunc(Number(stockIn[c] ?? 0));
      stock[c] = Number.isFinite(n) && n >= 0 && n <= 100000 ? n : 0;
    }
    return { colours, stock };
  } catch {
    return "invalid";
  }
}

function readPhoneCase(raw: FormDataEntryValue | null): { models: string[]; colours: string[]; stock: Record<string, number> } | null | "invalid" {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const data = JSON.parse(raw) as { models?: unknown; colours?: unknown; stock?: unknown };
    if (!Array.isArray(data.models) || !Array.isArray(data.colours)) return "invalid";
    const models = [...new Set(data.models.filter(isIphoneModel))];
    const colours = [...new Set(data.colours.filter((c): c is string => typeof c === "string").map(c => c.replace(/\|/g, " ").trim()).filter(c => c && c.length <= 40))];
    const versions = colours.length || 1;
    if (!models.length || models.length * versions > 120) return "invalid";
    const stockIn = (data.stock && typeof data.stock === "object" ? data.stock : {}) as Record<string, unknown>;
    const stock: Record<string, number> = {};
    for (const c of colours.length ? colours : [""]) for (const m of models) {
      const n = Math.trunc(Number(stockIn[`${c}|${m}`] ?? 0));
      stock[`${c}|${m}`] = Number.isFinite(n) && n >= 0 && n <= 100000 ? n : 0;
    }
    return { models, colours, stock };
  } catch {
    return "invalid";
  }
}

function readVariantMatrix(raw: FormDataEntryValue | null): VariantMatrix | null | "invalid" {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const data = JSON.parse(raw) as { model?: unknown; colours?: unknown; storages?: unknown; stock?: unknown };
    const found = findAppleModel(typeof data.model === "string" ? data.model : "");
    if (!found || !Array.isArray(data.colours) || !Array.isArray(data.storages)) return "invalid";
    const colours = [...new Set(data.colours.filter((c): c is string => typeof c === "string").map(c => c.trim()).filter(c => c && c.length <= 40))].slice(0, 20);
    const storages = data.storages.flatMap(item => {
      const s = item as { storage?: unknown; price?: unknown };
      const price = Number(s.price);
      const storage = typeof s.storage === "string" ? s.storage.replace(/[|,]/g, " ").trim() : null;
      return storage !== null && storage.length <= 60 && (storage || !found.model.options.length) && Number.isFinite(price) && price > 0 && price < 100_000_000
        ? [{ storage, price }] : [];
    });
    if (!colours.length || !storages.length || storages.length !== data.storages.length) return "invalid";
    if (new Set(storages.map(s => s.storage.toLowerCase())).size !== storages.length || colours.length * storages.length > 120) return "invalid";
    const stockIn = (data.stock && typeof data.stock === "object" ? data.stock : {}) as Record<string, unknown>;
    const stock: Record<string, number> = {};
    for (const c of colours) for (const s of storages) {
      const n = Math.trunc(Number(stockIn[`${c}|${s.storage}`] ?? 0));
      stock[`${c}|${s.storage}`] = Number.isFinite(n) && n >= 0 && n <= 100000 ? n : 0;
    }
    return { model: found.model.name, categorySlug: found.family.categorySlug, colours, storages, stock };
  } catch {
    return "invalid";
  }
}
import { normalizeSelection, type BulkResult } from "@/lib/admin-selection";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  return supabase;
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function updateOrderStatus(
  orderId: string,
  status: "new" | "confirmed" | "delivered" | "cancelled"
) {
  const { supabase, access } = await getStorefrontStaff();
  if (access !== "allowed") return { ok: false, error: storefrontAccessMessage(access) };
  if (!isStorefrontId(orderId) || !["new", "confirmed", "delivered", "cancelled"].includes(status)) {
    return { ok: false, error: "Choose a valid order and status." };
  }
  const { error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", orderId);

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: !error, error: error?.message };
}

interface SaveResult {
  ok: boolean;
  error?: string;
}

export async function saveProduct(
  productId: string | null,
  formData: FormData
): Promise<SaveResult> {
  const { access } = await getStorefrontStaff();
  if (access !== "allowed") return { ok: false, error: storefrontAccessMessage(access) };

  const matrix = productId ? null : readVariantMatrix(formData.get("variant_matrix"));
  if (matrix === "invalid") return { ok: false, error: "Choose at least one colour, and enter a price for at least one size." };
  const colourVariants = productId || matrix ? null : readColourVariants(formData.get("colour_variants"));
  if (colourVariants === "invalid") return { ok: false, error: "Choose at least one colour." };
  if (colourVariants) formData.set("stock", "0");
  const phoneCase = productId || matrix || colourVariants ? null : readPhoneCase(formData.get("phone_case"));
  if (phoneCase === "invalid") return { ok: false, error: "Choose which iPhone this case is for." };
  if (phoneCase) formData.set("stock", "0");
  if (matrix) {
    formData.set("price", String(Math.min(...matrix.storages.map(s => s.price))));
    formData.set("stock", "0");
  }

  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    price: formData.get("price"),
    compare_at_price: formData.get("compare_at_price") ?? "",
    specifications: formData.get("specifications") ?? "",
    stock: productId ? 0 : formData.get("stock"),
    description: formData.get("description") ?? "",
    category_id: formData.get("category_id") ?? "",
    featured: formData.get("featured") === "on",
    active: formData.get("active") === "on",
    brand_id: formData.get("brand_id") ?? "",
    model: formData.get("model") ?? "",
    color: formData.get("color") ?? "",
    storage: formData.get("storage") ?? "",
    ram: formData.get("ram") ?? "",
    sku: formData.get("sku") ?? "",
    barcode: formData.get("barcode") ?? "",
    purchase_price: formData.get("purchase_price") || 0,
    min_stock: formData.get("min_stock") || 2,
    supplier_id: formData.get("supplier_id") ?? "",
    warranty_months: formData.get("warranty_months") || 0,
    imei_tracked: formData.get("imei_tracked") === "on",
    variant_of: formData.get("variant_of") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid product data",
    };
  }

  const service = createServiceClient();
  let productGroupId: string | null = null;
  if (parsed.data.variant_of) {
    const { data: target } = await service
      .from("products")
      .select("id, product_group_id")
      .eq("id", parsed.data.variant_of)
      .single();

    if (target) {
      productGroupId = target.product_group_id ?? randomUUID();
      if (!target.product_group_id) {
        await service
          .from("products")
          .update({ product_group_id: productGroupId })
          .eq("id", target.id);
      }
    }
  }

  let images: string[] = [];
  try {
    images = JSON.parse((formData.get("kept_images") as string) || "[]");
  } catch {
    images = [];
  }

  const uploaded = await uploadProductImages(service, filesIn(formData, "new_images"), parsed.data.slug);
  if (!uploaded.ok) return { ok: false, error: uploaded.error };
  images.push(...uploaded.urls);

  const colourPhotos = new Map<string, string[]>();
  async function uploadColourPhotos(colour: string): Promise<string | null> {
    const own = filesIn(formData, `colour_image:${colour}`);
    const result = await uploadProductImages(service, own, `${parsed.data!.slug}-${modelSlug(colour)}`);
    if (!result.ok) return `${colour} photo: ${result.error}`;
    colourPhotos.set(colour, result.urls);
    return null;
  }

  const row = {
    name: parsed.data.name,
    slug: parsed.data.slug,
    price: parsed.data.price,
    compare_at_price: parsed.data.compare_at_price,
    specifications: parsed.data.specifications,
    description: parsed.data.description,
    category_id: parsed.data.category_id || null,
    featured: parsed.data.featured,
    images,
    brand_id: parsed.data.brand_id || null,
    model: parsed.data.model,
    color: parsed.data.color,
    storage: parsed.data.storage,
    ram: parsed.data.ram,
    sku: parsed.data.sku || null,
    barcode: parsed.data.barcode || null,
    purchase_price: parsed.data.purchase_price,
    min_stock: parsed.data.min_stock,
    supplier_id: parsed.data.supplier_id || null,
    warranty_months: parsed.data.warranty_months,
    imei_tracked: parsed.data.imei_tracked,
    ...(productGroupId ? { product_group_id: productGroupId } : {}),
  };

  if (matrix) {
    const groupId = randomUUID();
    const brandId = row.brand_id
      ?? (await service.from("brands").select("id").ilike("name", "apple").limit(1).maybeSingle()).data?.id
      ?? null;
    const categoryId = row.category_id
      ?? (await service.from("categories").select("id").eq("slug", matrix.categorySlug).limit(1).maybeSingle()).data?.id
      ?? null;
    for (const colour of matrix.colours) {
      const failed = await uploadColourPhotos(colour);
      if (failed) return { ok: false, error: failed };
    }
    const nameColour = (colour: string) => (matrix.colours.length > 1 ? colour : "");
    const rows = matrix.storages.flatMap(({ storage, price }) => matrix.colours.map(colour => ({
      ...row,
      brand_id: brandId,
      category_id: categoryId,
      images: [...(colourPhotos.get(colour) ?? []), ...images],
      name: [parsed.data.name.trim(), storage, nameColour(colour)].filter(Boolean).join(" "),
      slug: [parsed.data.slug, modelSlug(storage), modelSlug(nameColour(colour))].filter(Boolean).join("-"),
      price,
      compare_at_price: null,
      model: matrix.model,
      color: colour,
      storage,
      sku: null,
      barcode: null,
      product_group_id: groupId,
      stock: matrix.stock[`${colour}|${storage}`] ?? 0,
      active: parsed.data.active,
    })));
    const { error: matrixError } = await service.from("products").insert(rows);
    if (matrixError) {
      if (matrixError.code === "23505") {
        return { ok: false, error: "This product is already in your inventory. Open it there and use “Add more colours or sizes”, or change the web address to list it again." };
      }
      return { ok: false, error: storefrontWriteError(matrixError.code, "Could not create the listings. Try again.") };
    }
    revalidatePath("/admin/products");
    revalidatePath("/products");
    revalidatePath("/");
    return { ok: true };
  }

  if (colourVariants) {
    const groupId = randomUUID();
    for (const colour of colourVariants.colours) {
      const failed = await uploadColourPhotos(colour);
      if (failed) return { ok: false, error: failed };
    }
    const rows = colourVariants.colours.map(colour => ({
      ...row,
      images: [...(colourPhotos.get(colour) ?? []), ...images],
      name: `${parsed.data.name.trim()} ${colour}`,
      slug: `${parsed.data.slug}-${modelSlug(colour)}`,
      color: colour,
      sku: parsed.data.sku ? `${parsed.data.sku}-${modelCode(colour)}` : null,
      barcode: null,
      product_group_id: groupId,
      stock: colourVariants.stock[colour] ?? 0,
      active: parsed.data.active,
    }));
    const { error: colourError } = await service.from("products").insert(rows);
    if (colourError) {
      if (colourError.code === "23505") {
        return { ok: false, error: colourError.message.includes("sku")
          ? "One of the generated SKUs is already in use. Change the SKU and try again."
          : "A listing with one of these web addresses already exists. Change the slug and try again." };
      }
      return { ok: false, error: storefrontWriteError(colourError.code, "Could not create the listings. Try again.") };
    }
    revalidatePath("/admin/products");
    revalidatePath("/products");
    revalidatePath("/");
    return { ok: true };
  }

  if (phoneCase) {
    const groupId = randomUUID();
    const categoryId = row.category_id
      ?? (await service.from("categories").select("id").eq("slug", "cases").limit(1).maybeSingle()).data?.id
      ?? null;
    const rows: (typeof row & { phone_photos: Record<string, string>; stock: number; active: boolean })[] = [];
    for (const caseColour of phoneCase.colours.length ? phoneCase.colours : [""]) {
      for (const group of photoGroups(phoneCase.models)) {
        const phonePhotos: Record<string, string> = {};
        for (const phoneColour of group.colours) {
          const result = await uploadProductImages(service, filesIn(formData, phonePhotoField(caseColour, group.key, phoneColour)).slice(0, 1), `${parsed.data.slug}-${modelSlug(phoneColour)}`);
          if (!result.ok) return { ok: false, error: `${phoneColour} iPhone photo: ${result.error}` };
          if (result.urls[0]) phonePhotos[phoneColour] = result.urls[0];
        }
        for (const model of group.models) {
          const nameColour = phoneCase.colours.length > 1 ? caseColour : "";
          rows.push({
            ...row,
            name: caseName(parsed.data.name, model, nameColour),
            slug: [parsed.data.slug, phoneCase.models.length > 1 ? modelSlug(model) : "", modelSlug(nameColour)].filter(Boolean).join("-"),
            category_id: categoryId,
            model,
            color: caseColour,
            storage: "",
            sku: null,
            barcode: null,
            images: [...Object.values(phonePhotos), ...images],
            phone_photos: phonePhotos,
            product_group_id: groupId,
            stock: phoneCase.stock[`${caseColour}|${model}`] ?? 0,
            active: parsed.data.active,
          });
        }
      }
    }
    const { error: caseError } = await service.from("products").insert(rows);
    if (caseError) {
      return { ok: false, error: caseError.code === "23505"
        ? "A product with this web address already exists. Change the name or the web address and try again."
        : storefrontWriteError(caseError.code, "Could not create the case. Try again.") };
    }
    revalidatePath("/admin/products");
    revalidatePath("/products");
    revalidatePath("/");
    return { ok: true };
  }

  let fitModels: string[] = [];
  try {
    const raw: unknown = JSON.parse((formData.get("fit_models") as string) || "[]");
    fitModels = Array.isArray(raw) ? [...new Set(raw.filter(isIphoneModel))].slice(0, 80) : [];
  } catch {
    fitModels = [];
  }
  if (!productId && fitModels.length > 0) {
    const groupId = randomUUID();
    const rows = fitModels.map(model => ({
      ...row,
      name: listingName(parsed.data.name, model),
      slug: `${parsed.data.slug}-${modelSlug(model)}`,
      model,
      sku: parsed.data.sku ? `${parsed.data.sku}-${modelCode(model)}` : null,
      barcode: null,
      product_group_id: groupId,
      stock: parsed.data.stock,
      active: parsed.data.active,
    }));
    const { error: bulkError } = await service.from("products").insert(rows);
    if (bulkError) {
      if (bulkError.code === "23505") {
        return { ok: false, error: bulkError.message.includes("sku")
          ? "One of the generated SKUs is already in use. Change the SKU and try again."
          : "A listing with one of these web addresses already exists. Change the slug and try again." };
      }
      return { ok: false, error: storefrontWriteError(bulkError.code, "Could not create the listings. Try again.") };
    }
    revalidatePath("/admin/products");
    revalidatePath("/products");
    revalidatePath("/");
    return { ok: true };
  }

  const mutation = productId
    ? service.from("products").update(row).eq("id", productId)
    : service.from("products").insert({ ...row, stock: parsed.data.stock, active: parsed.data.active });
  const { data: saved, error } = await mutation.select("id").maybeSingle();

  if (error) {
    if (error.code === "23505") {
      const field = error.message.includes("sku")
        ? "SKU"
        : error.message.includes("barcode")
          ? "Barcode"
          : "Slug";
      return { ok: false, error: `That ${field} is already in use` };
    }
    return { ok: false, error: storefrontWriteError(error.code, "Could not save the product. Try again.") };
  }
  if (!saved) return { ok: false, error: "The product could not be found." };

  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/products/[slug]", "page");
  revalidatePath("/");
  return { ok: true };
}

export async function adjustProductStock(
  productId: string,
  quantityChange: number,
  note: string
): Promise<SaveResult> {
  const { supabase, access } = await getStorefrontStaff();
  if (access !== "allowed") return { ok: false, error: storefrontAccessMessage(access) };
  if (!isStorefrontId(productId) || !Number.isInteger(quantityChange) || !quantityChange || Math.abs(quantityChange) > 100000 || typeof note !== "string" || !note.trim() || note.trim().length > 240) {
    return { ok: false, error: "Enter a valid quantity and a reason up to 240 characters." };
  }

  const { error } = await supabase.rpc("adjust_stock", {
    p_product_id: productId,
    p_quantity_change: quantityChange,
    p_note: note.trim(),
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/products/[slug]", "page");
  revalidatePath("/");
  return { ok: true };
}

export async function setProductsVisibility(productIds: string[], active: boolean): Promise<BulkResult> {
  const { supabase, access } = await getStorefrontStaff();
  if (access !== "allowed") return { ok: false, error: storefrontAccessMessage(access) };
  const ids = normalizeSelection(productIds, isStorefrontId);
  if (!ids || typeof active !== "boolean") return { ok: false, error: "Select between 1 and 50 products." };

  let query = supabase.from("products").update({ active }).in("id", ids).eq("active", !active);
  if (active) query = query.gt("price", 0);
  const { data, error } = await query.select("id");
  if (error) return { ok: false, error: storefrontWriteError(error.code, "Could not update the selected listings.") };
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/products/[slug]", "page");
  revalidatePath("/");
  return { ok: true, changed: data.length };
}

export async function deleteProducts(productIds: string[]): Promise<BulkResult> {
  const { access } = await getStorefrontStaff();
  if (access !== "allowed") return { ok: false, error: storefrontAccessMessage(access) };
  const ids = normalizeSelection(productIds, isStorefrontId);
  if (!ids) return { ok: false, error: "Select between 1 and 50 products." };

  const service = createServiceClient();
  const { data, error } = await service.from("products").delete().in("id", ids).select("id");
  if (error) {
    return { ok: false, error: error.code === "23503"
      ? "Some of these products are linked to sales or stock records and can't be deleted. Hide them instead."
      : storefrontWriteError(error.code, "Could not delete the selected products.") };
  }
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/products/[slug]", "page");
  revalidatePath("/");
  return { ok: true, changed: data.length };
}

export async function setProductVisibility(productId: string, active: boolean): Promise<SaveResult> {
  const result = await setProductsVisibility([productId], active);
  if (!result.ok || result.changed) return result;
  return { ok: false, error: active ? "Set a selling price before publishing, or refresh if the listing is already published." : "Refresh the page to check the listing’s visibility." };
}

export async function saveSupplier(
  supplierId: string | null,
  formData: FormData
): Promise<SaveResult> {
  const supabase = await requireUser();

  const parsed = supplierSchema.safeParse({
    name: formData.get("name"),
    company: formData.get("company") ?? "",
    contact_person: formData.get("contact_person") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    address: formData.get("address") ?? "",
    pan_vat: formData.get("pan_vat") ?? "",
    bank_details: formData.get("bank_details") ?? "",
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid supplier data",
    };
  }

  const { error } = supplierId
    ? await supabase.from("suppliers").update(parsed.data).eq("id", supplierId)
    : await supabase.from("suppliers").insert(parsed.data);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/suppliers");
  return { ok: true };
}

export async function saveBrand(
  brandId: string | null,
  formData: FormData
): Promise<SaveResult> {
  const supabase = await requireUser();

  const parsed = brandSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid brand data",
    };
  }

  const { error } = brandId
    ? await supabase.from("brands").update(parsed.data).eq("id", brandId)
    : await supabase.from("brands").insert(parsed.data);

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "That slug is already in use" };
    }
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/brands");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  return { ok: true };
}

export async function deleteBrands(brandIds: string[]): Promise<BulkResult> {
  const { supabase, access } = await getStorefrontStaff();
  if (access !== "allowed") return { ok: false, error: storefrontAccessMessage(access) };
  const ids = normalizeSelection(brandIds, isStorefrontId);
  if (!ids) return { ok: false, error: "Select between 1 and 50 brands." };

  const { data, error } = await supabase.from("brands").delete().in("id", ids).select("id");
  if (error) return { ok: false, error: storefrontWriteError(error.code, "Could not remove the selected brands.") };

  revalidatePath("/admin/brands");
  revalidatePath("/admin/products");
  revalidatePath("/brands");
  revalidatePath("/products");
  revalidatePath("/products/[slug]", "page");
  revalidatePath("/");
  return { ok: true, changed: data.length };
}

export async function deleteSupplier(supplierId: string): Promise<SaveResult> {
  const supabase = await requireUser();

  const { error } = await supabase.from("suppliers").delete().eq("id", supplierId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/suppliers");
  return { ok: true };
}

export async function deleteProduct(productId: string): Promise<SaveResult> {
  const { access } = await getStorefrontStaff();
  if (access !== "allowed") return { ok: false, error: storefrontAccessMessage(access) };
  const service = createServiceClient();

  const { error } = await service.from("products").delete().eq("id", productId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");
  return { ok: true };
}
