import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StoreIcon } from "@/components/store-icon";

export default async function AdminPage() {
  const client = await createClient();
  const [pending, active, drafts, soldOut, sales] = await Promise.all([
    client.from("orders").select("id", { count: "exact", head: true }).in("status", ["new", "confirmed"]),
    client.from("products").select("id", { count: "exact", head: true }).eq("active", true),
    client.from("products").select("id", { count: "exact", head: true }).eq("active", false),
    client.from("products").select("id", { count: "exact", head: true }).eq("active", true).eq("stock", 0),
    client.from("sales").select("id", { count: "exact", head: true }).eq("status", "completed"),
  ]);
  const metrics = [
    { title: "Open orders", count: pending.count, href: "/admin/orders" },
    { title: "Published products", count: active.count, href: "/admin/products?status=active" },
    { title: "Draft products", count: drafts.count, href: "/admin/products?status=draft" },
    { title: "Published and sold out", count: soldOut.count, href: "/admin/products?status=active&stock=out" },
    { title: "Completed POS sales", count: sales.count, href: "/admin/sales" },
  ];
  return <main className="ops-page">
    <header className="ops-page-heading"><div><h1>Store overview</h1><p className="ops-subtitle">Manage fulfilment, inventory and counter sales from one place.</p></div><Link className="ops-button ops-primary" href="/admin/sales/new"><StoreIcon name="plus" width={15} /> New sale</Link></header>
    <div className="ops-metrics">{metrics.map(metric => <Link className="ops-metric" key={metric.title} href={metric.href}><strong>{metric.count ?? "—"}</strong><span>{metric.title}</span></Link>)}</div>
    <div className="ops-pager mt-5"><Link className="ops-button" href="/admin/products/new">Add product <StoreIcon name="arrow" width={15} /></Link><Link className="ops-button" href="/admin/orders">Review orders <StoreIcon name="arrow" width={15} /></Link></div>
  </main>;
}
