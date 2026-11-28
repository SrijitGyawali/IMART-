import assert from "node:assert/strict";
import test from "node:test";
import { normalizeSelection } from "../src/lib/admin-selection.ts";
import { isStorefrontId } from "../src/lib/storefront/validation.ts";

const id = index => `95bd01fb-c74a-4b77-8737-${String(index).padStart(12, "0")}`;
const normalize = values => normalizeSelection(values, isStorefrontId);

test("deduplicates selected product or brand IDs across case differences", () => {
  assert.deepEqual(normalize([id(1), id(1).toUpperCase(), id(2)]), [id(1), id(2)]);
});

test("rejects empty, malformed, and oversized batches before any write", () => {
  for (const value of [[], null, [id(1), "bad"], [1], Array.from({ length: 51 }, (_, index) => id(index))]) {
    assert.equal(normalize(value), null);
  }
  assert.equal(normalize(Array.from({ length: 50 }, (_, index) => id(index))).length, 50);
});
