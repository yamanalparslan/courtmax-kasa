// Saf satış ve ciro mantığı. Satışlar en yeni başta tutulur.

import { cartTotals, isKordaj } from "./cart.js";

// Yalnız ayrıntı ekranının gösterdikleri. Fotoğraf adresleri saklanırsa
// binlerce satışta localStorage kotası doluyor.
// Ayakkabı satırında satılan numara da saklanır; numarasız ürün eskisi gibi.
const saleItem = (i) =>
  isKordaj(i)
    ? { id: i.id, kind: i.kind, name: i.name, note: i.note, price: i.price, qty: i.qty }
    : { id: i.id, name: i.name, price: i.price, qty: i.qty, ...(i.size ? { size: i.size } : {}) };

export function makeSale(cart, now, id) {
  if (cart.items.length === 0) throw new Error("Sepet boş");
  const { count, subtotal, kordajTotal, discountPct, discountAmount, total } = cartTotals(cart);
  return {
    id,
    at: now.toISOString(),
    items: cart.items.map(saleItem),
    count,
    subtotal,
    kordajTotal,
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
