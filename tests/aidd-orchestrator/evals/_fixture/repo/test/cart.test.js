import { test } from "node:test";
import assert from "node:assert/strict";
import { subtotal, total } from "../src/cart.js";

const items = [
  { price: 250, qty: 2 },
  { price: 1000, qty: 1 },
];

test("subtotal adds price times quantity", () => {
  assert.equal(subtotal(items), 1500);
});

test("total applies the tax rate from .env.test", () => {
  assert.equal(total(items), 1800);
});

test("empty cart totals zero", () => {
  assert.equal(total([]), 0);
});
