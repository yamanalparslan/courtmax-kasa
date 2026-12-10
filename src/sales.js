// Saf satış ve ciro mantığı. Satışlar en yeni başta tutulur.

import { cartTotals } from "./cart.js";

export function makeSale(cart, now, id) {
  if (cart.items.length === 0) throw new Error("Sepet boş");
  const { count, subtotal, discountPct, discountAmount, total } = cartTotals(cart);
  return {
    id,
    at: now.toISOString(),
    // Yalnız ayrıntı ekranının gösterdikleri. Fotoğraf adresleri saklanırsa
    // binlerce satışta localStorage kotası doluyor.
    items: cart.items.map(({ id, name, price, qty }) => ({ id, name, price, qty })),
    count,
    subtotal,
    discountPct,
    discountAmount,
    total,
  };
}

export function emptySales() {
  return { version: 1, sales: [] };
}

export function addSale(state, sale) {
  return { ...state, sales: [sale, ...state.sales] };
}

export function removeSale(state, id) {
  return { ...state, sales: state.sales.filter((s) => s.id !== id) };
}

/** Bugün ve bu ay, cihazın yerel saatine göre. */
export function summarize(state, now) {
  const sum = (list) => ({ count: list.length, total: list.reduce((t, s) => t + s.total, 0) });
  const dated = state.sales.map((s) => ({ s, d: new Date(s.at) }));
  const sameMonth = ({ d }) => d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  const month = dated.filter(sameMonth);
  const today = month.filter(({ d }) => d.getDate() === now.getDate());
  return {
    today: sum(today.map((x) => x.s)),
    month: sum(month.map((x) => x.s)),
    all: sum(state.sales),
  };
}
