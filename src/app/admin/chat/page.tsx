import { redirect } from "next/navigation";
import { getAdminProductOptions, getBrands, getCategories } from "@/lib/queries";
import { getStorefrontStaff, storefrontAccessMessage } from "../content/staff";
import { AdminChat } from "./admin-chat";

export default async function AdminChatPage() {
  const { supabase, access } = await getStorefrontStaff();
  if (access === "sign-in") redirect("/admin/login");

  return <main className="ops-page w-full max-w-5xl!">
    <header className="ops-page-heading">
      <div>
        <h1>Chat</h1>
        <p className="ops-subtitle">Look up inventory, sales or orders, or prepare a product draft.</p>
      </div>
    </header>
    {access !== "allowed" ? (
      <p role="alert" className="ops-subtitle">{storefrontAccessMessage(access)}</p>
    ) : !process.env.GROQ_API_KEY?.trim() ? (
      <p role="status" className="ops-subtitle">Admin Chat is unavailable until GROQ_API_KEY is configured on the server.</p>
    ) : <ChatWithProductOptions supabase={supabase} />}
  </main>;
}

async function ChatWithProductOptions({ supabase }: { supabase: Awaited<ReturnType<typeof getStorefrontStaff>>["supabase"] }) {
  const [categories, brands, suppliers, allProducts] = await Promise.all([
    getCategories(), getBrands(), supabase.from("suppliers").select("id,name").order("name"), getAdminProductOptions(),
  ]);
  return <AdminChat options={{ categories, brands, suppliers: suppliers.data ?? [], allProducts }} />;
}
