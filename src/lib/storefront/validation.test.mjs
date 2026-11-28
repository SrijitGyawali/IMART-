import assert from "node:assert/strict";
import test from "node:test";
import { isSafeStorefrontUrl, parseContentMetadata } from "./validation.ts";

test("storefront URLs allow local paths and HTTPS URLs", () => {
  assert.equal(isSafeStorefrontUrl("/products?category=audio"), true);
  assert.equal(isSafeStorefrontUrl("https://example.com/shop"), true);
  assert.equal(isSafeStorefrontUrl("/brand-mark.png", "image"), true);
});

test("storefront URLs disallow credentials, ambiguous paths and executable schemes", () => {
  for (const value of [
    "javascript:alert(1)",
    "//evil.example",
    "/\\evil.example",
    "https://user:pass@example.com",
    "https://example.com\\@evil.example",
    "https:///example.com",
    "http://example.com",
    "/hello\nthere",
    " https://example.com",
  ]) assert.equal(isSafeStorefrontUrl(value), false, value);
  assert.equal(isSafeStorefrontUrl("/logo.svg", "image"), false);
  assert.equal(isSafeStorefrontUrl("https://example.com/logo.svg?size=32", "image"), false);
});

test("metadata is bounded and restricted to each content kind", () => {
  assert.deepEqual(parseContentMetadata("review", '{"rating":5}'), { rating: 5 });
  assert.deepEqual(parseContentMetadata("location", '{"hours":"10 am to 6 pm"}'), { hours: "10 am to 6 pm" });
  assert.deepEqual(parseContentMetadata("faq", ""), {});
  for (const input of ['{"rating":0}', '{"rating":3.5}', '{"rating":"5"}', '{"private_note":"internal"}', '{"__proto__":{}}', '[]']) {
    assert.throws(() => parseContentMetadata("review", input));
  }
  assert.throws(() => parseContentMetadata("location", JSON.stringify({ address: "a".repeat(501) })));
  assert.throws(() => parseContentMetadata("location", " ".repeat(4001)));
});
