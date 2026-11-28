import { z } from "zod";

export const chatHistoryLimit = 12;
export const chatMessageLimit = 4000;

const chatMessage = z.strictObject({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(chatMessageLimit),
});
export type ChatMessage = z.infer<typeof chatMessage>;
export const chatInputSchema = z.strictObject({
  messages: z.array(chatMessage).min(1).max(chatHistoryLimit),
}).refine(({ messages }) => messages.at(-1)?.role === "user");

const period = z.enum(["today", "last_7_days", "this_month"]);
export const productArguments = z.strictObject({
  query: z.string().trim().min(1).max(80).optional(),
  stock: z.enum(["in_stock", "out_of_stock"]).optional(),
  listing: z.enum(["published", "hidden"]).optional(),
});
export const orderArguments = z.strictObject({
  orderNumber: z.number().int().positive().max(Number.MAX_SAFE_INTEGER).optional(),
  status: z.enum(["new", "confirmed", "delivered", "cancelled"]).optional(),
  period: period.optional(),
});
export const salesArguments = z.strictObject({ period });

const shortText = z.string().trim().min(1).max(100);
export const productDraftSchema = z.strictObject({
  name: z.string().trim().min(1).max(160),
  price: z.number().min(0.01).max(99999999.99).optional(),
  stock: z.number().int().min(0).max(2147483647).optional(),
  brand: shortText.optional(),
  category: shortText.optional(),
  model: shortText.optional(),
  color: shortText.optional(),
  storage: shortText.optional(),
  sku: shortText.optional(),
  description: z.string().trim().min(1).max(1500).optional(),
  specifications: z.array(z.strictObject({
    label: z.string().trim().min(1).max(80),
    value: z.string().trim().min(1).max(300),
  })).max(12).optional(),
});
export type ProductDraft = z.infer<typeof productDraftSchema>;

export function reportingRange(selected: z.infer<typeof period>, now = new Date()) {
  const nepalOffset = (5 * 60 + 45) * 60 * 1000;
  const local = new Date(now.getTime() + nepalOffset);
  const today = local.getUTCDate();
  const day = selected === "this_month" ? 1 : selected === "last_7_days" ? today - 6 : today;
  const start = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), day) - nepalOffset;
  return { from: new Date(start).toISOString(), through: now.toISOString(), timeZone: "Asia/Kathmandu" };
}

export function redactContact(text: string) {
  return text
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[email removed]")
    .replace(/(?:\+977[\s-]*)?\b9[678]\d[\s-]*\d{3}[\s-]*\d{4}\b/g, "[phone removed]");
}
