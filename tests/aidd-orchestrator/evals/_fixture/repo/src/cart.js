import { taxRate } from "./config.js";

// Prices are integer cents.
export function subtotal(items) {
  return items.reduce((sum, item) => sum + item.price * item.qty, 0);
}

export function total(items, rate = taxRate()) {
  return Math.round(subtotal(items) * (1 + rate));
}
