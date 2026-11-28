import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { draftPlan, parseCatalogue, source } from "./import-oliz-drafts.mjs";

const initialStock = 2;
const amount = String.raw`(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d{1,2})?`;
const pricePattern = new RegExp(String.raw`^Rs (${amount})(?: \(was Rs ${amount}\))? \(NPR\)$`);
const referenceFile = new URL("../catalogue-reference/oliz-product-reference.csv", import.meta.url);
const columns = "name,brand,category,referencePrice,referenceAvailability,url,disposition,slug";
const referenceRow = /^(?:"(?:[^"]|"")*",){5}"(https:\/\/olizstore\.com\/product\/[^"\s]+)","(draft|existing)","(draft-[a-z0-9-]*-[0-9a-f]{12})"$/;

export function parseStockFeed(feed) {
  const products = parseCatalogue(feed);
  const productStart = feed.search(/^## Products[ \t]*\r?$/m);
  const sections = feed.slice(productStart).split(/^###\s+/m).slice(1);
  if (sections.length !== products.length) throw new Error("The feed has duplicate product sections.");
  return products.map((product, index) => ({
    ...product,
    referencePrice: (sections[index].match(/^- Price:/gm)?.length ?? 0) === 1 ? product.referencePrice : "",
    referenceAvailability: (sections[index].match(/^- Availability:/gm)?.length ?? 0) === 1 ? product.referenceAvailability : "",
  }));
}

export function currentNprPrice(value) {
  const current = pricePattern.exec(value)?.[1];
  if (!current) return null;
  const price = Number(current.replaceAll(",", ""));
  return price > 0 && price < 100_000_000 ? price : null;
}

export function originalDrafts(csv) {
  const [header, ...rows] = csv.replace(/^\ufeff/, "").trimEnd().split(/\r?\n/);
  if (header !== columns) throw new Error("The original import manifest header is invalid.");
  const drafts = new Map();
  const seen = new Set();
  for (const row of rows) {
    const fields = referenceRow.exec(row);
    if (!fields) throw new Error("An original import manifest row is malformed.");
    const [, url, disposition, slug] = fields;
    if (seen.has(url)) throw new Error("The original import manifest has a duplicate product URL.");
    seen.add(url);
    if (disposition === "draft") drafts.set(url, slug);
  }
  if (!drafts.size) throw new Error("The original import manifest has no imported drafts.");
  return drafts;
}

export function initialStockPlan(products, original, existing) {
  const counts = {
    outsideImport: 0, missing: 0, changed: 0, notInStock: 0, ambiguousPrice: 0,
    eligible: 0, missingBrand: 0, missingCategory: 0, missingImages: 0,
  };
  const rows = new Map(existing.map(row => [row.slug, row]));
  const updates = [];
  for (const product of draftPlan(products, [], [], [])) {
    const slug = original.get(product.url);
    if (!slug) {
      counts.outsideImport++;
      continue;
    }
    const row = rows.get(slug);
    if (!row || slug !== product.slug) {
      counts.missing++;
      continue;
    }
    if (row.active !== false || row.price !== 0 || row.stock !== 0) {
      counts.changed++;
      continue;
    }
    if (product.referenceAvailability !== "In stock") {
      counts.notInStock++;
      continue;
    }
    const price = currentNprPrice(product.referencePrice);
    if (price === null) {
      counts.ambiguousPrice++;
      continue;
    }
    counts.eligible++;
    if (!row.brand_id) counts.missingBrand++;
    if (!row.category_id) counts.missingCategory++;
    if (!row.images?.length) counts.missingImages++;
    updates.push({ id: row.id, slug, name: row.name, price });
  }
  return { counts, updates };
}

async function readProducts(client) {
  const rows = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await client.from("products")
      .select("id,slug,name,active,price,stock,brand_id,category_id,images")
      .like("slug", "draft-%").order("id").range(offset, offset + 499);
    if (error) throw new Error(`Draft read failed (${error.code}).`);
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

export async function applyStock(client, updates) {
  let updated = 0;
  for (let offset = 0; offset < updates.length; offset += 100) {
    const rows = updates.slice(offset, offset + 100).map(({ id, slug, price }) => ({ id, slug, price }));
    const { data, error } = await client.rpc("initialize_reseller_inventory", { p_rows: rows });
    if (error || !Number.isInteger(data) || data < 0 || data > rows.length) {
      const reason = error?.code ?? "invalid RPC count";
      throw new Error(`Product initialization failed (${reason}). Confirmed ${updated} updates. A new preview will reveal the remaining drafts.`);
    }
    updated += data;
  }
  return { updated, skippedAfterPreview: updates.length - updated };
}

async function main() {
  const args = process.argv.slice(2);
  const [projectArg] = args.filter(arg => /^--project=[a-z0-9]+$/.test(arg));
  const apply = args.includes("--apply");
  if (!projectArg || args.length !== (apply ? 2 : 1)) {
    throw new Error("Use --project=<project-ref> for a preview and add --apply to publish.");
  }
  const project = projectArg.slice("--project=".length);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Load the project URL and service-role key from the environment.");
  if (new URL(url).origin !== `https://${project}.supabase.co`) {
    throw new Error("The environment URL does not match the expected Supabase project.");
  }
  const client = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const response = await fetch(source, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Public feed returned HTTP ${response.status}.`);
  const products = parseStockFeed(await response.text());
  const original = originalDrafts(await readFile(referenceFile, "utf8"));
  const existing = await readProducts(client);
  const { counts, updates } = initialStockPlan(products, original, existing);
  console.log(JSON.stringify({
    mode: apply ? "apply" : "preview", project, feedProducts: products.length, originalDrafts: original.size,
    ...counts, proposedUnits: updates.length * initialStock,
    examples: updates.slice(0, 5).map(({ slug, name, price }) => ({ slug, name, price })),
  }, null, 2));
  if (apply) console.log(JSON.stringify(await applyStock(client, updates)));
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
