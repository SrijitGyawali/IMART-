import assert from "node:assert/strict";
import test from "node:test";
import { draftPlan, parseCatalogue } from "../scripts/import-oliz-drafts.mjs";

const feed = `- Products listed: 1
## Products
### Example Headphones (Blue)
- URL: https://olizstore.com/product/example-headphones-(blue)
- Price: Rs 4,000 (NPR)
- Availability: In stock
- Brand: Example
- Category: Headphones

Retailer-written marketing copy.`;

test("extracts public facts and ignores copied retailer prose", () => {
  const [product] = parseCatalogue(feed);
  assert.equal(product.name, "Example Headphones (Blue)");
  assert.equal(product.referencePrice, "Rs 4,000 (NPR)");
  assert.equal(product.brand, "Example");
  assert.doesNotMatch(JSON.stringify(product), /Retailer-written/);
  assert.throws(() => parseCatalogue(feed.replace("listed: 1", "listed: 2")), /1 unique/);
});

test("drafts never inherit another retailer's price, stock, or public visibility", () => {
  const products = parseCatalogue(feed);
  const [draft] = draftPlan(products, [], [], []);
  assert.deepEqual([draft.row.price, draft.row.stock, draft.row.active, draft.row.images], [0, 0, false, []]);
  assert.equal(draftPlan(products, [draft.row], [], [])[0].disposition, "existing");
  assert.equal(draftPlan(products, [{ name: products[0].name, slug: "previous-listing" }], [], [])[0].disposition, "existing");
});
