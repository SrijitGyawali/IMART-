import Link from "next/link";
import { redirect } from "next/navigation";
import type { StorefrontCategory } from "@/lib/storefront/types";
import { isStorefrontId } from "@/lib/storefront/validation";
import { StorefrontAdminForm } from "../content/admin-form";
import { getStorefrontStaff, storefrontAccessMessage, storefrontWriteError } from "../content/staff";
import { saveCategory } from "./actions";

const control = "mt-1 block w-full rounded-lg border border-border bg-bg px-3 py-2 text-text";

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[]; new?: string }>;
}) {
  const { supabase, access } = await getStorefrontStaff();
  if (access === "sign-in") redirect("/admin/login");

  const { edit, new: creating } = await searchParams;
  const result = access === "allowed"
    ? await supabase.from("categories").select("id,name,slug,parent_id,image_url,sort_order")
        .order("sort_order").order("name").returns<StorefrontCategory[]>()
    : null;
  const categories = result?.data ?? [];
  const record = typeof edit === "string" && isStorefrontId(edit) ? categories.find(({ id }) => id === edit) : undefined;
  const manageEntry = creating === "1" || Boolean(record);
  const categoryNames = new Map(categories.map(({ id, name }) => [id, name]));

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Categories</h1>
        {access === "allowed" && (
          <Link href={manageEntry ? "/admin/categories" : "/admin/categories?new=1"} className="rounded-full border border-border px-4 py-2 text-sm">
            {manageEntry ? "Back to categories" : "New category"}
          </Link>
        )}
      </div>
      {access !== "allowed" ? (
        <p role="alert" className="mt-4 text-sm text-muted">{storefrontAccessMessage(access)}</p>
      ) : result?.error ? (
        <p role="alert" className="mt-4 text-sm text-muted">{storefrontWriteError(result.error.code, "Could not load categories.")}</p>
      ) : edit && !record ? (
        <p role="alert" className="mt-4 text-sm text-muted">This category could not be found.</p>
      ) : manageEntry ? (
        <StorefrontAdminForm key={record?.id ?? "new"} action={saveCategory.bind(null, record?.id ?? null)} editing={Boolean(record)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              Name
              <input name="name" className={control} defaultValue={record?.name} required maxLength={100} />
            </label>
            <label className="text-sm">
              Slug
              <input name="slug" className={control} defaultValue={record?.slug} required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" />
            </label>
            <label className="text-sm">
              Parent category
              <select name="parent_id" className={control} defaultValue={record?.parent_id ?? ""}>
                <option value="">None</option>
                {categories.filter(({ id }) => id !== record?.id).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            <label className="text-sm">
              Sort order
              <input name="sort_order" type="number" className={control} defaultValue={record?.sort_order ?? 0} min={0} max={10000} required />
            </label>
          </div>
          <label className="block text-sm">
            Image URL
            <input name="image_url" className={control} defaultValue={record?.image_url ?? ""} maxLength={2048} placeholder="/images/category.webp" />
          </label>
        </StorefrontAdminForm>
      ) : categories.length ? (
        <ul className="mt-6 divide-y divide-border overflow-hidden rounded-2xl border border-border">
          {categories.map((category) => (
            <li key={category.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div>
                <p className="font-medium">{category.name}</p>
                <p className="text-sm text-muted">{category.slug}{category.parent_id && ` · In ${categoryNames.get(category.parent_id) ?? "parent category"}`}</p>
              </div>
              <Link href={`/admin/categories?edit=${category.id}`} className="text-sm underline underline-offset-4" aria-label={`Edit ${category.name}`}>Edit</Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-muted">No categories yet.</p>
      )}
    </main>
  );
}
