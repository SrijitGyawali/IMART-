"use server";

import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isStorefrontId } from "@/lib/storefront/validation";
import { checkoutSchema } from "@/lib/validation";
import type { CartItem } from "@/lib/types";
import { sendWhatsAppNotification } from "@/lib/whatsapp-notifications";

interface PlaceOrderResult {
  ok: boolean;
  orderId?: string;
  error?: string;
}

export async function getPublishedCartIds(items: string[]): Promise<string[] | null> {
  if (!Array.isArray(items) || items.length > 100) return null;
  const ids = [...new Set(items.filter(item => typeof item === "string" && isStorefrontId(item)))];
  if (!ids.length) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").select("id").in("id", ids).eq("active", true);
  return error ? null : data.map(row => row.id);
}

export async function placeOrder(
  form: unknown,
  items: CartItem[]
): Promise<PlaceOrderResult> {
  const parsed = checkoutSchema.safeParse(form);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid form data",
    };
  }
  if (!items.length) {
    return { ok: false, error: "Your cart is empty" };
  }

  const supabase = await createClient();

  const ids = items.map((i) => i.productId);
  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id, name, price, stock, active")
    .in("id", ids);

  if (productsError || !products) {
    return { ok: false, error: "Could not verify products. Try again." };
  }

  const verifiedItems = [];
  for (const item of items) {
    const product = products.find((p) => p.id === item.productId);
    if (!product || !product.active) {
      return { ok: false, error: `${item.name} is no longer available` };
    }
    if (product.stock < item.quantity) {
      return {
        ok: false,
        error: `${product.name} is unavailable in the requested quantity. Please update your cart.`,
      };
    }
    verifiedItems.push({
      product_id: product.id,
      product_name: product.name,
      quantity: item.quantity,
      price: product.price,
    });
  }

  const { data: orderId, error } = await supabase.rpc("place_order", {
    p_customer_name: parsed.data.customer_name,
    p_phone: parsed.data.phone,
    p_address: parsed.data.address ?? "",
    p_delivery_method: parsed.data.delivery_method,
    p_payment_method: parsed.data.payment_method,
    p_items: verifiedItems,
  });

  if (error || !orderId) {
    return { ok: false, error: "Could not place order. Please try again." };
  }

  after(async () => { await sendWhatsAppNotification({ kind: "order", subjectId: orderId }); });
  return { ok: true, orderId };
}
