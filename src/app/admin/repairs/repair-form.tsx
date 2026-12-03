"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/format";
import {
  ANDROID_BRANDS, DEVICE_CATEGORIES, IPHONE_MODELS, PAYMENT_METHODS, PAYMENT_STATUSES, REPAIR_STATUSES, REPAIR_TYPES,
  repairTotals, type DeviceCategory, type RepairInput, type RepairRecord, type RepairType, type SupplierOption,
} from "@/lib/repairs";
import { deleteRepair, saveRepair } from "./actions";

type PartRow = { key: number; part_name: string; quantity: string; unit_cost: string; sell_price: string; supplier_id: string };

const today = () => new Date(Date.now() + 345 * 60_000).toISOString().slice(0, 10);
const dateOnly = (value: string | null | undefined) =>
  value ? new Date(new Date(value).getTime() + 345 * 60_000).toISOString().slice(0, 10) : "";
const num = (value: string) => (Number.isFinite(Number(value)) && value.trim() !== "" ? Number(value) : 0);

const field = "w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm outline-none transition placeholder:text-muted focus:border-accent";
const label = "mb-1 block text-xs font-semibold text-muted";

export function RepairForm({ repair, suppliers }: { repair: RepairRecord | null; suppliers: SupplierOption[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState<DeviceCategory>(repair?.device_category ?? "iphone");
  const [model, setModel] = useState(repair?.device_model ?? "");
  const [types, setTypes] = useState<string[]>(repair?.repair_types ?? []);
  const [serviceCharge, setServiceCharge] = useState(String(repair?.service_charge ?? ""));
  const [discount, setDiscount] = useState(String(repair?.discount ?? "0"));
  const [paymentStatus, setPaymentStatus] = useState<RepairInput["payment_status"]>(repair?.payment_status ?? "unpaid");
  const [amountPaid, setAmountPaid] = useState(String(repair?.amount_paid ?? "0"));
  const [nextKey, setNextKey] = useState(1000);
  const [parts, setParts] = useState<PartRow[]>(
    (repair?.repair_parts ?? []).map((p, i) => ({
      key: i, part_name: p.part_name, quantity: String(p.quantity), unit_cost: String(p.unit_cost), sell_price: String(p.sell_price), supplier_id: p.supplier_id ?? "",
    })),
  );

  const partLines = parts.map(p => ({ part_name: p.part_name, quantity: Math.max(1, Math.trunc(num(p.quantity))), unit_cost: num(p.unit_cost), sell_price: num(p.sell_price), supplier_id: p.supplier_id }));
  const totals = repairTotals({ service_charge: num(serviceCharge), discount: num(discount), amount_paid: 0 }, partLines);
  const paid = paymentStatus === "paid" ? totals.total : paymentStatus === "unpaid" ? 0 : Math.min(num(amountPaid), totals.total);

  const knownIphone = (IPHONE_MODELS as readonly string[]).includes(model);
  const [customIphone, setCustomIphone] = useState(category === "iphone" && model !== "" && !knownIphone);

  function addPart() {
    setParts(rows => [...rows, { key: nextKey, part_name: "", quantity: "1", unit_cost: "", sell_price: "", supplier_id: "" }]);
    setNextKey(k => k + 1);
  }
  const updatePart = (key: number, patch: Partial<PartRow>) => setParts(rows => rows.map(r => (r.key === key ? { ...r, ...patch } : r)));
  const toggleType = (type: string) => setTypes(list => (list.includes(type) ? list.filter(t => t !== type) : [...list, type]));

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    const input: RepairInput = {
      customer_name: text("customer_name"),
      phone: text("phone"),
      device_category: category,
      device_brand: category === "iphone" ? "Apple" : text("device_brand"),
      device_model: model,
      imei: text("imei"),
      repair_types: types as RepairType[],
      problem_description: text("problem_description"),
      status: text("status") as RepairInput["status"],
      service_charge: num(serviceCharge),
      discount: num(discount),
      amount_paid: paid,
      payment_status: paymentStatus,
      payment_method: paymentStatus === "unpaid" ? "" : (text("payment_method") as RepairInput["payment_method"]),
      date_received: text("date_received"),
      delivery_date: text("delivery_date"),
      technician_name: text("technician_name"),
      notes: text("notes"),
      parts: partLines,
    };
    startTransition(async () => {
      const result = await saveRepair(repair?.id ?? null, input);
      if (result.ok) {
        router.push(`/admin/repairs?selected=${result.id}`);
        router.refresh();
      } else setError(result.error);
    });
  }

  function handleDelete() {
    if (!repair || !window.confirm("Delete this repair record and its parts? This can't be undone.")) return;
    startTransition(async () => {
      const result = await deleteRepair(repair.id);
      if (result.ok) { router.push("/admin/repairs"); router.refresh(); } else setError(result.error ?? "Delete failed");
    });
  }

  return <form onSubmit={handleSubmit} className="grid gap-5 pb-16 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
    <div className="grid gap-5">
      <section className="ops-table-wrap grid gap-4 p-5">
        <h2 className="text-base font-bold">Customer</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label htmlFor="customer_name" className={label}>Name</label><input id="customer_name" name="customer_name" required defaultValue={repair?.customer_name} className={field} placeholder="Customer name" /></div>
          <div><label htmlFor="phone" className={label}>Phone number</label><input id="phone" name="phone" type="tel" required defaultValue={repair?.phone} className={field} placeholder="98XXXXXXXX" /></div>
          <div><label htmlFor="date_received" className={label}>Date received</label><input id="date_received" name="date_received" type="date" required defaultValue={dateOnly(repair?.date_received) || today()} className={field} /></div>
        </div>
      </section>

      <section className="ops-table-wrap grid gap-4 p-5">
        <h2 className="text-base font-bold">Device</h2>
        <div role="radiogroup" aria-label="Device category" className="flex flex-wrap gap-2">
          {(Object.keys(DEVICE_CATEGORIES) as DeviceCategory[]).map(value => <button key={value} type="button" role="radio" aria-checked={category === value}
            onClick={() => { setCategory(value); setModel(""); setCustomIphone(false); }}
            className={`ops-button ${category === value ? "ops-primary" : ""}`}>{DEVICE_CATEGORIES[value]}</button>)}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {category === "iphone" ? <div className="sm:col-span-2">
            <label htmlFor="device_model" className={label}>iPhone model</label>
            {customIphone
              ? <input id="device_model" value={model} onChange={e => setModel(e.target.value)} required className={field} placeholder="Type the model" />
              : <select id="device_model" value={knownIphone ? model : ""} required className={field}
                  onChange={e => { if (e.target.value === "__other") { setCustomIphone(true); setModel(""); } else setModel(e.target.value); }}>
                  <option value="" disabled>Choose a model…</option>
                  {[...IPHONE_MODELS].reverse().map(m => <option key={m} value={m}>{m}</option>)}
                  <option value="__other">Other (type it)</option>
                </select>}
          </div> : <>
            <div><label htmlFor="device_brand" className={label}>Brand</label><input id="device_brand" name="device_brand" list="android-brands" defaultValue={repair?.device_brand} className={field} placeholder={category === "android" ? "Samsung, Redmi…" : "Brand"} /></div>
            <datalist id="android-brands">{ANDROID_BRANDS.map(b => <option key={b} value={b} />)}</datalist>
            <div><label htmlFor="device_model" className={label}>Model</label><input id="device_model" value={model} onChange={e => setModel(e.target.value)} required className={field} placeholder={category === "android" ? "Galaxy A55" : "Model"} /></div>
          </>}
          <div><label htmlFor="imei" className={label}>IMEI / serial (optional)</label><input id="imei" name="imei" defaultValue={repair?.imei} className={field} /></div>
        </div>
      </section>

      <section className="ops-table-wrap grid gap-4 p-5">
        <h2 className="text-base font-bold">Repair</h2>
        <fieldset>
          <legend className={label}>Repair type (choose all that apply)</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {(Object.keys(REPAIR_TYPES) as RepairType[]).map(type => <label key={type}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition ${types.includes(type) ? "border-accent bg-accent text-white" : "border-border bg-white hover:border-accent"}`}>
              <input type="checkbox" className="sr-only" checked={types.includes(type)} onChange={() => toggleType(type)} />{REPAIR_TYPES[type]}
            </label>)}
          </div>
        </fieldset>
        <div><label htmlFor="problem_description" className={label}>Problem / notes from customer</label><textarea id="problem_description" name="problem_description" rows={2} defaultValue={repair?.problem_description} className={field} placeholder="Screen cracked after a fall, touch not working" /></div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label htmlFor="status" className={label}>Repair status</label><select id="status" name="status" defaultValue={repair?.status ?? "received"} className={field}>{Object.entries(REPAIR_STATUSES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div><label htmlFor="technician_name" className={label}>Technician (optional)</label><input id="technician_name" name="technician_name" defaultValue={repair?.technician_name} className={field} /></div>
          <div><label htmlFor="delivery_date" className={label}>Delivered on (optional)</label><input id="delivery_date" name="delivery_date" type="date" defaultValue={dateOnly(repair?.delivery_date)} className={field} /></div>
        </div>
      </section>

      <section className="ops-table-wrap grid gap-3 p-5">
        <div className="flex items-center justify-between gap-3"><h2 className="text-base font-bold">Parts used</h2><button type="button" className="ops-button" onClick={addPart}>+ Add part</button></div>
        {parts.length === 0 ? <p className="ops-count">No parts yet. Add the parts you fitted, with what they cost you and what you charged.</p> :
          <div className="overflow-x-auto"><table className="ops-table min-w-[760px]">
            <thead><tr><th>Part</th><th className="w-44">Supplier</th><th className="w-20">Qty</th><th className="w-32">Your cost (each)</th><th className="w-32">Charged (each)</th><th className="w-24 text-right">Profit</th><th className="w-10"><span className="sr-only">Remove</span></th></tr></thead>
            <tbody>{parts.map((p, i) => {
              const line = partLines[i];
              return <tr key={p.key}>
                <td><input aria-label="Part name" value={p.part_name} onChange={e => updatePart(p.key, { part_name: e.target.value })} required className={field} placeholder="OLED display" /></td>
                <td><select aria-label="Supplier" value={p.supplier_id} onChange={e => updatePart(p.key, { supplier_id: e.target.value })} className={field}>
                  <option value="">— None —</option>
                  {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select></td>
                <td><input aria-label="Quantity" type="number" min={1} value={p.quantity} onChange={e => updatePart(p.key, { quantity: e.target.value })} required className={field} /></td>
                <td><input aria-label="Your cost per part" type="number" min={0} step="any" value={p.unit_cost} onChange={e => updatePart(p.key, { unit_cost: e.target.value })} required className={field} placeholder="0" /></td>
                <td><input aria-label="Charged per part" type="number" min={0} step="any" value={p.sell_price} onChange={e => updatePart(p.key, { sell_price: e.target.value })} required className={field} placeholder="0" /></td>
                <td className="text-right font-semibold whitespace-nowrap">{formatPrice(line.quantity * (line.sell_price - line.unit_cost))}</td>
                <td><button type="button" className="ops-icon-button" aria-label="Remove part" onClick={() => setParts(rows => rows.filter(r => r.key !== p.key))}>×</button></td>
              </tr>;
            })}</tbody>
          </table></div>}
      </section>

      <section className="ops-table-wrap grid gap-4 p-5">
        <h2 className="text-base font-bold">Charges & payment</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label htmlFor="service_charge" className={label}>Repair (labour) charge</label><input id="service_charge" type="number" min={0} step="any" required value={serviceCharge} onChange={e => setServiceCharge(e.target.value)} className={field} placeholder="0" /></div>
          <div><label htmlFor="discount" className={label}>Discount</label><input id="discount" type="number" min={0} step="any" value={discount} onChange={e => setDiscount(e.target.value)} className={field} /></div>
          <div><label htmlFor="payment_status" className={label}>Payment status</label><select id="payment_status" value={paymentStatus} onChange={e => setPaymentStatus(e.target.value as RepairInput["payment_status"])} className={field}>{Object.entries(PAYMENT_STATUSES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          {paymentStatus !== "unpaid" && <div><label htmlFor="payment_method" className={label}>Payment method</label><select id="payment_method" name="payment_method" required defaultValue={repair?.payment_method || ""} className={field}><option value="" disabled>Choose…</option>{Object.entries(PAYMENT_METHODS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>}
          {paymentStatus === "partial" && <div><label htmlFor="amount_paid" className={label}>Amount paid so far</label><input id="amount_paid" type="number" min={0} step="any" required value={amountPaid} onChange={e => setAmountPaid(e.target.value)} className={field} /></div>}
        </div>
        <div><label htmlFor="notes" className={label}>Internal notes (optional)</label><textarea id="notes" name="notes" rows={2} defaultValue={repair?.notes} className={field} /></div>
      </section>
    </div>

    <aside className="ops-detail grid gap-3" aria-label="Repair money summary">
      <h2>Summary</h2>
      <dl className="grid gap-2 text-sm">
        <div className="flex justify-between"><dt>Parts charged</dt><dd>{formatPrice(totals.partsSale)}</dd></div>
        <div className="flex justify-between"><dt>Repair charge</dt><dd>{formatPrice(num(serviceCharge))}</dd></div>
        {num(discount) > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{formatPrice(num(discount))}</dd></div>}
        <div className="flex justify-between border-t border-border pt-2 text-base font-bold"><dt>Customer pays</dt><dd>{formatPrice(totals.total)}</dd></div>
        <div className="flex justify-between"><dt>Paid</dt><dd>{formatPrice(paid)}</dd></div>
        <div className="flex justify-between font-semibold"><dt>Balance due</dt><dd>{formatPrice(Math.max(0, totals.total - paid))}</dd></div>
        <div className="mt-2 flex justify-between border-t border-border pt-2"><dt>Parts cost to you</dt><dd>{formatPrice(totals.partsCost)}</dd></div>
        <div className="flex justify-between"><dt>Profit on parts</dt><dd>{formatPrice(totals.partsProfit)}</dd></div>
        <div className={`flex justify-between text-base font-bold ${totals.profit < 0 ? "text-red-700" : "text-emerald-700"}`}><dt>Total profit</dt><dd>{formatPrice(totals.profit)}</dd></div>
      </dl>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={pending} className="ops-button ops-primary w-full">{pending ? "Saving…" : repair ? "Save changes" : "Save repair"}</button>
      {repair && <button type="button" disabled={pending} onClick={handleDelete} className="ops-button w-full text-red-700">Delete repair</button>}
    </aside>
  </form>;
}
