"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { repairSchema, repairTotals, type RepairInput } from "@/lib/repairs";

const nepalNoon = (date: string) => `${date}T12:00:00+05:45`;

export async function saveRepair(id: string | null, input: RepairInput): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const parsed = repairSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the repair details." };
  const { parts, ...repair } = parsed.data;

  const totals = repairTotals(repair, parts);
  const amountPaid = repair.payment_status === "paid" ? totals.total
    : repair.payment_status === "unpaid" ? 0 : Math.min(repair.amount_paid, totals.total);

  const { data, error } = await supabase.rpc("save_repair", {
    p_id: id,
    p_repair: {
      ...repair,
      device_brand: repair.device_category === "iphone" ? "Apple" : repair.device_brand,
      amount_paid: amountPaid,
      date_received: nepalNoon(repair.date_received),
      delivery_date: repair.delivery_date ? nepalNoon(repair.delivery_date) : "",
    },
    p_parts: parts,
  });
  if (error || typeof data !== "string") {
    console.error("Saving repair failed", { code: error?.code });
    return {
      ok: false,
      error: error?.code === "PGRST202" || error?.code === "42883"
        ? "The repairs database update (migration 10) hasn't been applied yet."
        : "The repair couldn't be saved. Please try again.",
    };
  }
  revalidatePath("/admin/repairs");
  return { ok: true, id: data };
}

export async function deleteRepair(id: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { error } = await supabase.from("repairs").delete().eq("id", id);
  if (error) return { ok: false, error: "The repair couldn't be deleted." };
  revalidatePath("/admin/repairs");
  return { ok: true };
}
