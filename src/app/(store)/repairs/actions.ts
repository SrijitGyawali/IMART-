"use server";

import { after } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { notificationReference, parseRepairRequest } from "@/lib/store-notifications";
import { sendWhatsAppNotification } from "@/lib/whatsapp-notifications";

export async function requestRepair(form: FormData): Promise<{ ok: true; reference: string } | { ok: false; error: string }> {
  if (!(form instanceof FormData) || form.get("website")) return { ok: false, error: "Could not submit the repair request." };
  const parsed = parseRepairRequest(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your repair details." };

  const { requestId, name, phone, device, issue, date, window } = parsed.data;
  const { data, error } = await createServiceClient().rpc("book_repair", {
    p_request_token: requestId, p_customer_name: name, p_phone: phone, p_device: device,
    p_issue: issue, p_preferred_date: date, p_preferred_window: window,
  }).single<{ id: string; booking_number: number }>();
  if (error || !data) {
    if (error?.code === "P4290") return { ok: false, error: "Several requests were received for this number. Call the store if you need help now." };
    console.error("Repair booking failed", { code: error?.code });
    return { ok: false, error: "We couldn't save your repair request. Please try again." };
  }

  after(async () => { await sendWhatsAppNotification({ kind: "repair", subjectId: data.id }); });
  return { ok: true, reference: notificationReference("repair", data.booking_number) };
}
