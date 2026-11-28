import { z } from "zod";

const nepaliPhone = z
  .string()
  .regex(/^9[78]\d{8}$/, "Enter a valid Nepali mobile number (97/98 XXXXXXXX)");

export const checkoutSchema = z
  .object({
    customer_name: z.string().min(2, "Name must be at least 2 characters"),
    phone: nepaliPhone,
    address: z.string().optional(),
    delivery_method: z.enum(["delivery", "pickup"]),
    payment_method: z.enum(["cod", "qr"]),
  })
  .superRefine((data, ctx) => {
    if (
      data.delivery_method === "delivery" &&
      (!data.address || data.address.trim().length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Address is required for home delivery",
        path: ["address"],
      });
    }
  });

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const adminLoginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

const compareAtPriceSchema = z
  .string()
  .trim()
  .regex(/^\d{1,8}(?:\.\d{1,2})?$/, "Enter a valid comparison price up to Rs. 99,999,999.99")
  .or(z.literal(""))
  .optional()
  .transform(value => value ? Number(value) : null);

const specificationSchema = z
  .string()
  .max(12000, "Specifications are too long")
  .optional()
  .transform((value, ctx): Record<string, string> => {
    if (!value?.trim()) return {};
    const fail = (message: string) => {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    };
    let json: unknown;
    try {
      json = JSON.parse(value);
    } catch {
      return fail("Specifications must be a valid JSON object");
    }
    if (!json || typeof json !== "object" || Array.isArray(json)) {
      return fail("Specifications must be a JSON object of text pairs");
    }
    const entries = Object.entries(json);
    if (entries.length > 40) return fail("Enter at most 40 specifications");
    const normalized = new Map<string, string>();
    for (const [key, val] of entries) {
      const label = key.trim();
      if (!label || label.length > 80 || label.includes("\0") || ["__proto__", "constructor", "prototype"].includes(label)) {
        return fail("Each specification needs a valid label up to 80 characters");
      }
      if (normalized.has(label)) return fail("Specification labels must be unique");
      if (typeof val !== "string" || !val.trim() || val.length > 300 || val.includes("\0")) {
        return fail("Each specification needs a text value up to 300 characters");
      }
      normalized.set(label, val.trim());
    }
    const specifications = Object.fromEntries(normalized);
    const jsonbSpacing = normalized.size + Math.max(0, normalized.size - 1);
    if (new TextEncoder().encode(JSON.stringify(specifications)).length + jsonbSpacing > 12000) {
      return fail("Specifications are too long");
    }
    return specifications;
  });

export const productSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().min(1, "Slug is required").regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, and hyphens only"),
  price: z.coerce.number().min(0, "Price must be non-negative"),
  compare_at_price: compareAtPriceSchema,
  specifications: specificationSchema,
  stock: z.coerce.number().int().min(0, "Stock must be non-negative"),
  description: z.string().optional().default(""),
  category_id: z.string().uuid().optional().or(z.literal("")),
  featured: z.coerce.boolean().optional().default(false),
  active: z.coerce.boolean().optional().default(true),
  brand_id: z.string().uuid().optional().or(z.literal("")),
  model: z.string().optional().default(""),
  color: z.string().optional().default(""),
  storage: z.string().optional().default(""),
  ram: z.string().optional().default(""),
  sku: z.string().optional().default(""),
  barcode: z.string().optional().default(""),
  purchase_price: z.coerce.number().min(0, "Purchase price must be non-negative").optional().default(0),
  min_stock: z.coerce.number().int().min(0, "Minimum stock must be non-negative").optional().default(2),
  supplier_id: z.string().uuid().optional().or(z.literal("")),
  warranty_months: z.coerce.number().int().min(0).optional().default(0),
  imei_tracked: z.coerce.boolean().optional().default(false),
  variant_of: z.string().uuid().optional().or(z.literal("")),
}).refine(
  product => product.compare_at_price === null || product.compare_at_price > product.price,
  { path: ["compare_at_price"], message: "Comparison price must be higher than the selling price" },
);

export type ProductInput = z.infer<typeof productSchema>;

export const saleItemInputSchema = z.object({
  productId: z.string().uuid(),
  productName: z.string().min(1),
  imei: z.string().optional().default(""),
  quantity: z.coerce.number().int().min(1),
  unitPrice: z.coerce.number().min(0),
});

export const saleInputSchema = z.object({
  customerId: z.string().uuid().nullable(),
  isWalkIn: z.boolean(),
  discountType: z.enum(["percentage", "fixed"]).nullable(),
  discountValue: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
  paymentMethod: z.enum(["cash", "card", "bank_transfer", "esewa", "khalti"]),
  amountPaid: z.coerce.number().min(0),
  notes: z.string().optional().default(""),
  items: z.array(saleItemInputSchema).min(1, "Add at least one item"),
});

export type SaleInput = z.infer<typeof saleInputSchema>;

export const customerQuickSchema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z.string().optional().default(""),
  email: z.string().optional().default(""),
});

export const returnInputSchema = z.object({
  saleItemId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1),
  reason: z.string().optional().default(""),
  refundAmount: z.coerce.number().min(0),
  restock: z.boolean().default(true),
});

export const supplierSchema = z.object({
  name: z.string().min(1, "Name is required"),
  company: z.string().optional().default(""),
  contact_person: z.string().optional().default(""),
  phone: z.string().optional().default(""),
  email: z.string().optional().default(""),
  address: z.string().optional().default(""),
  pan_vat: z.string().optional().default(""),
  bank_details: z.string().optional().default(""),
  notes: z.string().optional().default(""),
});

export type SupplierInput = z.infer<typeof supplierSchema>;

export const brandSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, and hyphens only"),
});

export type BrandInput = z.infer<typeof brandSchema>;
