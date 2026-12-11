import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseSizes, attachSizes, SHOE_CATEGORIES } from "../scripts/lib/sizes.mjs";
import { SHOE_CATEGORIES as APP_SHOE_CATEGORIES } from "../src/cart.js";

test("ayakkabı kategorileri uygulamayla aynı", () => {
  assert.deepEqual(SHOE_CATEGORIES, APP_SHOE_CATEGORIES);
});

const fixture = (n) => readFileSync(new URL(`./fixtures/${n}`, import.meta.url), "utf8");

test("parseSizes: stokta ve satışta olan numaralar, site sırasıyla, tekrarsız", () => {
  assert.deepEqual(parseSizes(fixture("urun-numara.html")), ["40", "40.5", "44.5"]);
});

test("parseSizes: model yoksa null, stokta numara yoksa boş", () => {
  assert.equal(parseSizes("<html><body>Bir dakika…</body></html>"), null);
  assert.equal(parseSizes("<script>var productDetailModel = {bozuk</script>"), null);
  assert.deepEqual(
    parseSizes(
      '<script>var productDetailModel = {"productVariantData":[{"tanim":"42","sira":1,"stokAdedi":0,"aktif":true,"urunAktif":true,"ekSecenekTipiTanim":"Numara"}]};</script>',
    ),
    [],
  );
});

test("attachSizes: çekilen numara yazılır, çekilemeyen önceki veriden kalır", () => {
  const product = (id, cat) => ({ id, name: id, brand: "B", price: 100, image: "", thumb: "", categories: [cat] });
  const catalog = {
    fetchedAt: "2026-12-11T10:00:00.000Z",
    categories: [],
    products: [
      product("/a", "padel-ayakkabi"),
      product("/b", "tenis-ayakkabi"),
      product("/c", "tenis-ayakkabi"),
      product("/r", "padel-raket"),
    ],
  };
  const before = structuredClone(catalog);
  const fetched = new Map([
    ["/a", ["41"]],
    ["/b", null],
    ["/c", []],
  ]);
  const previous = {
    products: [
      { ...product("/b", "tenis-ayakkabi"), sizes: ["39"], sizesAt: "2026-12-11T00:00:00.000Z" },
      { ...product("/c", "tenis-ayakkabi"), sizes: ["44"] },
      product("/r", "padel-raket"),
    ],
  };

  const out = attachSizes(catalog, fetched, previous);
  const by = (id) => out.products.find((p) => p.id === id);
  assert.deepEqual(by("/a").sizes, ["41"]);
  assert.equal(by("/a").sizesAt, "2026-12-11T10:00:00.000Z", "okunduğu an");
  assert.deepEqual(by("/b").sizes, ["39"]);
  assert.equal(by("/b").sizesAt, "2026-12-11T00:00:00.000Z", "önceki okuma anı korunur");
  assert.ok(!("sizes" in by("/c")), "stokta numara yoksa alan yok");
  assert.ok(!("sizes" in by("/r")), "ayakkabı değilse alan yok");
  assert.deepEqual(catalog, before, "girdi değişmez");

  // İlk çalışma: önceki veri yok.
  assert.ok(!("sizes" in attachSizes(catalog, fetched, null).products.find((p) => p.id === "/b")));
});

test("attachSizes: 24 saatten eski numara silinir, sitede yokmuş gibi davranılır", () => {
  const shoe = (id, extra = {}) => ({ id, name: id, brand: "B", price: 100, image: "", thumb: "", categories: ["tenis-ayakkabi"], ...extra });
  const catalog = { fetchedAt: "2026-12-11T10:00:00.000Z", categories: [], products: [shoe("/d"), shoe("/e"), shoe("/f")] };
  const fetched = new Map([["/d", null], ["/e", null], ["/f", null]]);
  const previous = {
    products: [
      shoe("/d", { sizes: ["42"], sizesAt: "2026-12-10T09:00:00.000Z" }), // 25 saat önce
      shoe("/e", { sizes: ["43"] }), // okuma anı yok
      shoe("/f", { sizes: ["44"], sizesAt: "2026-12-10T10:30:00.000Z" }), // 23,5 saat önce
    ],
  };
  const out = attachSizes(catalog, fetched, previous);
  const by = (id) => out.products.find((p) => p.id === id);
  for (const id of ["/d", "/e"]) {
    assert.ok(!("sizes" in by(id)) && !("sizesAt" in by(id)), id);
  }
  assert.deepEqual(by("/f").sizes, ["44"]);
});
