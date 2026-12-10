// Saf HTML üreticileri. Veriden gelen her metin escapeHtml'den geçer:
// ürün adlarında &, ', " ve < bulunabiliyor.
//
// Etkileşim data-action / data-id nitelikleriyle; olayları app.js tek
// dinleyiciyle yakalar.

import { formatTL, escapeHtml as e } from "./text.js";
import { DISCOUNTS, MAX_QTY } from "./cart.js";
import { formatFetched } from "./catalog.js";

function thumbHtml(item) {
  // crossorigin: sunucu CORS'a izin veriyor; service worker opak yanıt
  // saklamasın. data-fallback: küçük fotoğraf yoksa büyüğü denenir.
  return `<img class="thumb" src="${e(item.thumb || item.image)}" data-fallback="${e(item.image)}" crossorigin="anonymous" loading="lazy" decoding="async" alt="" width="64" height="64">`;
}

export function productRowHtml(product, qty) {
  const badge = qty > 0 ? `<span class="badge" aria-label="Sepette ${qty} adet">(${qty})</span>` : "";
  return `<li class="product${qty > 0 ? " in-cart" : ""}">
  ${thumbHtml(product)}
  <div class="info">
    <div class="name">${e(product.name)}</div>
    <div class="brand">${e(product.brand)}</div>
  </div>
  <div class="buy">
    <span class="price">${formatTL(product.price)}</span>${badge}
    <button type="button" class="add" data-action="add" data-id="${e(product.id)}" aria-label="Sepete ekle: ${e(product.name)}">+</button>
  </div>
</li>`;
}

export function cartRowHtml(item) {
  const line =
    item.qty > 1
      ? `${formatTL(item.price)} × ${item.qty} = ${formatTL(item.price * item.qty)}`
      : formatTL(item.price);
  const id = e(item.id);
  return `<li class="cart-item">
  ${thumbHtml(item)}
  <div class="info">
    <div class="name">${e(item.name)}</div>
    <div class="line">${line}</div>
  </div>
  <div class="qty">
    <button type="button" data-action="dec" data-id="${id}" aria-label="Azalt"${item.qty <= 1 ? " disabled" : ""}>−</button>
    <span class="n">${item.qty}</span>
    <button type="button" data-action="inc" data-id="${id}" aria-label="Artır"${item.qty >= MAX_QTY ? " disabled" : ""}>+</button>
  </div>
  <button type="button" class="remove" data-action="remove" data-id="${id}" aria-label="Sepetten çıkar: ${e(item.name)}">✕</button>
</li>`;
}

export function totalsHtml(t) {
  const chips = DISCOUNTS.map(
    (pct) =>
      `<button type="button" class="chip" data-action="discount" data-pct="${pct}" aria-pressed="${pct === t.discountPct}">${pct === 0 ? "Yok" : `%${pct}`}</button>`,
  ).join("");
  const discountRow =
    t.discountPct > 0
      ? `<div class="row discount"><span>İndirim (%${t.discountPct})</span><span>−${formatTL(t.discountAmount)}</span></div>`
      : "";
  return `<div class="totals">
  <div class="row"><span>Ara toplam</span><span>${formatTL(t.subtotal)}</span></div>
  <div class="discounts" role="group" aria-label="İndirim"><span class="label">İndirim</span>${chips}</div>
  ${discountRow}
  <div class="row grand"><span>TOPLAM</span><strong>${formatTL(t.total)}</strong></div>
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
  const items = sale.items
    .map(
      (i) =>
        `<li><span class="name">${e(i.name)}</span><span>${
          i.qty > 1 ? `${formatTL(i.price)} × ${i.qty} = ${formatTL(i.price * i.qty)}` : formatTL(i.price)
        }</span></li>`,
    )
    .join("");
  const discount =
    sale.discountPct > 0
      ? `<div class="row"><span>İndirim (%${sale.discountPct})</span><span>−${formatTL(sale.discountAmount)}</span></div>`
      : "";
  return `<div class="sale-detail">
  <h2>${formatFetched(sale.at)} satışı</h2>
  <ul class="sale-items">${items}</ul>
  <div class="row"><span>Ara toplam</span><span>${formatTL(sale.subtotal)}</span></div>
  ${discount}
  <div class="row grand"><span>TOPLAM</span><strong>${formatTL(sale.total)}</strong></div>
  <button type="button" class="danger" data-action="delete-sale" data-id="${e(sale.id)}">Satışı sil</button>
</div>`;
}
