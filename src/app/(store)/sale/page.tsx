import { redirect } from "next/navigation";

export const metadata = { title: "Sale" };

export default function SalePage() {
  redirect("/products?sale=1");
}
