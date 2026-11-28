import assert from "node:assert/strict";
import test from "node:test";
import { catalogueHref, parseCatalogueFilters } from "../src/lib/catalogue-filters.ts";
import { productSchema } from "../src/lib/validation.ts";

test("parses catalogue bounds and never accepts an unbounded page", () => {
  const filters = parseCatalogueFilters({
    category: ["phones", "accessories"], brand: "apple", q: " iPhone ",
    min: "1000.25", max: "100000", page: "999999", sort: "price-low", sale: "1", stock: "in",
  });
  assert.deepEqual(filters, {
    brandSlug: "apple", search: "iPhone", minPrice: 1000.25, maxPrice: 100000,
    page: 1000, sort: "price-low", onSale: true, inStock: true,
  });
});

test("ignores malformed prices and normalizes reversed bounds", () => {
  assert.deepEqual(parseCatalogueFilters({ min: "1e2", max: "-20", page: "-8", sort: "unknown" }), { page: 1 });
  assert.deepEqual(parseCatalogueFilters({ min: "100", max: "20", page: "2.5" }), { minPrice: 20, maxPrice: 100, page: 1 });
});

test("pagination links preserve active filters and encode search text", () => {
  assert.equal(
    catalogueHref({ search: "a & b", inStock: true, minPrice: 0, onSale: true, page: 3 }),
    "/products?q=a+%26+b&stock=in&min=0&sale=1&page=3",
  );
});

const baseProduct = { name: "Widget", slug: "widget", price: "100", stock: "4" };

test("accepts a genuine comparison price and structured specifications", () => {
  const result = productSchema.parse({
    ...baseProduct, compare_at_price: "120.50", specifications: '{" Screen ":" OLED "}',
  });
  assert.equal(result.compare_at_price, 120.5);
  assert.deepEqual(result.specifications, { Screen: "OLED" });
  assert.equal(productSchema.parse(baseProduct).compare_at_price, null);
  assert.deepEqual(productSchema.parse(baseProduct).specifications, {});
});

test("rejects false comparison prices and invalid specifications", () => {
  for (const compare_at_price of ["99", "100", "Infinity", "101.001", "2e2"]) {
    assert.equal(productSchema.safeParse({ ...baseProduct, compare_at_price }).success, false);
  }
  for (const specifications of ["invalid", "[]", '{"power":true}', '{"":"value"}', '{"__proto__":"x"}', '{"RAM":"4 GB"," RAM ":"8 GB"}']) {
    assert.equal(productSchema.safeParse({ ...baseProduct, specifications }).success, false);
  }
});

test("rejects specifications that exceed the database's UTF-8 size limit", () => {
  const specifications = Object.fromEntries(
    Array.from({ length: 20 }, (_, index) => [`Label ${index}`, "界".repeat(250)]),
  );
  assert.equal(productSchema.safeParse({ ...baseProduct, specifications: JSON.stringify(specifications) }).success, false);
});
