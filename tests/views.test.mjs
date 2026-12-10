import { test } from "node:test";
import assert from "node:assert/strict";
import { productRowHtml, cartRowHtml, totalsHtml, saleRowHtml } from "../src/views.js";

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
