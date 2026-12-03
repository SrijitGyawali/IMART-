import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isStorefrontId } from "@/lib/storefront/validation";
import { formatRepairNumber, type RepairRecord } from "@/lib/repairs";
import { RepairForm } from "../repair-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit repair" };

export default async function EditRepairPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isStorefrontId(id)) notFound();
  const client = await createClient();
  const { data } = await client.from("repairs")
    .select("*, repair_parts(id,part_name,quantity,unit_cost,sell_price,supplier_id)")
    .eq("id", id).maybeSingle();
  if (!data) notFound();
  const { data: suppliers } = await client.from("suppliers").select("id,name").order("name");
  const repair = data as unknown as RepairRecord;
  return <main className="ops-page">
    <header className="ops-page-heading">
      <div><h1>Edit {formatRepairNumber(repair.repair_number)}</h1><p className="ops-subtitle">{repair.customer_name} · {repair.device_model}</p></div>
      <Link className="ops-button" href={`/admin/repairs?selected=${repair.id}`}>Back to repairs</Link>
    </header>
    <RepairForm repair={repair} suppliers={suppliers ?? []} />
  </main>;
}
