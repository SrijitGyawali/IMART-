import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

export const source = "https://olizstore.com/llms-full.txt";
const clean = value => value?.trim().replace(/\s+/g, " ") ?? "";
const normalize = value => clean(value).normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "");
const snake = value => clean(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function parseCatalogue(feed) {
  const marker = feed.match(/^## Products[ \t]*\r?$/m);
  const expected = Number(feed.match(/^- Products listed:\s*(\d+)/m)?.[1]);
  if (!marker || !Number.isSafeInteger(expected) || expected < 1) throw new Error("The feed has no product index.");
  const sections = feed.slice(marker.index).split(/^###\s+/m).slice(1);
  const found = new Map();
  for (const section of sections) {
    const [heading, ...lines] = section.split(/\r?\n/);
    const fields = new Map();
    for (const line of lines) {
      const match = line.match(/^- (URL|Price|Availability|Category|Brand):[ \t]*(.*)$/);
      if (match) fields.set(match[1], clean(match[2]));
    }
    const url = new URL(fields.get("URL") ?? "https://olizstore.com");
    if (url.origin !== "https://olizstore.com" || url.username || url.password || !/^\/product\/[^/]+\/?$/.test(url.pathname)) {
      throw new Error("A feed entry lacks a valid Oliz product URL.");
    }
    const canonical = url.origin + url.pathname.replace(/\/$/, "");
    const name = clean(heading);
    if (!name) throw new Error("A feed entry is missing its product name.");
    found.set(canonical, {
      name, url: canonical, category: fields.get("Category") ?? "", brand: fields.get("Brand") ?? "",
      referencePrice: fields.get("Price") ?? "", referenceAvailability: fields.get("Availability") ?? "",
    });
  }
  if (found.size !== expected) throw new Error(`The feed announced ${expected} products but ${found.size} unique product URLs were found.`);
  return [...found.values()];
}

function nameKey(name, brand) {
  const title = normalize(name);
  const maker = normalize(brand);
  return maker && title.startsWith(maker) ? title.slice(maker.length) : title;
}

export function draftPlan(products, existing, brands, categories) {
  const brandLookup = new Map(brands.map(brand => [normalize(brand.name), brand]));
  const brandIds = new Map(brands.map(brand => [brand.id, brand.name]));
  const categoryLookup = new Map(categories.map(category => [normalize(category.name), category.id]));
  const slugs = new Set(existing.map(product => product.slug));
  const names = new Set(existing.flatMap(product => [normalize(product.name), nameKey(product.name, brandIds.get(product.brand_id))]));
  return products.map(product => {
    const digest = createHash("sha256").update(product.url).digest("hex").slice(0, 12);
    const slug = `draft-${snake(product.name).slice(0, 76).replace(/-$/, "")}-${digest}`;
    const stem = product.url.split("/").at(-1).replace(/-price-in-nepal$/, "");
    const match = slugs.has(slug) || slugs.has(stem) || names.has(normalize(product.name)) || names.has(nameKey(product.name, product.brand));
    const brand = brandLookup.get(normalize(product.brand));
    const categoryId = categoryLookup.get(normalize(product.category));
    const specifications = {};
    if (product.brand) specifications.Brand = product.brand.slice(0, 300);
    if (product.category) specifications["Product type"] = product.category.slice(0, 300);
    return {
      ...product,
      slug,
      disposition: match ? "existing" : "draft",
      row: match ? null : {
        name: product.name,
        slug,
        description: [product.name, product.brand && `Brand: ${product.brand}.`, product.category && `Product type: ${product.category}.`].filter(Boolean).join("\n\n"),
        price: 0, stock: 0, active: false, featured: false, images: [], min_stock: 0,
        brand_id: brand?.id ?? null, category_id: categoryId ?? null, specifications,
      },
    };
  });
}

async function readProducts(client) {
  const rows = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await client.from("products").select("slug,name,brand_id").order("id").range(offset, offset + 499);
    if (error) throw new Error(`Catalogue read failed (${error.code}).`);
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

function csvCell(value) {
  const text = String(value ?? "");
  // Spreadsheet applications treat leading formula characters as executable.
  const safe = /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
  return '"' + safe.replace(/"/g, '""') + '"';
}

async function main() {
  const apply = process.argv.includes("--apply");
  const expectedProject = process.argv.find(arg => arg.startsWith("--project="))?.slice(10);
  const feedFile = process.argv.find(arg => arg.startsWith("--feed="))?.slice(7);
  const output = process.argv.find(arg => arg.startsWith("--out="))?.slice(6) ?? join(tmpdir(), "imart-catalogue-import");
  const feed = feedFile ? await readFile(feedFile, "utf8") : await fetch(source).then(response => {
    if (!response.ok) throw new Error(`Public feed returned HTTP ${response.status}.`);
    return response.text();
  });
  const products = parseCatalogue(feed);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = apply ? process.env.SUPABASE_SERVICE_ROLE_KEY : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Load the existing project environment before running the import.");
  const project = new URL(url).hostname.split(".")[0];
  if (apply && project !== expectedProject) throw new Error("Supply the matching --project when applying.");
  const client = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const [existing, brands, categories] = await Promise.all([
    readProducts(client),
    client.from("brands").select("id,name"),
    client.from("categories").select("id,name"),
  ]);
  if (brands.error || categories.error) throw new Error("Brand or category lookup failed.");
  const plan = draftPlan(products, existing, brands.data, categories.data);
  const drafts = plan.flatMap(item => item.row ? [item.row] : []);
  const fields = ["name", "brand", "category", "referencePrice", "referenceAvailability", "url", "disposition", "slug"];
  await mkdir(output, { recursive: true });
  const csv = [fields.join(","), ...plan.map(item => fields.map(field => csvCell(item[field])).join(","))].join("\r\n");
  await writeFile(join(output, "oliz-product-reference.csv"), "\ufeff" + csv + "\r\n", "utf8");
  console.log(JSON.stringify({ mode: apply ? "apply" : "preview", products: plan.length, drafts: drafts.length, matched: plan.length - drafts.length, output }));
  if (!apply) return;
  let inserted = 0;
  for (let offset = 0; offset < drafts.length; offset += 100) {
    const { data, error } = await client.from("products")
      .upsert(drafts.slice(offset, offset + 100), { ignoreDuplicates: true, onConflict: "slug" })
      .select("slug,active,stock");
    if (error) throw new Error(`Batch failed after ${inserted} inserts (${error.code}). A rerun skips committed drafts.`);
    if (data.some(row => row.active || row.stock !== 0)) throw new Error("Unexpected active or stocked imported row.");
    inserted += data.length;
  }
  console.log(JSON.stringify({ inserted, active: 0, stock: 0 }));
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
