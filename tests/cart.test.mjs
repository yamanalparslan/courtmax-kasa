import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyCart, addProduct, setQty, removeItem, setDiscount, qtyOf, cartTotals } from "../src/cart.js";

const P = (id, price) => ({ id, name: id, brand: "B", price, image: "i", thumb: "t", categories: [] });
const head = P("/head", 15500), ball = P("/ball", 800), grip = P("/grip", 700);

test("tasarım örneği: 17.800 ara toplam, %5 → 890, toplam 16.910", () => {
  let c = emptyCart();
  c = addProduct(c, head); c = addProduct(c, ball); c = addProduct(c, ball); c = addProduct(c, grip);
  c = setDiscount(c, 5);
  assert.equal(c.items.length, 3);
  assert.equal(qtyOf(c, "/ball"), 2);
  assert.deepEqual(cartTotals(c), { count: 4, subtotal: 17800, discountPct: 5, discountAmount: 890, total: 16910 });
});

test("indirim tam liraya yuvarlanır", () => {
  const c = setDiscount(addProduct(emptyCart(), P("/r", 13299)), 3);
  assert.equal(cartTotals(c).discountAmount, 399);
  assert.equal(cartTotals(c).total, 12900);
});

test("adet 1..99 aralığında kalır, ürün değişince indirim korunur", () => {
  let c = setDiscount(addProduct(emptyCart(), ball), 10);
  assert.equal(qtyOf(setQty(c, "/ball", 0), "/ball"), 1);
  c = setQty(c, "/ball", 99);
  assert.equal(qtyOf(addProduct(c, ball), "/ball"), 99);
  c = removeItem(addProduct(c, grip), "/grip");
  assert.equal(cartTotals(c).discountPct, 10);
});

test("geçersiz indirim reddedilir, girdi değişmez", () => {
  const c = emptyCart();
  assert.throws(() => setDiscount(c, 4), RangeError);
  addProduct(c, head);
  assert.equal(c.items.length, 0);
});
