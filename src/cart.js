// Saf sepet mantığı. Her işlev yeni bir sepet döndürür, girdiyi değiştirmez.
//
// Kalemde ürünün eklendiği andaki ad, fiyat ve fotoğraf kopya olarak durur:
// gün içinde fiyat güncellenirse açık sepetteki fiyat değişmez.
//
// Kordaj, `kind: "kordaj"` olan bir satır; ücretini çalışan yazar. İndirim
// yalnız ürünlere uygulanır, kordaj her zaman tam fiyat. `kind` alanı
// olmayan satır üründür (önceki sürümün kayıtları da böyle).

export const DISCOUNTS = [0, 3, 5, 7, 10];
export const MAX_QTY = 99;
export const KORDAJ_MAX_PRICE = 99999;
export const KORDAJ_NOTE_MAX = 60;

const clampQty = (n) => Math.min(MAX_QTY, Math.max(1, Math.trunc(Number(n) || 0)));

export function emptyCart() {
  return { version: 1, discountPct: 0, items: [] };
}

/** Numara seçtirilen kategoriler. scripts/lib/sizes.mjs'teki listeyle aynı (test eder). */
export const SHOE_CATEGORIES = ["padel-ayakkabi", "tenis-ayakkabi"];

export const isShoe = (product) => product.categories?.some((c) => SHOE_CATEGORIES.includes(c)) ?? false;

/**
 * Ürünü sepete ekler; satır zaten varsa adedi 1 artar. Ayakkabıda `size`
 * verilir: her numara ayrı satır, kimliği "<ürün kimliği>#<numara>".
 * Böylece adet ve silme işlevleri satır kimliğiyle değişmeden çalışır.
 */
export function addProduct(cart, product, size) {
  const lineId = size ? `${product.id}#${size}` : product.id;
  if (cart.items.some((i) => i.id === lineId)) {
    return {
      ...cart,
      items: cart.items.map((i) => (i.id === lineId ? { ...i, qty: clampQty(i.qty + 1) } : i)),
    };
  }
  const { id, name, brand, price, image, thumb } = product;
  const line = size
    ? { id: lineId, productId: id, size, name, brand, price, image, thumb, qty: 1 }
    : { id, name, brand, price, image, thumb, qty: 1 };
  return { ...cart, items: [...cart.items, line] };
}

/** Ürünün sepetteki toplam adedi (ayakkabıda tüm numaralar; numarasız eski satırlar dahil). */
export function qtyOfProduct(cart, productId) {
  return cart.items.filter((i) => (i.productId ?? i.id) === productId).reduce((n, i) => n + i.qty, 0);
}

export const isKordaj = (item) => item.kind === "kordaj";

/** Her çağrı yeni bir kordaj satırı açar. Ücret tam lira, 1..KORDAJ_MAX_PRICE. */
export function addKordaj(cart, { price, note }, id) {
  if (!Number.isInteger(price) || price < 1 || price > KORDAJ_MAX_PRICE) {
    throw new RangeError(`Geçersiz kordaj ücreti: ${price}`);
  }
  const clean = String(note ?? "").trim().slice(0, KORDAJ_NOTE_MAX);
  return { ...cart, items: [...cart.items, { id, kind: "kordaj", name: "Kordaj", note: clean, price, qty: 1 }] };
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
  const sum = (items) => items.reduce((t, i) => t + i.price * i.qty, 0);
  const count = cart.items.reduce((n, i) => n + i.qty, 0);
  const productsSubtotal = sum(cart.items.filter((i) => !isKordaj(i)));
  const kordajTotal = sum(cart.items.filter(isKordaj));
  // Ürün yoksa seçili indirim hiçbir şeye uygulanmaz; satışa 0 olarak geçer.
  const discountPct = productsSubtotal > 0 ? cart.discountPct : 0;
  const discountAmount = Math.round((productsSubtotal * discountPct) / 100);
  return {
    count,
    productsSubtotal,
    kordajTotal,
    subtotal: productsSubtotal + kordajTotal,
    discountPct,
    discountAmount,
    total: productsSubtotal - discountAmount + kordajTotal,
  };
}
