import { test } from "node:test";
import assert from "node:assert/strict";
import { productRowHtml, cartRowHtml, totalsHtml, saleRowHtml, saleDetailHtml, sizePickerHtml } from "../src/views.js";

const p = { id: "/x", name: `Head <b>"A&B'</b>`, brand: "Head", price: 800,
  image: "https://h/buyuk/x.jpg", thumb: "https://h/thumb/x.jpg", categories: [] };

test("ürün satırı: kaçışlama, fotoğraf yedeği, CORS, rozet", () => {
  const h = productRowHtml(p, 0);
  assert.ok(h.includes("Head &lt;b&gt;&quot;A&amp;B&#39;&lt;/b&gt;"));
  assert.ok(!h.includes("<b>"));
  assert.match(h, /src="https:\/\/h\/thumb\/x\.jpg"/);
  assert.match(h, /data-fallback="https:\/\/h\/buyuk\/x\.jpg"/);
  assert.match(h, /crossorigin="anonymous"/);
  assert.ok(!h.includes("(0)"));
  assert.ok(productRowHtml(p, 2).includes("(2)"));
});

test("sepet satırı: [−] 1'de kapalı, satır tutarı", () => {
  const one = cartRowHtml({ ...p, qty: 1 });
  assert.match(one, /data-action="dec"[^>]*disabled/);
  assert.ok(!one.includes("×"));
  assert.ok(cartRowHtml({ ...p, qty: 2 }).includes("800 ₺ × 2 = 1.600 ₺"));
  assert.match(cartRowHtml({ ...p, qty: 99 }), /data-action="inc"[^>]*disabled/);
});

test("toplamlar: seçili indirim ve tutarlar", () => {
  const h = totalsHtml({ count: 4, subtotal: 17800, discountPct: 5, discountAmount: 890, total: 16910 });
  assert.match(h, /data-pct="5"[^>]*aria-pressed="true"/);
  assert.ok(h.includes("17.800 ₺") && h.includes("−890 ₺") && h.includes("16.910 ₺"));
  assert.ok(!totalsHtml({ count: 1, subtotal: 800, discountPct: 0, discountAmount: 0, total: 800 }).includes("−"));
});

test("satış satırı metni", () => {
  const at = new Date(2026, 11, 10, 15, 42).toISOString();
  assert.ok(saleRowHtml({ id: "s", at, count: 4, discountPct: 5, total: 16910 })
    .includes("10.12 15:42 · 4 adet · %5 · 16.910 ₺"));
  assert.ok(saleRowHtml({ id: "s", at, count: 1, discountPct: 0, total: 12250 })
    .includes("10.12 15:42 · 1 adet · — · 12.250 ₺"));
});

const k = { id: "k1", kind: "kordaj", name: "Kordaj", note: `24 kg <b>&"`, price: 450, qty: 2 };

test("kordaj satırı: fotoğraf yok, not kaçışlı", () => {
  const h = cartRowHtml(k);
  assert.ok(!h.includes("<img"));
  assert.match(h, /class="thumb strings"/);
  assert.ok(h.includes("24 kg &lt;b&gt;&amp;&quot;"));
  assert.ok(!h.includes("<b>"));
  assert.ok(h.includes("450 ₺ × 2 = 900 ₺"));
  assert.match(h, /data-action="remove" data-id="k1"/);
});

test("toplamlar: kordaj ayrı satır, indirim yalnız ürün", () => {
  const h = totalsHtml({ count: 4, productsSubtotal: 1500, kordajTotal: 900, subtotal: 2400, discountPct: 10, discountAmount: 150, total: 2250 });
  for (const s of ["Ürünler", "1.500 ₺", "İndirim (%10)", "−150 ₺", "Kordaj", "900 ₺", "2.250 ₺"]) assert.ok(h.includes(s), s);
  assert.ok(!h.includes("Ara toplam"));
  const only = totalsHtml({ count: 1, productsSubtotal: 0, kordajTotal: 450, subtotal: 450, discountPct: 0, discountAmount: 0, total: 450 });
  assert.ok(!only.includes('data-action="discount"'));
  assert.ok(!only.includes("Ürünler"));
  assert.ok(only.includes("Kordaj") && only.includes("450 ₺"));
  const plain = totalsHtml({ count: 1, productsSubtotal: 800, kordajTotal: 0, subtotal: 800, discountPct: 0, discountAmount: 0, total: 800 });
  assert.ok(plain.includes("Ara toplam") && !plain.includes("Kordaj"));
  assert.ok(plain.includes('data-action="discount"'));
});

test("satış ayrıntısı: kordaj notu, eski satış aynen", () => {
  const sale = { id: "s1", at: "2026-12-10T12:00:00Z", count: 3, subtotal: 1900, kordajTotal: 900, discountPct: 0, discountAmount: 0, total: 1900,
    items: [{ id: "/a", name: "Top", price: 1000, qty: 1 }, k] };
  const h = saleDetailHtml(sale);
  assert.ok(h.includes("Kordaj · 24 kg &lt;b&gt;&amp;&quot;"));
  assert.ok(h.includes("Ürünler") && h.includes("1.000 ₺"));
  assert.ok(!h.includes("Ara toplam"));
  const old = saleDetailHtml({ ...sale, kordajTotal: undefined, items: [sale.items[0]], subtotal: 1000, total: 1000 });
  assert.ok(old.includes("Ara toplam") && !old.includes("Kordaj"));
  const bare = saleDetailHtml({ ...sale, items: [{ ...k, note: "" }] });
  assert.ok(bare.includes(">Kordaj<") && !bare.includes("Kordaj · "));
});

const shoe = { ...p, id: "/joma", name: "Joma Point", categories: ["tenis-ayakkabi"] };
const sized = { ...shoe, id: "/joma#40.5", productId: "/joma", size: "40.5", qty: 1 };

test("ürün satırı: stoktaki numaralar", () => {
  assert.ok(productRowHtml({ ...shoe, sizes: ["40", "40.5"] }, 0).includes("Numaralar: 40 · 40.5"));
  assert.ok(!productRowHtml(shoe, 0).includes("Numaralar"));
  assert.ok(!productRowHtml({ ...shoe, sizes: [] }, 0).includes("Numaralar"));
});

test("sepet satırı ve satış ayrıntısı: numara", () => {
  const row = cartRowHtml(sized);
  assert.ok(row.includes("Numara: 40.5"));
  assert.ok(row.includes(`aria-label="Sepetten çıkar: Joma Point 40.5 numara"`));
  assert.ok(row.includes(`data-id="/joma#40.5"`));
  assert.ok(!cartRowHtml({ ...shoe, qty: 1 }).includes("Numara:"));
  const sale = { id: "s1", at: "2026-12-11T10:00:00Z", subtotal: 1600, discountPct: 0, discountAmount: 0, total: 1600,
    items: [{ id: "/joma#40.5", name: "Joma Point", price: 800, qty: 1, size: "40.5" }, { id: "/x", name: "Top", price: 800, qty: 1 }] };
  const d = saleDetailHtml(sale);
  assert.ok(d.includes("Joma Point · 40.5 numara"));
  assert.ok(d.includes(">Top<"));
});

test("numara penceresi: düğmeler, kaçışlama, numara bilgisi yoksa yalnız yazma", () => {
  const h = sizePickerHtml({ ...shoe, name: `Joma <b>"&`, sizes: ["40", `4"<`] });
  assert.ok(h.includes("Joma &lt;b&gt;&quot;&amp;") && !h.includes("<b>"));
  assert.equal((h.match(/data-action="pick-size"/g) ?? []).length, 2);
  assert.ok(h.includes(`data-size="40"`) && h.includes(`data-size="4&quot;&lt;"`));
  assert.ok(h.includes("800 ₺") && h.includes("Numara seçin"));
  const none = sizePickerHtml(shoe);
  assert.ok(none.includes("Numara bilgisi yok. Numarayı aşağıya yazın."));
  assert.ok(!none.includes("pick-size") && !none.includes("Numara seçin"));
});
