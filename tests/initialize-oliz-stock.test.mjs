import assert from "node:assert/strict";
import test from "node:test";
import { draftPlan } from "../scripts/import-oliz-drafts.mjs";
import { applyStock, currentNprPrice, initialStockPlan, originalDrafts, parseStockFeed } from "../scripts/initialize-oliz-stock.mjs";

const products = Array.from({ length: 7 }, (_, index) => ({
  name: `Example ${index}`,
  url: `https://olizstore.com/product/example-${index}`,
  referencePrice: "Rs 1,04,000 (was Rs 1,07,000) (NPR)",
  referenceAvailability: "In stock",
}));
const drafts = draftPlan(products, [], [], []);

test("reads a single current positive NPR price without applying any discount", () => {
  assert.equal(currentNprPrice("Rs 1,04,000 (was Rs 1,07,000) (NPR)"), 104000);
  assert.equal(currentNprPrice("Rs 104,000.50 (NPR)"), 104000.5);
  assert.equal(currentNprPrice("Rs 4.01 (NPR)"), 4.01);
  for (const price of [
    "Rs 54,000 – Rs 57,000 (NPR)", "Rs 54,000 (was Rs 57,000 – Rs 60,000) (NPR)",
    "Rs 0 (NPR)", "Rs 100 (USD)", "Rs 10,00 (NPR)", "Rs -50 (NPR)", "Rs 1.555 (NPR)",
    "Rs 100,000,000 (NPR)", "Rs 10 (NPR) per month", "",
  ]) assert.equal(currentNprPrice(price), null, price);
});

test("discards repeated price or availability declarations instead of trusting the last one", () => {
  const feed = `- Products listed: 2\n## Products\n### Example 0\n- URL: ${products[0].url}\n- Price: Rs 5 (NPR)\n- Price: Rs 10 (NPR)\n- Availability: In stock\n### Example 1\n- URL: ${products[1].url}\n- Price: Rs 10 (NPR)\n- Availability: Out of stock\n- Availability: In stock`;
  const [duplicatePrice, duplicateStock] = parseStockFeed(feed);
  assert.equal(duplicatePrice.referencePrice, "");
  assert.equal(duplicatePrice.referenceAvailability, "In stock");
  assert.equal(duplicateStock.referencePrice, "Rs 10 (NPR)");
  assert.equal(duplicateStock.referenceAvailability, "");
  assert.throws(() => parseStockFeed(`${feed}\n### Copy\n- URL: ${products[0].url}`), /duplicate/i);
});

test("uses the original import manifest while preserving matched and manually stocked rows", () => {
  const original = new Map(drafts.slice(0, 6).map(draft => [draft.url, draft.slug]));
  const rows = drafts.map((draft, index) => ({ id: String(index), ...draft.row }));
  rows[1].price = 1299;
  rows[2].stock = 1;
  rows[3].active = true;
  const snapshot = products.map(product => ({ ...product }));
  snapshot[4].referenceAvailability = "Out of stock";
  snapshot[5].referencePrice = "Rs 1,000 – Rs 3,000 (NPR)";
  const result = initialStockPlan(snapshot, original, rows);
  assert.deepEqual(result.updates, [{ id: "0", slug: rows[0].slug, name: rows[0].name, price: 104000 }]);
  assert.deepEqual(result.counts, {
    outsideImport: 1, missing: 0, changed: 3, notInStock: 1, ambiguousPrice: 1,
    eligible: 1, missingBrand: 1, missingCategory: 1, missingImages: 1,
  });
});

test("rejects a changed title whose deterministic slug cannot identify the original row", () => {
  const original = new Map([[drafts[0].url, drafts[0].slug]]);
  const result = initialStockPlan([{ ...products[0], name: "Different title" }], original, []);
  assert.equal(result.counts.missing, 1);
});

test("reads the original draft manifest without allowing existing products or duplicate URLs", () => {
  const header = "name,brand,category,referencePrice,referenceAvailability,url,disposition,slug\r\n";
  const row = draft => `"A ""quoted"", name","","","","","${draft.url}","draft","${draft.slug}"\r\n`;
  const matched = row(drafts[1]).replace('"draft"', '"existing"');
  assert.deepEqual(originalDrafts(`\ufeff${header}${row(drafts[0])}${matched}`), new Map([[drafts[0].url, drafts[0].slug]]));
  assert.throws(() => originalDrafts(header + row(drafts[0]) + row(drafts[0])), /duplicate/i);
  assert.throws(() => originalDrafts(header + matched), /no imported drafts/i);
});

test("applies bounded RPC batches and counts compare-and-set skips", async () => {
  const expected = Array.from({ length: 101 }, (_, index) => ({ id: String(index), slug: `draft-${index}`, price: 1999 }));
  const received = [];
  const client = { rpc: async (procedure, args) => {
    assert.equal(procedure, "initialize_reseller_inventory");
    received.push(args.p_rows);
    return { data: args.p_rows.length - 1 };
  } };
  assert.deepEqual(await applyStock(client, expected.map(row => ({ ...row, name: "Display name" }))), {
    updated: 99, skippedAfterPreview: 2,
  });
  assert.deepEqual(received, [expected.slice(0, 100), expected.slice(100)]);
});

test("stops on an RPC error and reports confirmed writes", async () => {
  const rows = Array.from({ length: 202 }, (_, index) => ({ id: String(index), slug: `draft-${index}`, price: 1999 }));
  let calls = 0;
  const client = { rpc: async () => ++calls === 1 ? { data: 100 } : { error: { code: "TEST" } } };
  await assert.rejects(() => applyStock(client, rows), /TEST.*Confirmed 100 updates/);
  assert.equal(calls, 2);
});
