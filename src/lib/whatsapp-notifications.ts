import { createServiceClient } from "@/lib/supabase/server";
import { notificationReference, whatsappPayload, type NotificationKind, type WhatsAppState } from "@/lib/store-notifications";

function whatsappConfig() {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const recipient = process.env.WHATSAPP_ALERT_TO?.trim().replace(/^\+/, "");
  const template = process.env.WHATSAPP_ALERT_TEMPLATE?.trim();
  const language = process.env.WHATSAPP_ALERT_LANGUAGE?.trim() || "en_US";
  const version = process.env.WHATSAPP_GRAPH_VERSION?.trim() || "v23.0";
  if (!token || !phoneNumberId || !/^\d+$/.test(phoneNumberId) || !recipient || !/^[1-9]\d{7,14}$/.test(recipient)
      || !template || !/^[a-z0-9_]+$/.test(template) || !/^v\d+\.\d+$/.test(version)) return null;
  return { token, phoneNumberId, recipient, template, language, version };
}

function callMeBotConfig() {
  const phone = process.env.CALLMEBOT_PHONE?.trim().replace(/^\+/, "");
  const apiKey = process.env.CALLMEBOT_API_KEY?.trim();
  if (!phone || !/^[1-9]\d{7,14}$/.test(phone) || !apiKey) return null;
  return { phone, apiKey };
}

function alertText(event: { kind: NotificationKind; reference: number }) {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  const what = event.kind === "order" ? "New online order" : "New repair booking";
  return `iMart: ${what} ${notificationReference(event.kind, event.reference)}.` +
    (site ? ` ${site}/admin/notifications` : " Open Admin > Notifications for details.");
}

async function deliver(event: { kind: NotificationKind; reference: number }): Promise<{ state: WhatsAppState; messageId: string | null }> {
  const callMeBot = callMeBotConfig();
  if (callMeBot) {
    const url = `https://api.callmebot.com/whatsapp.php?phone=${callMeBot.phone}` +
      `&text=${encodeURIComponent(alertText(event))}&apikey=${encodeURIComponent(callMeBot.apiKey)}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    const body = await response.text();
    if (response.ok && !/error|invalid|not activated/i.test(body)) return { state: "accepted", messageId: null };
    return { state: "failed", messageId: null };
  }
  const settings = whatsappConfig();
  if (!settings) return { state: "failed", messageId: null };
  const response = await fetch(`https://graph.facebook.com/${settings.version}/${settings.phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${settings.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(whatsappPayload(settings, event)),
    signal: AbortSignal.timeout(8000),
  });
  if (response.ok) {
    const result = await response.json();
    if (typeof result.messages?.[0]?.id === "string") return { state: "accepted", messageId: result.messages[0].id };
    return { state: "uncertain", messageId: null };
  }
  return { state: response.status < 500 ? "failed" : "uncertain", messageId: null };
}

export function whatsappAlertsConfigured() {
  return Boolean(callMeBotConfig() || whatsappConfig());
}

export async function sendWhatsAppNotification(
  event: { kind: NotificationKind; subjectId: string } | { id: string },
  retry = false,
): Promise<WhatsAppState | "disabled" | "skipped"> {
  if (!whatsappAlertsConfigured()) return "disabled";
  try {
    const db = createServiceClient();
    let claim = db.from("store_notifications")
      .update({ whatsapp_state: "sending", whatsapp_attempted_at: new Date().toISOString() })
      .in("whatsapp_state", retry ? ["queued", "failed"] : ["queued"]);
    claim = "id" in event ? claim.eq("id", event.id) : claim.eq("kind", event.kind).eq("subject_id", event.subjectId);
    const { data, error } = await claim.select("id,kind,reference").maybeSingle<{
      id: string; kind: NotificationKind; reference: number;
    }>();
    if (error) {
      console.error("Could not claim WhatsApp notification", { code: error.code });
      return "skipped";
    }
    if (!data) return "skipped";

    let state: WhatsAppState = "uncertain";
    let messageId: string | null = null;
    try {
      ({ state, messageId } = await deliver(data));
    } catch {
      state = "uncertain";
    }
    const saved = await db.from("store_notifications")
      .update({ whatsapp_state: state, whatsapp_message_id: messageId })
      .eq("id", data.id).eq("whatsapp_state", "sending");
    if (saved.error) {
      console.error("Could not record WhatsApp notification result", { code: saved.error.code });
      return "uncertain";
    }
    return state;
  } catch {
    console.error("Could not process WhatsApp notification");
    return "skipped";
  }
}
