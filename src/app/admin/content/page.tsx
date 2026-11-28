import Link from "next/link";
import { redirect } from "next/navigation";
import { contentKinds, type StoreContent } from "@/lib/storefront/types";
import { isStorefrontId } from "@/lib/storefront/validation";
import { saveContent } from "./actions";
import { StorefrontAdminForm } from "./admin-form";
import { getStorefrontStaff, storefrontAccessMessage, storefrontWriteError } from "./staff";

type AdminContent = StoreContent & { published: boolean };

const control = "mt-1 block w-full rounded-lg border border-border bg-bg px-3 py-2 text-text";

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[]; new?: string }>;
}) {
  const { supabase, access } = await getStorefrontStaff();
  if (access === "sign-in") redirect("/admin/login");

  const { edit, new: creating } = await searchParams;
  const editing = typeof edit === "string" && isStorefrontId(edit);
  const manageEntry = creating === "1" || editing;
  const rows = access === "allowed"
    ? await supabase.from("storefront_content").select("id,kind,slug,title,published,sort_order")
        .order("kind").order("sort_order").order("slug")
        .returns<Pick<AdminContent, "id" | "kind" | "slug" | "title" | "published" | "sort_order">[]>()
    : null;
  const entry = access === "allowed" && editing
    ? await supabase.from("storefront_content")
        .select("id,kind,slug,title,summary,body,image_url,link_url,sort_order,published,metadata,product_id")
        .eq("id", edit).maybeSingle<AdminContent>()
    : null;
  const products = access === "allowed" && manageEntry
    ? await supabase.from("products").select("id,name,slug").order("name").limit(1000)
    : null;
  const record = entry?.data;
  const queryError = rows?.error ?? entry?.error ?? products?.error;

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Storefront content</h1>
        {access === "allowed" && (
          <Link href={manageEntry ? "/admin/content" : "/admin/content?new=1"} className="rounded-full border border-border px-4 py-2 text-sm">
            {manageEntry ? "Back to content" : "New entry"}
          </Link>
        )}
      </div>
      {access !== "allowed" ? (
        <p role="alert" className="mt-4 text-sm text-muted">{storefrontAccessMessage(access)}</p>
      ) : queryError ? (
        <p role="alert" className="mt-4 text-sm text-muted">{storefrontWriteError(queryError.code, "Could not load storefront content.")}</p>
      ) : edit && (!editing || !record) ? (
        <p role="alert" className="mt-4 text-sm text-muted">This content entry could not be found.</p>
      ) : manageEntry ? (
        <StorefrontAdminForm key={record?.id ?? "new"} action={saveContent.bind(null, record?.id ?? null)} editing={Boolean(record)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              Content type
              <select name="kind" className={control} defaultValue={record?.kind ?? "banner"}>
                {contentKinds.map((kind) => <option key={kind} value={kind}>{kind.charAt(0).toUpperCase() + kind.slice(1)}</option>)}
              </select>
            </label>
            <label className="text-sm">
              Slug
              <input name="slug" className={control} defaultValue={record?.slug} required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" />
            </label>
          </div>
          <label className="block text-sm">
            Title
            <input name="title" className={control} defaultValue={record?.title} required maxLength={160} />
          </label>
          <label className="block text-sm">
            Summary
            <textarea name="summary" className={control} defaultValue={record?.summary} rows={2} maxLength={1000} />
          </label>
          <label className="block text-sm">
            Body
            <textarea name="body" className={control} defaultValue={record?.body} rows={8} maxLength={30000} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              Image URL
              <input name="image_url" className={control} defaultValue={record?.image_url ?? ""} maxLength={2048} placeholder="/images/banner.webp" />
            </label>
            <label className="text-sm">
              Link URL
              <input name="link_url" className={control} defaultValue={record?.link_url ?? ""} maxLength={2048} placeholder="/products" />
            </label>
            <label className="text-sm">
              Sort order
              <input name="sort_order" type="number" className={control} defaultValue={record?.sort_order ?? 0} min={0} max={10000} required />
            </label>
            <label className="text-sm">
              Product ID
              <input name="product_id" list="content-products" className={control} defaultValue={record?.product_id ?? ""} maxLength={36} />
              <datalist id="content-products">
                {products?.data?.map((product) => <option key={product.id} value={product.id} label={`${product.name} (${product.slug})`} />)}
              </datalist>
              <span className="mt-1 block text-xs text-muted">Required for published reviews.</span>
            </label>
          </div>
          <label className="block text-sm">
            Metadata (JSON)
            <textarea
              name="metadata"
              aria-describedby="content-metadata-help"
              className={`${control} font-mono`}
              defaultValue={JSON.stringify(record?.metadata ?? {}, null, 2)}
              rows={4}
              maxLength={4000}
            />
          </label>
          <p id="content-metadata-help" className="text-xs text-muted">
            Banner fields are eyebrow and placement. Article accepts author. Location accepts address, hours and phone.
            Reviews accept a numeric rating from 1 to 5. FAQ and page metadata can be left empty.
          </p>
          <label className="flex items-center gap-2 text-sm">
            <input name="published" type="checkbox" defaultChecked={record?.published ?? false} />
            Published
          </label>
        </StorefrontAdminForm>
      ) : rows?.data?.length ? (
        <ul className="mt-6 divide-y divide-border overflow-hidden rounded-2xl border border-border">
          {rows.data.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="text-sm text-muted">{item.kind} · {item.slug} · {item.published ? "Published" : "Draft"}</p>
              </div>
              <Link href={`/admin/content?edit=${item.id}`} className="text-sm underline underline-offset-4" aria-label={`Edit ${item.title}`}>Edit</Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-muted">No content entries yet.</p>
      )}
    </main>
  );
}
