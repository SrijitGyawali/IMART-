import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { orderArguments, productArguments, productDraftSchema, redactContact, reportingRange, salesArguments } from "@/lib/admin-chat";

const definitions = [
  ["search_products", "Read iMart products by name, model, SKU or barcode. For a stock or listing count, use filters without a query.", productArguments],
  ["list_orders", "Read online orders by status and period, or one exact order number. Customer contact information is excluded.", orderArguments],
  ["sales_summary", "Read completed POS sales and online order totals separately for a Nepal-time reporting period.", salesArguments],
  ["prepare_product_draft", "Prepare an editable product draft from the staff member's supplied details. Leave missing fields out. This does not create or publish anything.", productDraftSchema],
] as const;

export const chatTools = definitions.map(([name, description, schema]) => {
  const parameters = z.toJSONSchema(schema, { target: "draft-7" });
  delete parameters.$schema;
  return { type: "function", function: { name, description, parameters } };
});

async function searchProducts(db: SupabaseClient, args: z.infer<typeof productArguments>) {
  let query = db.from("products").select("name,sku,model,price,stock,active,brands(name)", { count: "exact" })
    .order("name").order("id").limit(10);
  if (args.query) {
    const pattern = JSON.stringify(`%${args.query.replace(/[%_\\]/g, "\\$&")}%`);
    query = query.or(`name.ilike.${pattern},model.ilike.${pattern},sku.ilike.${pattern},barcode.ilike.${pattern}`);
  }
  if (args.stock) query = args.stock === "in_stock" ? query.gt("stock", 0) : query.lte("stock", 0);
  if (args.listing) query = query.eq("active", args.listing === "published");
  const { data, error, count } = await query;
  if (error) throw Error("Products could not be loaded.");
  return { currency: "NPR", matches: count, products: data };
}

async function listOrders(db: SupabaseClient, args: z.infer<typeof orderArguments>) {
  const range = args.orderNumber ? null : reportingRange(args.period ?? "last_7_days");
  const fields = "order_number, status, total, created_at, delivery_method, payment_method";
  let query = db.from("orders")
    .select(args.orderNumber ? `${fields},order_items(product_name,quantity,price)` : fields, { count: "exact" })
    .order("created_at", { ascending: false }).order("id").limit(10);
  if (args.orderNumber) query = query.eq("order_number", args.orderNumber);
  if (args.status) query = query.eq("status", args.status);
  if (range) query = query.gte("created_at", range.from).lte("created_at", range.through);
  const { data, error, count } = await query;
  if (error) throw Error("Orders could not be loaded.");
  return { currency: "NPR", range, matches: count, orders: data };
}

async function salesSummary(db: SupabaseClient, args: z.infer<typeof salesArguments>) {
  const range = reportingRange(args.period);
  const pageSize = 500;
  async function totals(table: "sales" | "orders") {
    const buckets = { completed: { count: 0, cents: 0 }, delivered: { count: 0, cents: 0 }, open: { count: 0, cents: 0 } };
    for (let offset = 0; offset < 5000; offset += pageSize) {
      let query = db.from(table).select("status,total")
        .gte("created_at", range.from).lte("created_at", range.through).order("id").range(offset, offset + pageSize - 1);
      query = table === "sales" ? query.eq("status", "completed") : query.in("status", ["new", "confirmed", "delivered"]);
      const { data, error } = await query;
      if (error) throw Error("Sales could not be loaded.");
      for (const row of data) {
        const key = table === "sales" ? "completed" : row.status === "delivered" ? "delivered" : "open";
        buckets[key].count++;
        buckets[key].cents += Math.round(Number(row.total) * 100);
      }
      if (data.length < pageSize) return buckets;
    }
    throw Error("That period has too many records. Try a shorter period.");
  }
  const [sales, orders] = await Promise.all([totals("sales"), totals("orders")]);
  const format = ({ count, cents }: { count: number; cents: number }) => ({ count, total: cents / 100 });
  return {
    currency: "NPR",
    range,
    completed_pos_sales: format(sales.completed),
    delivered_online_orders: format(orders.delivered),
    open_online_orders: format(orders.open),
  };
}

export async function runChatTool(db: SupabaseClient, name: string, args: unknown) {
  switch (name) {
    case "search_products":
      return { result: await searchProducts(db, productArguments.parse(args)) };
    case "list_orders":
      return { result: await listOrders(db, orderArguments.parse(args)) };
    case "sales_summary":
      return { result: await salesSummary(db, salesArguments.parse(args)) };
    case "prepare_product_draft": {
      const draft = productDraftSchema.parse(args);
      return { draft, result: { draft_prepared: true, saved: false } };
    }
    default:
      return { result: { error: "This tool is unavailable." } };
  }
}

export function formatToolResult(result: unknown) {
  return JSON.stringify(result, (_key, value: unknown) => typeof value === "string" ? redactContact(value) : value);
}
