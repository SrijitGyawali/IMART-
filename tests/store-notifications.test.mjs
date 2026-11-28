import assert from "node:assert/strict";
import test from "node:test";
import { nepalDate, parseRepairRequest, whatsappPayload } from "../src/lib/store-notifications.ts";

const now = new Date("2026-11-27T19:10:00.000Z");
const request = {
  requestId: "e9d4e44d-c95b-4697-bd89-ebf53ed99014",
  name: "Repair customer",
  phone: "9812345678",
  device: "iPhone 16",
  issue: "The charging port disconnects intermittently.",
  date: "2026-11-28",
  window: "morning",
};

test("repair requests use Nepal's day and normalize the callback number", () => {
  assert.equal(nepalDate(now), "2026-11-28");
  const result = parseRepairRequest(request, now);
  assert.equal(result.success, true);
  assert.equal(result.data.phone, "+9779812345678");
  assert.equal(parseRepairRequest({ ...request, date: "2026-11-27" }, now).success, false);
  assert.equal(parseRepairRequest({ ...request, date: "2026-11-31" }, now).success, false);
  assert.equal(parseRepairRequest({ ...request, phone: "981234" }, now).success, false);
});

test("WhatsApp templates receive only the configured recipient, event type and store reference", () => {
  const message = whatsappPayload({ recipient: "9779812345678", template: "imart_store_alert", language: "en_US" },
    { kind: "repair", reference: 42, customer_name: "private", phone: "+9779812340000" });
  assert.equal(message.to, "9779812345678");
  assert.deepEqual(message.template.components[0].parameters.map(item => item.text), ["repair request", "R-42"]);
  assert.equal(JSON.stringify(message).includes("private"), false);
  assert.equal(whatsappPayload({ recipient: "9779812345678", template: "imart_store_alert", language: "en_US" },
    { kind: "order", reference: 16 }).template.components[0].parameters[1].text, "IM-16");
});
