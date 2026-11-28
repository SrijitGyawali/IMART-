"use server";

import { revalidatePath } from "next/cache";
import { isStorefrontId } from "@/lib/storefront/validation";
import { sendWhatsAppNotification } from "@/lib/whatsapp-notifications";
import { getStorefrontStaff, storefrontAccessMessage } from "../content/staff";

export async function markNotificationRead(id: string) {
  const { supabase, access } = await getStorefrontStaff();
  if (access !== "allowed") return { error: storefrontAccessMessage(access) };
  if (!isStorefrontId(id)) return { error: "Invalid notification." };
  const { error } = await supabase.from("store_notifications").update({ read_at: new Date().toISOString() })
    .eq("id", id).is("read_at", null);
  if (error) return { error: "Could not mark this notification as read." };
  revalidatePath("/admin", "layout");
  return {};
}

export async function updateRepairBooking(id: string, status: "confirmed" | "closed") {
  const { supabase, access } = await getStorefrontStaff();
  if (access !== "allowed") return { error: storefrontAccessMessage(access) };
  if (!isStorefrontId(id) || !["confirmed", "closed"].includes(status)) return { error: "Invalid repair request." };
  const { error } = await supabase.from("repair_bookings").update({ status }).eq("id", id)
    .in("status", status === "confirmed" ? ["new"] : ["new", "confirmed"]);
  if (error) return { error: "Could not update the repair request." };
  revalidatePath("/admin/notifications");
  return {};
}

export async function retryWhatsAppAlert(id: string) {
  const { access } = await getStorefrontStaff();
  if (access !== "allowed") return { error: storefrontAccessMessage(access) };
  if (!isStorefrontId(id)) return { error: "Invalid notification." };
  const result = await sendWhatsAppNotification({ id }, true);
  revalidatePath("/admin/notifications");
  if (result === "accepted") return {};
  if (result === "disabled") return { error: "WhatsApp alerts are not configured." };
  if (result === "failed") return { error: "WhatsApp rejected the alert. Check the sender and template configuration." };
  if (result === "uncertain") return { error: "WhatsApp delivery could not be confirmed. Check your inbox before trying again." };
  return { error: "This alert is already being processed or is no longer eligible to send." };
}
