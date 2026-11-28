import assert from "node:assert/strict";
import test from "node:test";
import { calculateEmi } from "./emi.ts";

test("zero-interest payments split the principal evenly", () => {
  assert.deepEqual(calculateEmi(36_000, 0, 12), {
    monthlyPayment: 3_000,
    totalPayment: 36_000,
    totalInterest: 0,
  });
});

test("monthly payments amortize a reducing balance", () => {
  const estimate = calculateEmi(100_000, 12, 12);
  assert.ok(estimate);
  assert.equal(estimate.monthlyPayment.toFixed(2), "8884.88");
  assert.equal(estimate.totalPayment.toFixed(2), "106618.55");
  assert.equal(estimate.totalInterest.toFixed(2), "6618.55");

  let remaining = 100_000;
  for (let month = 0; month < 12; month++) remaining = remaining * 1.01 - estimate.monthlyPayment;
  assert.ok(Math.abs(remaining) < 1e-8);
});

test("single-month and very small rates produce finite estimates", () => {
  assert.equal(calculateEmi(12_000, 12, 1)?.totalInterest.toFixed(2), "120.00");
  const estimate = calculateEmi(12_000, 1e-12, 12);
  assert.ok(estimate && Math.abs(estimate.monthlyPayment - 1_000) < 1e-8);
});

test("invalid or unrepresentable inputs do not produce a quote", () => {
  assert.equal(calculateEmi(0, 12, 12), null);
  assert.equal(calculateEmi(12_000, -1, 12), null);
  assert.equal(calculateEmi(12_000, 12, 1.5), null);
  assert.equal(calculateEmi(12_000, 12, 0), null);
  assert.equal(calculateEmi(12_000, Infinity, 12), null);
  assert.equal(calculateEmi(Number.MAX_VALUE, 1_200, 12), null);
});
