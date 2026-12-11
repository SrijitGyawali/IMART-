"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { filesIn, uploadProductImages } from "@/lib/supabase/product-images";
import { isIphoneModel, modelSlug } from "@/lib/iphone-models";
import { phoneColours, sharesPhotos } from "@/lib/phone-cases";
import { isStorefrontId } from "@/lib/storefront/validation";
import { getStorefrontStaff, storefrontAccessMessage } from "../content/staff";

type Result = { ok: true } | { ok: false; error: string };
const COLUMNS = "id,slug,model,color,images,phone_photos,product_group_id";

export async function setPhonePhoto(productId: string, formData: FormData): Promise<Result> {
  const { access } = await getStorefrontStaff();
  if (access !== "allowed") return { ok: false, error: storefrontAccessMessage(access) };
  if (!isStorefrontId(productId)) return { ok: false, error: "Product not found." };

  const service = createServiceClient();
  const { data: product } = await service.from("products").select(COLUMNS).eq("id", productId).single();
  if (!product) return { ok: false, error: "Product not found." };

  const chosen = String(formData.get("model") ?? "");
  const model = isIphoneModel(product.model?.trim()) ? product.model.trim() : chosen;
  const colour = String(formData.get("colour") ?? "");
  if (!isIphoneModel(model)) return { ok: false, error: "Choose which iPhone this case is for." };
  if (!phoneColours(model).includes(colour)) return { ok: false, error: `${model} doesn't come in that colour.` };

  const [file] = filesIn(formData, "photo");
  let url: string | undefined;
  if (file) {
    const uploaded = await uploadProductImages(service, [file], `${product.slug}-${modelSlug(colour)}`);
    if (!uploaded.ok) return uploaded;
    url = uploaded.urls[0];
  }

  const { data: linked } = product.product_group_id
    ? await service.from("products").select(COLUMNS).eq("product_group_id", product.product_group_id).neq("id", productId)
    : { data: [] };
  const twins = (linked ?? []).filter(o => sharesPhotos(o.model, model) && (o.color ?? "") === (product.color ?? ""));

  for (const item of [product, ...twins]) {
    const { [colour]: old, ...rest } = (item.phone_photos ?? {}) as Record<string, string>;
    const images: string[] = item.images ?? [];
    const at = old ? images.indexOf(old) : -1;
    const next = images.filter(image => image !== old);
    if (url) next.splice(at >= 0 ? at : next.length, 0, url);
    const { error } = await service.from("products").update({
      images: next,
      phone_photos: url ? { ...rest, [colour]: url } : rest,
      ...(item.id === product.id ? { model } : {}),
    }).eq("id", item.id);
    if (error) return { ok: false, error: "Could not save the photo." };
  }

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}/edit`);
  revalidatePath("/products");
  revalidatePath("/products/[slug]", "page");
  revalidatePath("/");
  return { ok: true };
}
