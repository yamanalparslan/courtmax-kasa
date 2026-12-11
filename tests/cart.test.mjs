import { test } from "node:test";
import assert from "node:assert/strict";
import {
  emptyCart, addProduct, setQty, removeItem, setDiscount, qtyOf, cartTotals, addKordaj, isKordaj, KORDAJ_MAX_PRICE,
  isShoe, qtyOfProduct,
} from "../src/cart.js";

const P = (id, price) => ({ id, name: id, brand: "B", price, image: "i", thumb: "t", categories: [] });
const head = P("/head", 15500), ball = P("/ball", 800), grip = P("/grip", 700);

test("tasarım örneği: 17.800 ara toplam, %5 → 890, toplam 16.910", () => {
  let c = emptyCart();
  c = addProduct(c, head); c = addProduct(c, ball); c = addProduct(c, ball); c = addProduct(c, grip);
  c = setDiscount(c, 5);
  assert.equal(c.items.length, 3);
  assert.equal(qtyOf(c, "/ball"), 2);
  assert.deepEqual(cartTotals(c), {
    count: 4, productsSubtotal: 17800, kordajTotal: 0, subtotal: 17800, discountPct: 5, discountAmount: 890, total: 16910,
  });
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

test("kordaj: her ekleme yeni satır, not kırpılır", () => {
  let c = addKordaj(emptyCart(), { price: 450, note: "  RPM Blast 24 kg  " }, "k1");
  c = addKordaj(c, { price: 450, note: "x".repeat(80) }, "k2");
  assert.deepEqual(c.items[0], { id: "k1", kind: "kordaj", name: "Kordaj", note: "RPM Blast 24 kg", price: 450, qty: 1 });
  assert.equal(c.items.length, 2);
  assert.equal(c.items[1].note.length, 60);
  assert.ok(isKordaj(c.items[0]) && !isKordaj(P("/a", 1)));
  for (const bad of [0, KORDAJ_MAX_PRICE + 1, 12.5, NaN]) {
    assert.throws(() => addKordaj(emptyCart(), { price: bad, note: "" }, "k"), RangeError, String(bad));
  }
  assert.equal(addKordaj(emptyCart(), { price: 99999, note: "" }, "k").items[0].price, 99999);
});

test("indirim yalnız ürünlere: 1.500 ürün %10, 900 kordaj → 2.250", () => {
  let c = addProduct(addProduct(emptyCart(), P("/ball", 750)), P("/ball", 750));
  c = setQty(addKordaj(c, { price: 450, note: "" }, "k1"), "k1", 2);
  c = setDiscount(c, 10);
  assert.deepEqual(cartTotals(c), {
    count: 4, productsSubtotal: 1500, kordajTotal: 900, subtotal: 2400,
    discountPct: 10, discountAmount: 150, total: 2250,
  });
});

test("yalnız kordaj kalınca indirim 0", () => {
  let c = setDiscount(addKordaj(addProduct(emptyCart(), P("/a", 1000)), { price: 300, note: "" }, "k1"), 10);
  c = removeItem(c, "/a");
  const t = cartTotals(c);
  assert.equal(t.discountPct, 0);
  assert.equal(t.discountAmount, 0);
  assert.equal(t.total, 300);
});

const shoe = { ...P("/joma", 3899), categories: ["tenis-ayakkabi"] };

test("ayakkabı: her numara ayrı satır, aynı numara adedi artırır", () => {
  let c = addProduct(emptyCart(), shoe, "40.5");
  c = addProduct(c, shoe, "40.5");
  c = addProduct(c, shoe, "41");
  assert.deepEqual(
    c.items.map(({ id, productId, size, qty }) => ({ id, productId, size, qty })),
    [
      { id: "/joma#40.5", productId: "/joma", size: "40.5", qty: 2 },
      { id: "/joma#41", productId: "/joma", size: "41", qty: 1 },
    ],
  );
  assert.equal(c.items[0].price, 3899);
  assert.equal(qtyOfProduct(c, "/joma"), 3);
  // Önceki sürümün numarasız satırı da sayılır.
  const legacy = addProduct(c, shoe);
  assert.equal(legacy.items.at(-1).id, "/joma");
  assert.ok(!("size" in legacy.items.at(-1)));
  assert.equal(qtyOfProduct(legacy, "/joma"), 4);
  assert.equal(qtyOfProduct(legacy, "/yok"), 0);
  // Satır kimliğiyle adet ve silme çalışır.
  assert.equal(qtyOf(setQty(c, "/joma#40.5", 5), "/joma#40.5"), 5);
  assert.deepEqual(removeItem(c, "/joma#41").items.map((i) => i.id), ["/joma#40.5"]);
});

test("isShoe: yalnız ayakkabı kategorileri", () => {
  assert.ok(isShoe(shoe));
  assert.ok(isShoe({ ...shoe, categories: ["padel-aksesuar", "padel-ayakkabi"] }));
  assert.ok(!isShoe(head));
});
