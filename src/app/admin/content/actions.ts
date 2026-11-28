"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { contentKinds, type ContentKind } from "@/lib/storefront/types";
import {
  isStorefrontId,
  isStorefrontSlug,
  parseContentMetadata,
  readStorefrontOrder,
  readStorefrontText,
  readStorefrontUrl,
} from "@/lib/storefront/validation";
import { getStorefrontStaff, storefrontAccessMessage, storefrontWriteError } from "./staff";

function contentFields(form: FormData) {
  const kind = readStorefrontText(form, "kind", "Content type", 20) as ContentKind;
  const slug = readStorefrontText(form, "slug", "Slug", 100);
  const title = readStorefrontText(form, "title", "Title", 160);
  const productId = readStorefrontText(form, "product_id", "Product ID", 36);
  const publication = form.get("published");
  if (!contentKinds.includes(kind)) throw new Error("Choose a content type.");
  if (!isStorefrontSlug(slug)) throw new Error("Use lowercase letters, numbers and hyphens for the slug.");
  if (!title) throw new Error("Enter a title.");
  if (productId && !isStorefrontId(productId)) throw new Error("Enter a valid product ID.");
  if (publication !== null && publication !== "on") throw new Error("Invalid publication state.");

  const published = publication === "on";
  if (kind === "review" && published && !productId) throw new Error("Choose a product before publishing a review.");

  return {
    kind,
    slug,
    title,
    product_id: productId || null,
    published,
    summary: readStorefrontText(form, "summary", "Summary", 1000),
    body: readStorefrontText(form, "body", "Body", 30000),
    image_url: readStorefrontUrl(form, "image_url", "image"),
    link_url: readStorefrontUrl(form, "link_url", "link"),
    sort_order: readStorefrontOrder(form),
    metadata: parseContentMetadata(kind, readStorefrontText(form, "metadata", "Metadata", 4000)),
  };
}

export async function saveContent(id: string | null, _previous: string, form: FormData): Promise<string> {
  const { supabase, access } = await getStorefrontStaff();
  if (access !== "allowed") return storefrontAccessMessage(access);
  if (id !== null && (typeof id !== "string" || !isStorefrontId(id))) return "Invalid content ID.";

  if (form.get("intent") === "delete") {
    if (!id) return "Save this entry before deleting it.";
    const { data, error } = await supabase.from("storefront_content").delete().eq("id", id).select("id").maybeSingle();
    if (error) return storefrontWriteError(error.code, "Could not delete the content entry.");
    if (!data) return "This entry is no longer available.";
  } else {
    let fields;
    try {
      fields = contentFields(form);
    } catch (error) {
      return error instanceof Error ? error.message : "Invalid content.";
    }

    const mutation = id
      ? supabase.from("storefront_content").update(fields).eq("id", id)
      : supabase.from("storefront_content").insert(fields);
    const { data, error } = await mutation.select("id").maybeSingle();
    if (error?.code === "23503") return "Choose an existing product.";
    if (error) return storefrontWriteError(error.code, "Could not save the content entry.");
    if (!data) return "This entry is no longer available.";
  }

  revalidatePath("/", "layout");
  redirect("/admin/content");
}
