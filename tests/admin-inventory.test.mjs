import assert from "node:assert/strict";
import test from "node:test";
import {
  inventoryBrandFilter, inventoryBrands, inventoryHref, parseInventoryFilters,
} from "../src/lib/admin-inventory.ts";

test("inventory navigation preserves search, brand, availability, visibility, and page", () => {
  const filters = parseInventoryFilters({
    q: "  case  ", brand: "OtterBox", stock: "in", status: "active", page: "2", next: "//external",
  });
  assert.equal(inventoryHref(filters), "/admin/products?q=case&brand=otterbox&stock=in&status=active&page=2");
  assert.equal(inventoryHref(filters, 1), "/admin/products?q=case&brand=otterbox&stock=in&status=active");
  assert.equal(inventoryHref(parseInventoryFilters({ stock: ["in", "out"], page: "-5", status: "pending" })), "/admin/products");
});

test("links a brand to its supplier spellings and supports supplier-only brands", () => {
  const brands = inventoryBrands([{ id: "apple-id", name: "Apple" }], ["APPLE", "Apple", 'R&D, "Pro"', ""]);
  assert.deepEqual(brands.map(({ key, name }) => [key, name]), [
    ["apple", "Apple"], ['r&d, "pro"', 'R&D, "Pro"'],
  ]);
  assert.equal(inventoryBrandFilter(brands[0]), 'brand_id.eq.apple-id,and(brand_id.is.null,specifications->>Brand.in.("APPLE","Apple"))');
  assert.equal(inventoryBrandFilter(brands[1]), 'and(brand_id.is.null,specifications->>Brand.in.("R&D, \\"Pro\\""))');
});
