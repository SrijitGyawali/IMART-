"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  isStorefrontId,
  isStorefrontSlug,
  readStorefrontOrder,
  readStorefrontText,
  readStorefrontUrl,
} from "@/lib/storefront/validation";
import { getStorefrontStaff, storefrontAccessMessage, storefrontWriteError } from "../content/staff";

function categoryFields(form: FormData) {
  const name = readStorefrontText(form, "name", "Name", 100);
  const slug = readStorefrontText(form, "slug", "Slug", 100);
  const parentId = readStorefrontText(form, "parent_id", "Parent category ID", 36);
  if (!name) throw new Error("Enter a category name.");
  if (!isStorefrontSlug(slug)) throw new Error("Use lowercase letters, numbers and hyphens for the slug.");
  if (parentId && !isStorefrontId(parentId)) throw new Error("Choose a valid parent category.");

  return {
    name,
    slug,
    parent_id: parentId || null,
    image_url: readStorefrontUrl(form, "image_url", "image"),
    sort_order: readStorefrontOrder(form),
  };
}

export async function saveCategory(id: string | null, _previous: string, form: FormData): Promise<string> {
  const { supabase, access } = await getStorefrontStaff();
  if (access !== "allowed") return storefrontAccessMessage(access);
  if (id !== null && (typeof id !== "string" || !isStorefrontId(id))) return "Invalid category ID.";

  if (form.get("intent") === "delete") {
    if (!id) return "Save this category before deleting it.";
    const { data, error } = await supabase.from("categories").delete().eq("id", id).select("id").maybeSingle();
    if (error?.code === "23503") return "Reassign this category’s products and child categories before deleting it.";
    if (error) return storefrontWriteError(error.code, "Could not delete the category.");
    if (!data) return "This category is no longer available.";
  } else {
    let fields;
    try {
      fields = categoryFields(form);
    } catch (error) {
      return error instanceof Error ? error.message : "Invalid category.";
    }

    const mutation = id
      ? supabase.from("categories").update(fields).eq("id", id)
      : supabase.from("categories").insert(fields);
    const { data, error } = await mutation.select("id").maybeSingle();
    if (error?.code === "23503") return "Choose an existing parent category.";
    if (error?.code === "23514") return "Choose a parent outside this category’s own hierarchy.";
    if (error) return storefrontWriteError(error.code, "Could not save the category.");
    if (!data) return "This category is no longer available.";
  }

  revalidatePath("/", "layout");
  redirect("/admin/categories");
}
