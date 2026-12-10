import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCart, saveCart, loadSales, CART_KEY, SALES_KEY } from "../src/storage.js";
import { emptyCart } from "../src/cart.js";

const mem = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

test("kaydet / yükle", () => {
  const s = mem(); const c = { ...emptyCart(), discountPct: 7 };
  assert.equal(saveCart(s, c), true);
  assert.deepEqual(loadCart(s), c);
});

test("bozuk veya eski sürüm veri boş duruma döner, çökmez", () => {
  assert.deepEqual(loadCart(mem({ [CART_KEY]: "{bozuk" })), emptyCart());
  assert.deepEqual(loadCart(mem({ [CART_KEY]: '{"version":2,"items":[]}' })), emptyCart());
  assert.deepEqual(loadSales(mem({ [SALES_KEY]: '{"version":1,"sales":5}' })), { version: 1, sales: [] });
});

test("kota hatası false döner", () => {
  const s = { getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } };
  assert.equal(saveCart(s, emptyCart()), false);
});
