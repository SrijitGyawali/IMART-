import { z } from "zod";

export const IPHONE_MODELS = [
  "iPhone 6", "iPhone 6 Plus", "iPhone 6s", "iPhone 6s Plus", "iPhone SE (1st gen)",
  "iPhone 7", "iPhone 7 Plus", "iPhone 8", "iPhone 8 Plus",
  "iPhone X", "iPhone XR", "iPhone XS", "iPhone XS Max",
  "iPhone 11", "iPhone 11 Pro", "iPhone 11 Pro Max", "iPhone SE (2nd gen)",
  "iPhone 12 mini", "iPhone 12", "iPhone 12 Pro", "iPhone 12 Pro Max",
  "iPhone 13 mini", "iPhone 13", "iPhone 13 Pro", "iPhone 13 Pro Max", "iPhone SE (3rd gen)",
  "iPhone 14", "iPhone 14 Plus", "iPhone 14 Pro", "iPhone 14 Pro Max",
  "iPhone 15", "iPhone 15 Plus", "iPhone 15 Pro", "iPhone 15 Pro Max",
  "iPhone 16", "iPhone 16 Plus", "iPhone 16 Pro", "iPhone 16 Pro Max", "iPhone 16e",
  "iPhone 17", "iPhone Air", "iPhone 17 Pro", "iPhone 17 Pro Max", "iPhone 17e",
  "iPhone 18", "iPhone 18 Pro", "iPhone 18 Pro Max",
] as const;

export const ANDROID_BRANDS = [
  "Samsung", "Xiaomi", "Redmi", "Poco", "OnePlus", "Vivo", "Oppo", "Realme",
  "Google Pixel", "Motorola", "Nokia", "Honor", "Huawei", "Infinix", "Tecno", "Nothing",
] as const;

export const REPAIR_TYPES = {
  display: "Display / screen",
  battery: "Battery",
  back_glass: "Back glass",
  rear_camera: "Rear camera",
  front_camera: "Front camera",
  camera_lens: "Camera lens / glass",
  charging_port: "Charging port",
  microphone: "Microphone",
  speaker: "Loudspeaker",
  earpiece: "Earpiece",
  face_id: "Face ID / Touch ID",
  water_damage: "Water damage",
  motherboard: "Motherboard / IC",
  buttons: "Power / volume buttons",
  housing: "Frame / housing",
  network: "Network / signal",
  wifi_bluetooth: "Wi-Fi / Bluetooth",
  software: "Software / iCloud / restore",
  other: "Other",
} as const;
export type RepairType = keyof typeof REPAIR_TYPES;

export const REPAIR_STATUSES = {
  received: "Received",
  diagnosing: "Diagnosing",
  repairing: "In progress",
  waiting_parts: "Waiting for parts",
  ready: "Ready for pickup",
  delivered: "Delivered",
  cancelled: "Cancelled",
} as const;
export type RepairStatus = keyof typeof REPAIR_STATUSES;

export const PAYMENT_STATUSES = { unpaid: "Unpaid", partial: "Partly paid", paid: "Paid" } as const;
export type RepairPaymentStatus = keyof typeof PAYMENT_STATUSES;

export const PAYMENT_METHODS = {
  cash: "Cash", esewa: "eSewa", khalti: "Khalti", fonepay: "Fonepay QR", bank_transfer: "Bank transfer", card: "Card",
} as const;
export type RepairPaymentMethod = keyof typeof PAYMENT_METHODS;

export const DEVICE_CATEGORIES = { iphone: "iPhone", android: "Android", other: "Other device" } as const;
export type DeviceCategory = keyof typeof DEVICE_CATEGORIES;

export interface RepairPartLine { part_name: string; quantity: number; unit_cost: number; sell_price: number }

export interface RepairRecord {
  id: string;
  repair_number: number;
  customer_name: string;
  phone: string;
  device_category: DeviceCategory;
  device_brand: string;
  device_model: string;
  imei: string;
  repair_types: string[];
  problem_description: string;
  status: RepairStatus;
  service_charge: number;
  discount: number;
  amount_paid: number;
  payment_status: RepairPaymentStatus;
  payment_method: RepairPaymentMethod | "";
  date_received: string;
  delivery_date: string | null;
  technician_name: string;
  notes: string;
  created_at: string;
  repair_parts?: (RepairPartLine & { id: string })[];
}

export const formatRepairNumber = (n: number) => `RPR-${n}`;

const money = (value: number) => Math.round(value * 100) / 100;

export function repairTotals(repair: { service_charge: number; discount: number; amount_paid: number }, parts: RepairPartLine[]) {
  const partsCost = money(parts.reduce((sum, p) => sum + p.quantity * p.unit_cost, 0));
  const partsSale = money(parts.reduce((sum, p) => sum + p.quantity * p.sell_price, 0));
  const total = money(Math.max(0, partsSale + repair.service_charge - repair.discount));
  const profit = money(total - partsCost);
  const balance = money(Math.max(0, total - repair.amount_paid));
  return { partsCost, partsSale, partsProfit: money(partsSale - partsCost), total, profit, balance };
}

const amount = z.coerce.number({ error: "Enter an amount." }).min(0, "Amounts can't be negative.").max(10_000_000);

const partSchema = z.object({
  part_name: z.string().trim().min(1, "Name every part.").max(120),
  quantity: z.coerce.number().int().min(1, "Part quantity must be at least 1.").max(100),
  unit_cost: amount,
  sell_price: amount,
});

export const repairSchema = z.object({
  customer_name: z.string().trim().min(2, "Enter the customer's name.").max(100),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone number."),
  device_category: z.enum(["iphone", "android", "other"]),
  device_brand: z.string().trim().max(60).default(""),
  device_model: z.string().trim().min(1, "Choose or type the device model.").max(80),
  imei: z.string().trim().max(40).default(""),
  repair_types: z.array(z.enum(Object.keys(REPAIR_TYPES) as [RepairType, ...RepairType[]]))
    .min(1, "Choose at least one repair type."),
  problem_description: z.string().trim().max(2000).default(""),
  status: z.enum(Object.keys(REPAIR_STATUSES) as [RepairStatus, ...RepairStatus[]]),
  service_charge: amount,
  discount: amount,
  amount_paid: amount,
  payment_status: z.enum(["unpaid", "partial", "paid"]),
  payment_method: z.enum(["", "cash", "esewa", "khalti", "fonepay", "bank_transfer", "card"]),
  date_received: z.iso.date({ error: "Choose the date received." }),
  delivery_date: z.union([z.iso.date(), z.literal("")]).default(""),
  technician_name: z.string().trim().max(80).default(""),
  notes: z.string().trim().max(2000).default(""),
  parts: z.array(partSchema).max(30),
}).refine(r => r.payment_status === "unpaid" || r.payment_method !== "", {
  path: ["payment_method"], message: "Choose how the customer paid.",
});

export type RepairInput = z.input<typeof repairSchema>;
