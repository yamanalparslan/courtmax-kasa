// Saf sepet mantığı. Her işlev yeni bir sepet döndürür, girdiyi değiştirmez.
//
// Kalemde ürünün eklendiği andaki ad, fiyat ve fotoğraf kopya olarak durur:
// gün içinde fiyat güncellenirse açık sepetteki fiyat değişmez.

export const DISCOUNTS = [0, 3, 5, 7, 10];
export const MAX_QTY = 99;

const clampQty = (n) => Math.min(MAX_QTY, Math.max(1, Math.trunc(Number(n) || 0)));

export function emptyCart() {
  return { version: 1, discountPct: 0, items: [] };
}

export function addProduct(cart, product) {
  if (cart.items.some((i) => i.id === product.id)) {
    return {
      ...cart,
      items: cart.items.map((i) => (i.id === product.id ? { ...i, qty: clampQty(i.qty + 1) } : i)),
    };
  }
  const { id, name, brand, price, image, thumb } = product;
  return { ...cart, items: [...cart.items, { id, name, brand, price, image, thumb, qty: 1 }] };
}

export function setQty(cart, id, qty) {
  if (!cart.items.some((i) => i.id === id)) return cart;
  return { ...cart, items: cart.items.map((i) => (i.id === id ? { ...i, qty: clampQty(qty) } : i)) };
}

export function removeItem(cart, id) {
  return { ...cart, items: cart.items.filter((i) => i.id !== id) };
}

export function setDiscount(cart, pct) {
  if (!DISCOUNTS.includes(pct)) throw new RangeError(`Geçersiz indirim: ${pct}`);
  return { ...cart, discountPct: pct };
}

export function qtyOf(cart, id) {
  return cart.items.find((i) => i.id === id)?.qty ?? 0;
}

export function cartTotals(cart) {
  const count = cart.items.reduce((n, i) => n + i.qty, 0);
  const subtotal = cart.items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const discountAmount = Math.round((subtotal * cart.discountPct) / 100);
  return { count, subtotal, discountPct: cart.discountPct, discountAmount, total: subtotal - discountAmount };
}
