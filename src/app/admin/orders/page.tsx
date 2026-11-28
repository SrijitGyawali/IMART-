import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatOrderNumber, formatPrice } from "@/lib/format";
import { isStorefrontId } from "@/lib/storefront/validation";
import { StoreIcon } from "@/components/store-icon";
import type { Order, OrderItem } from "@/lib/types";
import { StatusButtons } from "./[id]/status-buttons";

const statuses = ["new", "confirmed", "delivered", "cancelled"] as const;
const labels: Record<Order["status"], string> = { new: "New", confirmed: "Confirmed", delivered: "Delivered", cancelled: "Cancelled" };
const formatDate = (date: string) => new Date(date).toLocaleString("en-GB", { timeZone: "Asia/Kathmandu", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const pageSize = 25;

export default async function AdminOrdersPage({ searchParams }: {
  searchParams: Promise<{ status?: string; q?: string; sort?: string; page?: string; selected?: string }>;
}) {
  const params = await searchParams;
  const status = statuses.find(value => value === params.status) ?? "";
  const term = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const oldest = params.sort === "oldest";
  const pageInput = Number(params.page);
  const page = Number.isSafeInteger(pageInput) ? Math.max(1, Math.min(1000, pageInput)) : 1;
  const selectedId = typeof params.selected === "string" && isStorefrontId(params.selected) ? params.selected : null;
  const client = await createClient();

  let query = client.from("orders").select("id,order_number,customer_name,phone,address,delivery_method,payment_method,status,total,created_at", { count: "exact" })
    .order("created_at", { ascending: oldest }).order("id");
  if (status) query = query.eq("status", status);
  if (term) {
    const numeric = term.replace(/^\s*#?(?:IM-)?/i, "");
    const searchOrder = /^\d{1,9}$/.test(numeric) ? `,order_number.eq.${Number(numeric)}` : "";
    const pattern = JSON.stringify(`%${term.replace(/[%_\\]/g, "\\$&")}%`);
    query = query.or(`customer_name.ilike.${pattern},phone.ilike.${pattern}${searchOrder}`);
  }
  const [{ data, count, error }, selectedResult, itemResult] = await Promise.all([
    query.range((page - 1) * pageSize, page * pageSize - 1),
    selectedId ? client.from("orders").select("id,order_number,customer_name,phone,address,delivery_method,payment_method,status,total,created_at").eq("id", selectedId).maybeSingle() : null,
    selectedId ? client.from("order_items").select("id,product_name,quantity,price").eq("order_id", selectedId).order("id") : null,
  ]);
  const orders = (data ?? []) as Order[];
  const selected = selectedResult?.data as Order | null | undefined;
  const items = (itemResult?.data ?? []) as Pick<OrderItem, "id" | "product_name" | "quantity" | "price">[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / pageSize));
  function href(nextPage: number, nextSelected?: string) {
    const url = new URLSearchParams();
    if (status) url.set("status", status);
    if (term) url.set("q", term);
    if (oldest) url.set("sort", "oldest");
    if (nextPage > 1) url.set("page", String(nextPage));
    if (nextSelected) url.set("selected", nextSelected);
    return "/admin/orders" + (url.size ? "?" + url : "");
  }

  return <main className="ops-page">
    <header className="ops-page-heading">
      <div><h1>Orders</h1><p className="ops-subtitle">Find an order, review its items, and update fulfilment.</p></div>
      <Link className="ops-button ops-primary" href="/admin/sales/new"><StoreIcon name="plus" width={15} /> New POS sale</Link>
    </header>
    <div className="ops-board">
      <div>
        <form className="ops-filters" action="/admin/orders">
          <label>Search<input name="q" type="search" placeholder="Order number, customer or phone" defaultValue={term} maxLength={80} /></label>
          <label>Status<select name="status" defaultValue={status}><option value="">Any status</option>{statuses.map(value => <option key={value} value={value}>{labels[value]}</option>)}</select></label>
          <label>Sort<select name="sort" defaultValue={oldest ? "oldest" : ""}><option value="">Newest first</option><option value="oldest">Oldest first</option></select></label>
          <button className="ops-button" type="submit">Apply filters</button>
          {(term || status || oldest) && <Link className="ops-button" href="/admin/orders">Clear</Link>}
        </form>
        {error ? <p role="alert">Orders could not be loaded. <Link href={href(1)} className="underline">Return to the first page.</Link></p>
          : orders.length === 0 ? <div className="ops-table-wrap p-6">No orders match this view.</div>
          : <div className="ops-table-wrap"><table className="ops-table">
            <thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Status</th><th scope="col">Total</th><th scope="col">Placed</th><th scope="col"><span className="sr-only">Details</span></th></tr></thead>
            <tbody>{orders.map(order => <tr key={order.id} className={selectedId === order.id ? "ops-selected" : undefined}>
              <td className="font-semibold whitespace-nowrap"><Link href={href(page, order.id)} scroll={false}>{formatOrderNumber(order.order_number)}</Link></td>
              <td><div className="flex items-center gap-2"><span aria-hidden="true" className="ops-order-avatar">{order.customer_name.trim().split(/\s+/).slice(0, 2).map(name => name[0]?.toUpperCase()).join("")}</span><div>{order.customer_name}<p className="ops-count">{order.delivery_method === "pickup" ? "Store pickup" : "Delivery"}</p></div></div></td>
              <td><span className="ops-status" data-status={order.status}>{labels[order.status]}</span></td>
              <td className="font-semibold whitespace-nowrap">{formatPrice(order.total)}</td><td className="ops-count whitespace-nowrap">{formatDate(order.created_at)}</td>
              <td><Link className="ops-icon-button" href={href(page, order.id)} scroll={false} aria-label={`Review ${formatOrderNumber(order.order_number)}`}><StoreIcon name="chevron" width={15} /></Link></td>
            </tr>)}</tbody>
          </table></div>}
        {!error && <nav aria-label="Order pages" className="ops-pager"><span className="ops-count">{count ?? 0} orders · Page {page} of {pages}</span>{page > 1 && <Link className="ops-button" href={href(page - 1)}>Previous</Link>}{page < pages && <Link className="ops-button" href={href(page + 1)}>Next</Link>}</nav>}
      </div>
      {selected && <aside className="ops-detail" aria-label="Selected order details">
        <header className="ops-detail-header"><div><h2>{formatOrderNumber(selected.order_number)}</h2><p className="ops-subtitle">{formatDate(selected.created_at)} · Kathmandu time</p></div><Link href={href(page)} className="ops-icon-button" aria-label="Close order details" scroll={false}><StoreIcon name="close" width={16} /></Link></header>
        <section><span className="ops-status" data-status={selected.status}>{labels[selected.status]}</span><h3 className="mt-3">{selected.customer_name}</h3><p>{selected.delivery_method === "pickup" ? "Pickup in Amarpath" : selected.address}</p><p className="ops-subtitle">Payment method: {selected.payment_method === "qr" ? "QR" : "Cash"}</p>{selected.phone && <a className="ops-button mt-3" href={`tel:${selected.phone}`}>Call customer</a>}</section>
        <section><h3>Order items</h3>{itemResult?.error ? <p>Items could not be loaded.</p> : items.length ? <ul className="divide-y divide-border">{items.map(item => <li key={item.id} className="flex justify-between gap-3 py-2"><span>{item.product_name} × {item.quantity}</span><strong className="whitespace-nowrap">{formatPrice(item.quantity * item.price)}</strong></li>)}</ul> : <p>No order items recorded.</p>}</section>
        <section><div className="mb-3 flex justify-between gap-3 font-semibold"><span>Total</span><span>{formatPrice(selected.total)}</span></div><StatusButtons order={selected} /><Link href={`/admin/orders/${selected.id}`} className="ops-button mt-3">Open full order</Link></section>
      </aside>}
      {selectedId && !selected && <aside className="ops-detail"><p role="status">This order could not be loaded.</p><Link className="ops-button mt-2" href={href(page)}>Close</Link></aside>}
    </div>
  </main>;
}
