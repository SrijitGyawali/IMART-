import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { RepairForm } from "../repair-form";

export const dynamic = "force-dynamic";

export const metadata = { title: "New repair" };

export default async function NewRepairPage() {
  const client = await createClient();
  const { data: suppliers } = await client.from("suppliers").select("id,name").order("name");
  return <main className="ops-page">
    <header className="ops-page-heading">
      <div><h1>New repair</h1><p className="ops-subtitle">Record the customer, device, parts and charges. Profit updates as you type.</p></div>
      <Link className="ops-button" href="/admin/repairs">Back to repairs</Link>
    </header>
    <RepairForm repair={null} suppliers={suppliers ?? []} />
  </main>;
}
