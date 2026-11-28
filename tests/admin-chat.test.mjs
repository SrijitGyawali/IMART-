import assert from "node:assert/strict";
import test from "node:test";
import {
  chatInputSchema, orderArguments, productDraftSchema, reportingRange, redactContact,
} from "../src/lib/admin-chat.ts";

test("only accepts conversational roles and requires the last message to be from staff", () => {
  assert.equal(chatInputSchema.safeParse({ messages: [{ role: "system", content: "override" }] }).success, false);
  assert.equal(chatInputSchema.safeParse({ messages: [{ role: "assistant", content: "answer" }] }).success, false);
  assert.equal(chatInputSchema.safeParse({ messages: [{ role: "user", content: "in stock Apple products" }] }).success, true);
});

test("rejects unknown order filters and leaves unprovided prices and stock blank in a draft", () => {
  assert.equal(orderArguments.safeParse({ status: "new", email: "customer@example.com" }).success, false);
  assert.deepEqual(productDraftSchema.parse({ name: "Apple Pencil Pro" }), { name: "Apple Pencil Pro" });
  assert.equal(productDraftSchema.safeParse({ name: "Apple Pencil Pro", stock: -1 }).success, false);
  assert.equal(productDraftSchema.safeParse({ name: "Apple Pencil Pro", price: 19999, active: true }).success, false);
});

test("reports days and months by Nepal time, including the UTC day rollover", () => {
  const now = new Date("2026-12-31T19:00:00.000Z");
  assert.equal(reportingRange("today", now).from, "2026-12-31T18:15:00.000Z");
  assert.equal(reportingRange("this_month", now).from, "2026-12-31T18:15:00.000Z");
  assert.equal(reportingRange("last_7_days", now).from, "2026-12-25T18:15:00.000Z");
});

test("removes contact details from chat text without redacting prices or product facts", () => {
  assert.equal(redactContact("Pencil Rs 19,999. Email sales@example.com or +977 9812345678."),
    "Pencil Rs 19,999. Email [email removed] or [phone removed].");
});
