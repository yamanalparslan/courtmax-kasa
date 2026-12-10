import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCards } from "../scripts/lib/parse.mjs";
import { buildCatalog, checkGate, isBallName, CATEGORIES, SOURCES } from "../scripts/lib/catalog.mjs";

const fx = (n) => parseCards(readFileSync(new URL(`./fixtures/${n}`, import.meta.url), "utf8")).cards;
const inCat = (cat, id) => cat.products.filter((p) => p.categories.includes(id));

test("isBallName", () => {
  assert.ok(isBallName("Babolat Court 3lü Padel Top"));
  assert.ok(isBallName("Wilson 3lü Padel Topu"));
  assert.ok(!isBallName("Babolat Cover Siyah Padel Raket Kılıfı"));
  assert.ok(!isBallName("Laptop Çantası"));
  // Top atma makinesi top değil, aksesuar (canlı veride Padel Top'a düşüyordu).
  assert.ok(!isBallName("Staneg Go Tenis ve Padel Top Atma Makinesi Kırmızı"));
});

test("/padel karışık sayfası raket, top ve aksesuara ayrılır", () => {
  const cat = buildCatalog(
    { "/padel-tenis-raketi": fx("padel-tenis-raketi.html"), "/padel": fx("padel.html") },
    "2026-12-10T04:30:00Z",
  );
  assert.equal(inCat(cat, "padel-raket").length, 27);
  assert.deepEqual(inCat(cat, "padel-top").map((p) => p.name), [
    "Wilson 3lü Padel Topu", "Babolat Court 3lü Padel Top", "Babolat Ace Padel 3lü Padel Top",
    "Wilson Premier Padel 3lü Padel Top", "Head Padel ProS+ 3lü Padel Top",
  ]);
  assert.equal(inCat(cat, "padel-aksesuar").length, 12);
  assert.equal(cat.fetchedAt, "2026-12-10T04:30:00Z");
  assert.deepEqual(cat.categories, CATEGORIES);
});

test("iki sayfadaki aynı ürün tek kayıt, iki kategori", () => {
  const p = { id: "/grip", name: "Babolat Pro Tour 2.0 Overgrip 3lü", brand: "Babolat", price: 700, image: "i", thumb: "t" };
  const cat = buildCatalog({ "/padel": [p], "/tenis-aksesuarlari": [{ ...p, price: 999 }] }, "x");
  assert.equal(cat.products.length, 1);
  assert.deepEqual(cat.products[0].categories, ["padel-aksesuar", "tenis-aksesuar"]);
  assert.equal(cat.products[0].price, 700);
});

test("tenis ayakkabıları kendi kategorisinde", () => {
  assert.deepEqual(CATEGORIES.at(-1), { id: "tenis-ayakkabi", name: "Tenis Ayakkabı" });
  assert.ok(SOURCES.some((s) => s.path === "/tenis-ayakkabilari"));
  const shoe = { id: "/asics-gel-resolution", name: "Asics Gel-Resolution X Erkek Tenis Ayakkabısı", brand: "Asics", price: 7999, image: "i", thumb: "t" };
  const cat = buildCatalog({ "/tenis-ayakkabilari": [shoe] }, "x");
  assert.deepEqual(inCat(cat, "tenis-ayakkabi").map((p) => p.id), ["/asics-gel-resolution"]);
});

test("padel ayakkabıları aksesuardan ayrılır", () => {
  assert.ok(CATEGORIES.some((c) => c.id === "padel-ayakkabi" && c.name === "Padel Ayakkabı"));
  assert.ok(SOURCES.some((s) => s.path === "/padel-ayakkabisi"));
  const shoe = { id: "/joma-slam-2501", name: "Joma Slam Men 2501 Siyah Erkek Padel Ayakkabısı", brand: "Joma", price: 3999, image: "i", thumb: "t" };
  const grip = { id: "/grip", name: "Babolat Pro Tour 2.0 Overgrip 3lü", brand: "Babolat", price: 700, image: "i", thumb: "t" };
  // `/padel` önce gelse de ayakkabı listesi belirleyici.
  const cat = buildCatalog({ "/padel": [shoe, grip], "/padel-ayakkabisi": [shoe] }, "x");
  assert.deepEqual(inCat(cat, "padel-ayakkabi").map((p) => p.id), ["/joma-slam-2501"]);
  assert.deepEqual(inCat(cat, "padel-aksesuar").map((p) => p.id), ["/grip"]);
});

const fake = (n) => ({
  fetchedAt: "x", categories: CATEGORIES,
  products: Array.from({ length: n }, (_, i) => ({ id: `/p${i}`, categories: [CATEGORIES[i % CATEGORIES.length].id] })),
});

test("güvenlik kapısı", () => {
  assert.deepEqual(checkGate(null, fake(12), { noPrice: 0, total: 12 }), { ok: true, reasons: [] });
  const empty = { ...fake(12), products: fake(12).products.filter((p) => p.categories[0] !== "padel-top") };
  assert.deepEqual(checkGate(null, empty, { noPrice: 0, total: 10 }).reasons, ["Padel Top: 0 ürün"]);
  assert.equal(checkGate(fake(100), fake(50), { noPrice: 0, total: 50 }).ok, true);
  assert.deepEqual(checkGate(fake(100), fake(49), { noPrice: 0, total: 49 }).reasons,
    ["Ürün sayısı yarıdan fazla düştü: 100 → 49"]);
  assert.equal(checkGate(null, fake(12), { noPrice: 20, total: 100 }).ok, true);
  assert.deepEqual(checkGate(null, fake(12), { noPrice: 21, total: 100 }).reasons,
    ["Fiyatı okunamayan kart oranı %21"]);
});
