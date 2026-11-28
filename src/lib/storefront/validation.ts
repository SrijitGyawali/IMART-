import type { ContentKind, StoreContent } from "./types";

export function isSafeStorefrontUrl(value: string, use: "link" | "image" = "link"): boolean {
  if (value.length > 2048 || /[\s\\<>]/u.test(value)) return false;
  const local = value.startsWith("/") && !value.startsWith("//");
  if (!local && !/^https:\/\/[^/]/i.test(value)) return false;

  try {
    const url = new URL(value, "https://imart.example");
    if (url.protocol !== "https:" || url.username || url.password) return false;
    return use === "link" || !/\.svgz?$/i.test(decodeURIComponent(url.pathname));
  } catch {
    return false;
  }
}

const textMetadataKeys: Record<ContentKind, readonly string[]> = {
  banner: ["eyebrow", "placement"],
  article: ["author"],
  location: ["address", "hours", "phone"],
  faq: [],
  page: [],
  review: [],
};

export function parseContentMetadata(kind: ContentKind, input: string): StoreContent["metadata"] {
  if (input.length > 4000) throw new Error("Metadata must be 4,000 characters or fewer.");
  let value: unknown;
  try {
    value = JSON.parse(input.trim() || "{}");
  } catch {
    throw new Error("Enter a valid JSON object for metadata.");
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Enter a JSON object for metadata.");
  }
  for (const [key, item] of Object.entries(value)) {
    if (kind === "review" && key === "rating" && typeof item === "number" &&
        Number.isInteger(item) && item >= 1 && item <= 5) continue;
    if (textMetadataKeys[kind].includes(key) && typeof item === "string" &&
        item.length <= 500 && !item.includes("\u0000")) continue;
    throw new Error("Metadata contains a field or value that this content type does not support.");
  }
  return value as StoreContent["metadata"];
}

export const isMissingStorefrontSchema = (code: string) =>
  ["42P01", "42703", "PGRST204", "PGRST205"].includes(code);

export const isStorefrontId = (value: string) =>
  /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(value);

export const isStorefrontSlug = (value: string) =>
  value.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);

export function readStorefrontText(form: FormData, key: string, label: string, limit: number) {
  const value = form.get(key);
  if (typeof value !== "string" || value.length > limit || value.includes("\u0000")) {
    throw new Error(`${label} must be ${limit.toLocaleString("en")} characters or fewer.`);
  }
  return value.trim();
}

export function readStorefrontUrl(form: FormData, key: string, use: "link" | "image") {
  const label = use === "image" ? "Image URL" : "Link URL";
  const value = readStorefrontText(form, key, label, 2048);
  if (value && !isSafeStorefrontUrl(value, use)) {
    throw new Error(`${label} must be a local path or a valid HTTPS URL${use === "image" ? " for a raster image" : ""}.`);
  }
  return value || null;
}

export function readStorefrontOrder(form: FormData) {
  const value = readStorefrontText(form, "sort_order", "Sort order", 5);
  if (!/^\d{1,5}$/.test(value) || Number(value) > 10000) {
    throw new Error("Sort order must be a whole number from 0 to 10,000.");
  }
  return Number(value);
}
