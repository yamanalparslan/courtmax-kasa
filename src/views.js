// Saf HTML üreticileri. Veriden gelen her metin escapeHtml'den geçer:
// ürün adlarında &, ', " ve < bulunabiliyor.
//
// Etkileşim data-action / data-id nitelikleriyle; olayları app.js tek
// dinleyiciyle yakalar.

import { formatTL, escapeHtml as e } from "./text.js";
import { DISCOUNTS, MAX_QTY, isKordaj } from "./cart.js";
import { formatFetched } from "./catalog.js";

function thumbHtml(item) {
  // crossorigin: sunucu CORS'a izin veriyor; service worker opak yanıt
  // saklamasın. data-fallback: küçük fotoğraf yoksa büyüğü denenir.
  return `<img class="thumb" src="${e(item.thumb || item.image)}" data-fallback="${e(item.image)}" crossorigin="anonymous" loading="lazy" decoding="async" alt="" width="64" height="64">`;
}

const sizesLine = (product) =>
  product.sizes?.length ? `\n    <div class="sizes">Numaralar: ${product.sizes.map(e).join(" · ")}</div>` : "";

export function productRowHtml(product, qty) {
  const badge = qty > 0 ? `<span class="badge" aria-label="Sepette ${qty} adet">(${qty})</span>` : "";
  return `<li class="product${qty > 0 ? " in-cart" : ""}">
  ${thumbHtml(product)}
  <div class="info">
    <div class="name">${e(product.name)}</div>
    <div class="brand">${e(product.brand)}</div>${sizesLine(product)}
  </div>
  <div class="buy">
    <span class="price">${formatTL(product.price)}</span>${badge}
    <button type="button" class="add" data-action="add" data-id="${e(product.id)}" aria-label="Sepete ekle: ${e(product.name)}">+</button>
  </div>
</li>`;
}

/**
 * Numara penceresinin üst kısmı. Elle numara formu index.html'de sabit;
 * numara bilgisi yoksa (sayfa hiç okunamadı) yalnız o form kullanılır.
 */
export function sizePickerHtml(product) {
  const sizes = product.sizes ?? [];
  const choose = sizes.length
    ? `<p class="hint">Numara seçin</p>
  <div class="size-grid">${sizes
    .map((s) => `<button type="button" data-action="pick-size" data-size="${e(s)}">${e(s)}</button>`)
    .join("")}</div>`
    : `<p class="hint">Numara bilgisi yok. Numarayı aşağıya yazın.</p>`;
  return `<h2 id="size-title">${e(product.name)}</h2>
  <p class="price">${formatTL(product.price)}</p>
  ${choose}`;
}

const lineText = (i) =>
  i.qty > 1 ? `${formatTL(i.price)} × ${i.qty} = ${formatTL(i.price * i.qty)}` : formatTL(i.price);

export function cartRowHtml(item) {
  const id = e(item.id);
  const kordaj = isKordaj(item);
  // Kordajın fotoğrafı yok; yerinde raket teli deseni (CSS) duruyor.
  const thumb = kordaj ? `<span class="thumb strings" aria-hidden="true"></span>` : thumbHtml(item);
  const note = kordaj && item.note ? `\n    <div class="note">${e(item.note)}</div>` : "";
  const size = item.size ? `\n    <div class="size">Numara: ${e(item.size)}</div>` : "";
  const label = item.size ? `${item.name} ${item.size} numara` : item.name;
  return `<li class="cart-item${kordaj ? " kordaj" : ""}">
  ${thumb}
  <div class="info">
    <div class="name">${e(item.name)}</div>${note}${size}
    <div class="line">${lineText(item)}</div>
  </div>
  <div class="qty">
    <button type="button" data-action="dec" data-id="${id}" aria-label="Azalt"${item.qty <= 1 ? " disabled" : ""}>−</button>
    <span class="n">${item.qty}</span>
    <button type="button" data-action="inc" data-id="${id}" aria-label="Artır"${item.qty >= MAX_QTY ? " disabled" : ""}>+</button>
  </div>
  <button type="button" class="remove" data-action="remove" data-id="${id}" aria-label="Sepetten çıkar: ${e(label)}">✕</button>
</li>`;
}

const row = (label, amount, cls = "") =>
  `<div class="row${cls ? ` ${cls}` : ""}"><span>${label}</span><span>${amount}</span></div>`;

export function totalsHtml(t) {
  const kordajTotal = t.kordajTotal ?? 0;
  // İndirim yalnız ürünlere; sepette ürün yoksa seçenekler gizli.
  const hasProducts = kordajTotal === 0 || t.productsSubtotal > 0;
  const chips = DISCOUNTS.map(
    (pct) =>
      `<button type="button" class="chip" data-action="discount" data-pct="${pct}" aria-pressed="${pct === t.discountPct}">${pct === 0 ? "Yok" : `%${pct}`}</button>`,
  ).join("");
  const parts = [];
  if (kordajTotal === 0) parts.push(row("Ara toplam", formatTL(t.subtotal)));
  else if (hasProducts) parts.push(row("Ürünler", formatTL(t.productsSubtotal)));
  if (hasProducts) {
    parts.push(`<div class="discounts" role="group" aria-label="İndirim"><span class="label">İndirim</span>${chips}</div>`);
  }
  if (t.discountPct > 0) parts.push(row(`İndirim (%${t.discountPct})`, `−${formatTL(t.discountAmount)}`, "discount"));
  if (kordajTotal > 0) parts.push(row("Kordaj", formatTL(kordajTotal), "kordaj"));
  return `<div class="totals">
  ${parts.join("\n  ")}
  <div class="row grand"><span>Toplam</span><strong>${formatTL(t.total)}</strong></div>
</div>`;
}

export function summaryHtml(summary) {
  const row = (label, { count, total }) =>
    `<div class="row"><span>${label}</span><span>${count} satış</span><strong>${formatTL(total)}</strong></div>`;
  return `<div class="summary">
  ${row("Bugün", summary.today)}
  ${row("Bu ay", summary.month)}
  ${row("Toplam", summary.all)}
</div>`;
}

export function saleRowHtml(sale) {
  const discount = sale.discountPct > 0 ? `%${sale.discountPct}` : "—";
  const text = `${formatFetched(sale.at)} · ${sale.count} adet · ${discount} · ${formatTL(sale.total)}`;
  return `<li><button type="button" class="sale" data-action="sale" data-id="${e(sale.id)}">${text}</button></li>`;
}

export function saleDetailHtml(sale) {
  const label = (i) => {
    if (isKordaj(i) && i.note) return `${i.name} · ${i.note}`;
    if (i.size) return `${i.name} · ${i.size} numara`;
    return i.name;
  };
  const items = sale.items
    .map((i) => `<li><span class="name">${e(label(i))}</span><span>${lineText(i)}</span></li>`)
    .join("");
  // Kordajlı satışta indirim yalnız ürünlere uygulanmıştı; ayrı gösterilir.
  const kordajTotal = sale.kordajTotal ?? 0;
  const products = sale.subtotal - kordajTotal;
  const head =
    kordajTotal > 0
      ? (products > 0 ? row("Ürünler", formatTL(products)) : "")
      : row("Ara toplam", formatTL(sale.subtotal));
  const discount = sale.discountPct > 0 ? row(`İndirim (%${sale.discountPct})`, `−${formatTL(sale.discountAmount)}`) : "";
  const kordaj = kordajTotal > 0 ? row("Kordaj", formatTL(kordajTotal)) : "";
  return `<div class="sale-detail">
  <h2>${formatFetched(sale.at)} satışı</h2>
  <ul class="sale-items">${items}</ul>
  ${head}
  ${discount}
  ${kordaj}
  <div class="row grand"><span>Toplam</span><strong>${formatTL(sale.total)}</strong></div>
  <button type="button" class="danger" data-action="delete-sale" data-id="${e(sale.id)}">Satışı sil</button>
</div>`;
}
