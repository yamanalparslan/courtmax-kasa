import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyCart, addProduct, setDiscount } from "../src/cart.js";
import { makeSale, emptySales, addSale, removeSale, summarize } from "../src/sales.js";

const P = (id, price) => ({ id, name: id, brand: "B", price, image: "i", thumb: "t", categories: [] });
const cart = setDiscount(addProduct(addProduct(emptyCart(), P("/a", 1000)), P("/a", 1000)), 5);

test("satış sepetin kopyasını ve tutarlarını tutar", () => {
  const s = makeSale(cart, new Date(2026, 11, 10, 15, 42), "s1");
  assert.equal(s.total, 1900);
  assert.equal(s.count, 2);
  assert.equal(s.discountPct, 5);
  assert.notEqual(s.items, cart.items);
});

test("satış kalemi yalın: fotoğraf adresi yok (cihaz hafızası dolmasın)", () => {
  const s = makeSale(cart, new Date(2026, 11, 10, 15, 42), "s1");
  assert.deepEqual(s.items, [{ id: "/a", name: "/a", price: 1000, qty: 2 }]);
});

test("boş sepet satılamaz (çift dokunma koruması)", () => {
  assert.throws(() => makeSale(emptyCart(), new Date(), "x"), /Sepet boş/);
});

test("bugün / bu ay / toplam yerel saatle; gece yarısı ve ay sınırı", () => {
  let st = emptySales();
  st = addSale(st, makeSale(cart, new Date(2026, 10, 30, 12, 0), "kasim"));
  st = addSale(st, makeSale(cart, new Date(2026, 11, 9, 23, 59), "dun"));
  st = addSale(st, makeSale(cart, new Date(2026, 11, 10, 0, 1), "bugun"));
  const sum = summarize(st, new Date(2026, 11, 10, 0, 5));
  assert.deepEqual(sum, {
    today: { count: 1, total: 1900 }, month: { count: 2, total: 3800 }, all: { count: 3, total: 5700 },
  });
  assert.equal(st.sales[0].id, "bugun");
  assert.equal(removeSale(st, "dun").sales.length, 2);
});
