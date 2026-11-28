import { createClient } from "@/lib/supabase/server";
import { AdminSidebar } from "./admin-sidebar";
import "./operations.css";

export const metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <>{children}</>;
  const { count } = await supabase.from("store_notifications").select("id", { count: "exact", head: true }).is("read_at", null);

  return <div className="ops-shell">
    <a className="ops-skip print:hidden" href="#admin-content">Skip to admin content</a>
    <AdminSidebar unreadNotifications={count ?? 0} />
    <div id="admin-content" className="ops-content">{children}</div>
  </div>;
}
