import { z } from "zod";

export const repairWindows = { morning: "Morning", afternoon: "Afternoon", flexible: "Any time" } as const;
export type RepairWindow = keyof typeof repairWindows;
export type NotificationKind = "order" | "repair";
export type WhatsAppState = "queued" | "sending" | "accepted" | "failed" | "uncertain";

export function nepalDate(now = new Date()) {
  return new Date(now.getTime() + (5 * 60 + 45) * 60_000).toISOString().slice(0, 10);
}

const phone = z.string().trim().min(1).max(30)
  .transform(value => {
    const compact = value.replace(/[\s()-]/g, "");
    if (/^9[678]\d{8}$/.test(compact)) return `+977${compact}`;
    if (/^9779[678]\d{8}$/.test(compact)) return `+${compact}`;
    return compact;
  })
  .refine(value => /^\+[1-9]\d{7,14}$/.test(value), "Enter a valid phone number, including the country code for international numbers.");

const repairRequest = z.object({
  requestId: z.uuid(),
  name: z.string().trim().min(2, "Enter your name.").max(100),
  phone,
  device: z.string().trim().min(2, "Enter the device model.").max(100),
  issue: z.string().trim().min(5, "Describe the issue in at least five characters.").max(800),
  date: z.iso.date({ error: "Choose a valid preferred date." }),
  window: z.enum(["morning", "afternoon", "flexible"], { error: "Choose a preferred time." }),
});

export function parseRepairRequest(input: unknown, now = new Date()) {
  return repairRequest.refine(data => data.date >= nepalDate(now), {
    path: ["date"], message: "Choose today or a future date.",
  }).safeParse(input);
}

export function notificationReference(kind: NotificationKind, reference: string | number) {
  return `${kind === "order" ? "IM" : "R"}-${reference}`;
}

export function whatsappPayload(
  settings: { recipient: string; template: string; language: string },
  event: { kind: NotificationKind; reference: string | number },
) {
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: settings.recipient,
    type: "template",
    template: {
      name: settings.template,
      language: { code: settings.language },
      components: [{
        type: "body",
        parameters: [
          { type: "text", text: event.kind === "order" ? "online order" : "repair request" },
          { type: "text", text: notificationReference(event.kind, event.reference) },
        ],
      }],
    },
  };
}
