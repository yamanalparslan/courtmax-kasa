import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCatalog, productsIn, searchProducts, isStale, formatFetched } from "../src/catalog.js";

const cat = { fetchedAt: "x", categories: [], products: [
  { id: "/a", name: "Wilson 3lü Padel Topu", brand: "Wilson", categories: ["padel-top"] },
  { id: "/b", name: "Babolat Cover Siyah Padel Raket Kılıfı", brand: "Babolat", categories: ["padel-aksesuar"] },
  { id: "/c", name: "Babolat Pure Drive Tenis Raketi", brand: "Babolat", categories: ["tenis-raket", "padel-aksesuar"] },
]};

test("kategori filtresi dosya sırasını korur", () => {
  assert.deepEqual(productsIn(cat, "padel-aksesuar").map((p) => p.id), ["/b", "/c"]);
});

test("arama: Türkçe harf ve büyük harf duyarsız, kelimeler VE", () => {
  assert.deepEqual(searchProducts(cat, "kilif").map((p) => p.id), ["/b"]);
  assert.deepEqual(searchProducts(cat, "KILIF").map((p) => p.id), ["/b"]);
  assert.deepEqual(searchProducts(cat, "WİLSON top").map((p) => p.id), ["/a"]);
  assert.deepEqual(searchProducts(cat, "babolat pure").map((p) => p.id), ["/c"]);
  assert.deepEqual(searchProducts(cat, "   "), []);
});

test("tazelik sınırı 6 saat", () => {
  const t = new Date(2026, 11, 10, 7, 30);
  assert.equal(isStale(t.toISOString(), new Date(2026, 11, 10, 13, 30)), false);
  assert.equal(isStale(t.toISOString(), new Date(2026, 11, 10, 13, 31)), true);
  assert.equal(formatFetched(t.toISOString()), "10.12 07:30");
});

test("loadCatalog hata durumlarında ok:false döner", async () => {
  const res = (status, body) => async () => ({ ok: status < 300, status, json: async () => JSON.parse(body) });
  assert.deepEqual(await loadCatalog(res(500, "{}")), { ok: false });
  assert.deepEqual(await loadCatalog(res(200, "{bozuk")), { ok: false });
  assert.deepEqual(await loadCatalog(res(200, '{"products":5}')), { ok: false });
  assert.deepEqual(await loadCatalog(async () => { throw new TypeError("offline"); }), { ok: false });
  const ok = await loadCatalog(res(200, JSON.stringify(cat)));
  assert.equal(ok.ok, true);
  assert.equal(ok.catalog.products.length, 3);
});
