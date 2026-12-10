import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCards, parsePrice } from "../scripts/lib/parse.mjs";

const fx = (n) => readFileSync(new URL(`./fixtures/${n}`, import.meta.url), "utf8");

test("parsePrice", () => {
  assert.equal(parsePrice("₺13.299,00"), 13299);
  assert.equal(parsePrice(" ₺1.249,90 "), 1249.9);
  assert.equal(parsePrice("₺"), null);
});

test("padel sayfası: 27 kart, şablonlar ve çeviri metinleri atlatmaz", () => {
  const { cards, skipped, total } = parseCards(fx("padel.html"));
  assert.equal(cards.length, 27);
  assert.equal(total, 27);
  assert.deepEqual(skipped, { noPrice: 0, soldOut: 0 });
  assert.deepEqual(cards[0], {
    id: "/wilson-3lu-padel-topu",
    name: "Wilson 3lü Padel Topu",
    brand: "Wilson",
    price: 750,
    image: "https://static.ticimax.cloud/34293/Uploads/UrunResimleri/buyuk/padel-topu-wilson-3lu-padel-topu-bb5-0a.jpg",
    thumb: "https://static.ticimax.cloud/34293/Uploads/UrunResimleri/thumb/padel-topu-wilson-3lu-padel-topu-bb5-0a.jpg",
  });
});

test("indirimli fiyat alınır, üstü çizili fiyat alınmaz", () => {
  const { cards } = parseCards(fx("tenis-cantalari.html"));
  assert.equal(cards.find((c) => c.id === "/courtmax-siyah-tenis-raket-kilifi").price, 499);
});

const card = (inner) => `<div class="productItem "><div class="productMarka" style="display: none;">Head</div>
<div class="productName detailUrl" data-id="1"><a title="Head &amp; Co &#39;X&#39;" href='/head-x?renk=1'>x</a></div>
${inner}<div class="productIcon"></div>`;

test("tükenmiş kart ve fiyatsız kart atlanır, sayılır", () => {
  const html =
    card(`<span class="discountPriceSpan"> ₺100,00 </span><div class="tukendiIcon">Tükendi</div>`) +
    card(`<span class="discountPriceSpan"> ₺0,00 </span>`) +
    card(`<span class="discountPriceSpan"> ₺100,00 </span>`);
  const r = parseCards(html);
  assert.deepEqual(r.skipped, { noPrice: 1, soldOut: 1 });
  assert.equal(r.total, 3);
  assert.equal(r.cards.length, 1); // aynı id üçüncü kartta: ilk geçerli kart o
  assert.equal(r.cards[0].id, "/head-x");
  assert.equal(r.cards[0].name, "Head & Co 'X'");
});
