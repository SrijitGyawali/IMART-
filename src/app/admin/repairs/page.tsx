import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import { isStorefrontId } from "@/lib/storefront/validation";
import { StoreIcon } from "@/components/store-icon";
import {
  DEVICE_CATEGORIES, PAYMENT_METHODS, PAYMENT_STATUSES, REPAIR_STATUSES, REPAIR_TYPES,
  formatRepairNumber, repairTotals, type RepairRecord, type RepairStatus,
} from "@/lib/repairs";

export const dynamic = "force-dynamic";

const pageSize = 25;
const formatDate = (date: string) => new Date(date).toLocaleDateString("en-GB", { timeZone: "Asia/Kathmandu", day: "numeric", month: "short", year: "numeric" });
const statusTone: Record<RepairStatus, string> = {
  received: "neutral", diagnosing: "neutral", repairing: "warning", waiting_parts: "warning", ready: "success", delivered: "success", cancelled: "danger",
};
const payTone = { unpaid: "danger", partial: "warning", paid: "success" } as const;
const columns = "id,repair_number,customer_name,phone,device_category,device_brand,device_model,imei,repair_types,problem_description,status,service_charge,discount,amount_paid,payment_status,payment_method,date_received,delivery_date,technician_name,notes,created_at,repair_parts(id,part_name,quantity,unit_cost,sell_price,supplier_id,suppliers(name))";

function monthStart() {
  const now = new Date(Date.now() + 345 * 60_000);
  return `${now.toISOString().slice(0, 7)}-01T00:00:00+05:45`;
}

export default async function AdminRepairsPage({ searchParams }: {
  searchParams: Promise<{ status?: string; payment?: string; q?: string; page?: string; selected?: string }>;
}) {
  const params = await searchParams;
  const status = (Object.keys(REPAIR_STATUSES) as RepairStatus[]).find(s => s === params.status) ?? "";
  const payment = (Object.keys(PAYMENT_STATUSES) as (keyof typeof PAYMENT_STATUSES)[]).find(s => s === params.payment) ?? "";
  const term = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const pageInput = Number(params.page);
  const page = Number.isSafeInteger(pageInput) ? Math.max(1, Math.min(1000, pageInput)) : 1;
  const selectedId = typeof params.selected === "string" && isStorefrontId(params.selected) ? params.selected : null;
  const client = await createClient();

  let query = client.from("repairs").select(columns, { count: "exact" }).order("date_received", { ascending: false }).order("repair_number", { ascending: false });
  if (status) query = query.eq("status", status);
  if (payment) query = query.eq("payment_status", payment);
  if (term) {
    const numeric = term.replace(/^\s*#?(?:RPR-)?/i, "");
    const byNumber = /^\d{1,9}$/.test(numeric) ? `,repair_number.eq.${Number(numeric)}` : "";
    const pattern = JSON.stringify(`%${term.replace(/[%_\\]/g, "\\$&")}%`);
    query = query.or(`customer_name.ilike.${pattern},phone.ilike.${pattern},device_model.ilike.${pattern}${byNumber}`);
  }
  const [{ data, count, error }, monthResult, selectedResult] = await Promise.all([
    query.range((page - 1) * pageSize, page * pageSize - 1),
    client.from("repairs").select("status,service_charge,discount,amount_paid,payment_status,repair_parts(quantity,unit_cost,sell_price)").gte("date_received", monthStart()).neq("status", "cancelled"),
    selectedId ? client.from("repairs").select(columns).eq("id", selectedId).maybeSingle() : null,
  ]);
  const repairs = (data ?? []) as unknown as RepairRecord[];
  const selected = selectedResult?.data as unknown as RepairRecord | null | undefined;
  const pages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  const month = ((monthResult.data ?? []) as unknown as RepairRecord[]).reduce((sum, r) => {
    const t = repairTotals(r, r.repair_parts ?? []);
    return { count: sum.count + 1, revenue: sum.revenue + t.total, profit: sum.profit + t.profit, due: sum.due + t.balance };
  }, { count: 0, revenue: 0, profit: 0, due: 0 });

  function href(nextPage: number, nextSelected?: string) {
    const url = new URLSearchParams();
    if (status) url.set("status", status);
    if (payment) url.set("payment", payment);
    if (term) url.set("q", term);
    if (nextPage > 1) url.set("page", String(nextPage));
    if (nextSelected) url.set("selected", nextSelected);
    return "/admin/repairs" + (url.size ? "?" + url : "");
  }
  const device = (r: RepairRecord) => r.device_category === "iphone" ? r.device_model : `${r.device_brand} ${r.device_model}`.trim();
  const typeList = (r: RepairRecord) => r.repair_types.map(t => REPAIR_TYPES[t as keyof typeof REPAIR_TYPES] ?? t).join(", ");
  const selectedTotals = selected ? repairTotals(selected, selected.repair_parts ?? []) : null;

  return <main className="ops-page">
    <header className="ops-page-heading">
      <div><h1>Repairs</h1><p className="ops-subtitle">Record walk-in repairs, the parts used, what they cost and what you earned.</p></div>
      <Link className="ops-button ops-primary" href="/admin/repairs/new"><StoreIcon name="plus" width={15} /> New repair</Link>
    </header>

    {!monthResult.error && <div className="ops-metrics mb-5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
      <div className="ops-metric"><span>Repairs this month</span><strong>{month.count}</strong></div>
      <div className="ops-metric"><span>Billed this month</span><strong>{formatPrice(month.revenue)}</strong></div>
      <div className="ops-metric"><span>Profit this month</span><strong className={month.profit < 0 ? "text-red-700" : "text-emerald-700"}>{formatPrice(month.profit)}</strong></div>
      <div className="ops-metric"><span>Still to collect</span><strong>{formatPrice(month.due)}</strong></div>
    </div>}

    <div className="ops-board">
      <div>
        <form className="ops-filters" action="/admin/repairs">
          <label>Search<input name="q" type="search" placeholder="Repair no., name, phone or model" defaultValue={term} maxLength={80} /></label>
          <label>Status<select name="status" defaultValue={status}><option value="">Any status</option>{Object.entries(REPAIR_STATUSES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label>Payment<select name="payment" defaultValue={payment}><option value="">Any</option>{Object.entries(PAYMENT_STATUSES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <button className="ops-button" type="submit">Apply filters</button>
          {(term || status || payment) && <Link className="ops-button" href="/admin/repairs">Clear</Link>}
        </form>
        {error ? <div className="ops-table-wrap p-6" role="alert">
            {error.code === "42703" || error.code === "PGRST200" ? "The repairs database update (migration 10) hasn't been applied yet." : "Repairs could not be loaded."}
          </div>
          : repairs.length === 0 ? <div className="ops-table-wrap p-6">{term || status || payment ? "No repairs match this view." : "No repairs recorded yet. Use “New repair” when a customer brings in a device."}</div>
          : <div className="ops-table-wrap"><table className="ops-table">
            <thead><tr><th scope="col">Repair</th><th scope="col">Customer</th><th scope="col">Device & work</th><th scope="col">Status</th><th scope="col">Payment</th><th scope="col">Bill</th><th scope="col">Profit</th><th scope="col"><span className="sr-only">Details</span></th></tr></thead>
            <tbody>{repairs.map(r => {
              const t = repairTotals(r, r.repair_parts ?? []);
              return <tr key={r.id} className={selectedId === r.id ? "ops-selected" : undefined}>
                <td className="whitespace-nowrap"><Link className="font-semibold" href={href(page, r.id)} scroll={false}>{formatRepairNumber(r.repair_number)}</Link><p className="ops-count">{formatDate(r.date_received)}</p></td>
                <td>{r.customer_name}<p className="ops-count">{r.phone}</p></td>
                <td>{device(r)}<p className="ops-count">{typeList(r)}</p></td>
                <td><span className="ops-status" data-tone={statusTone[r.status]}>{REPAIR_STATUSES[r.status]}</span></td>
                <td><span className="ops-status" data-tone={payTone[r.payment_status]}>{PAYMENT_STATUSES[r.payment_status]}</span></td>
                <td className="font-semibold whitespace-nowrap">{formatPrice(t.total)}</td>
                <td className={`whitespace-nowrap ${t.profit < 0 ? "text-red-700" : "text-emerald-700"}`}>{formatPrice(t.profit)}</td>
                <td><Link className="ops-icon-button" href={href(page, r.id)} scroll={false} aria-label={`Review ${formatRepairNumber(r.repair_number)}`}><StoreIcon name="chevron" width={15} /></Link></td>
              </tr>;
            })}</tbody>
          </table></div>}
        {!error && <nav aria-label="Repair pages" className="ops-pager"><span className="ops-count">{count ?? 0} repairs · Page {page} of {pages}</span>{page > 1 && <Link className="ops-button" href={href(page - 1)}>Previous</Link>}{page < pages && <Link className="ops-button" href={href(page + 1)}>Next</Link>}</nav>}
      </div>

      {selected && selectedTotals && <aside className="ops-detail" aria-label="Selected repair">
        <header className="ops-detail-header"><div><h2>{formatRepairNumber(selected.repair_number)}</h2><p className="ops-subtitle">Received {formatDate(selected.date_received)}{selected.delivery_date ? ` · Delivered ${formatDate(selected.delivery_date)}` : ""}</p></div><Link href={href(page)} className="ops-icon-button" aria-label="Close repair details" scroll={false}><StoreIcon name="close" width={16} /></Link></header>
        <section>
          <div className="flex flex-wrap gap-2"><span className="ops-status" data-tone={statusTone[selected.status]}>{REPAIR_STATUSES[selected.status]}</span><span className="ops-status" data-tone={payTone[selected.payment_status]}>{PAYMENT_STATUSES[selected.payment_status]}{selected.payment_method ? ` · ${PAYMENT_METHODS[selected.payment_method]}` : ""}</span></div>
          <h3 className="mt-3">{selected.customer_name}</h3><p>{selected.phone}</p>
          <p className="mt-2">{DEVICE_CATEGORIES[selected.device_category]} · {device(selected)}{selected.imei ? ` · ${selected.imei}` : ""}</p>
          <p className="ops-subtitle">{typeList(selected)}</p>
          {selected.problem_description && <p className="mt-2">{selected.problem_description}</p>}
          <a className="ops-button mt-3" href={`tel:${selected.phone}`}>Call customer</a>
        </section>
        <section><h3>Parts</h3>{selected.repair_parts?.length ? <ul className="divide-y divide-border">{selected.repair_parts.map(p => <li key={p.id} className="py-2"><div className="flex justify-between gap-3"><span>{p.part_name} × {p.quantity}</span><strong className="whitespace-nowrap">{formatPrice(p.quantity * p.sell_price)}</strong></div><p className="ops-count">Cost {formatPrice(p.quantity * p.unit_cost)} · profit {formatPrice(p.quantity * (p.sell_price - p.unit_cost))}{p.suppliers?.name ? ` · from ${p.suppliers.name}` : ""}</p></li>)}</ul> : <p className="ops-count">No parts used.</p>}</section>
        <section>
          <dl className="grid gap-1.5">
            <div className="flex justify-between"><dt>Parts charged</dt><dd>{formatPrice(selectedTotals.partsSale)}</dd></div>
            <div className="flex justify-between"><dt>Repair charge</dt><dd>{formatPrice(selected.service_charge)}</dd></div>
            {selected.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{formatPrice(selected.discount)}</dd></div>}
            <div className="flex justify-between font-bold"><dt>Customer pays</dt><dd>{formatPrice(selectedTotals.total)}</dd></div>
            <div className="flex justify-between"><dt>Paid</dt><dd>{formatPrice(selected.amount_paid)}</dd></div>
            {selectedTotals.balance > 0 && <div className="flex justify-between font-semibold text-red-700"><dt>Balance due</dt><dd>{formatPrice(selectedTotals.balance)}</dd></div>}
            <div className="mt-1 flex justify-between border-t border-border pt-1.5"><dt>Parts cost to you</dt><dd>{formatPrice(selectedTotals.partsCost)}</dd></div>
            <div className={`flex justify-between font-bold ${selectedTotals.profit < 0 ? "text-red-700" : "text-emerald-700"}`}><dt>Profit</dt><dd>{formatPrice(selectedTotals.profit)}</dd></div>
          </dl>
          <Link href={`/admin/repairs/${selected.id}`} className="ops-button ops-primary mt-3 w-full">Edit repair</Link>
        </section>
      </aside>}
      {selectedId && !selected && <aside className="ops-detail"><p role="status">This repair could not be loaded.</p><Link className="ops-button mt-2" href={href(page)}>Close</Link></aside>}
    </div>
  </main>;
}
