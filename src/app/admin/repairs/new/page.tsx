import Link from "next/link";
import { RepairForm } from "../repair-form";

export const metadata = { title: "New repair" };

export default function NewRepairPage() {
  return <main className="ops-page">
    <header className="ops-page-heading">
      <div><h1>New repair</h1><p className="ops-subtitle">Record the customer, device, parts and charges. Profit updates as you type.</p></div>
      <Link className="ops-button" href="/admin/repairs">Back to repairs</Link>
    </header>
    <RepairForm repair={null} />
  </main>;
}
