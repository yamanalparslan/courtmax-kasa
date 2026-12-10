// Sepet ve satışları cihazda (localStorage) saklar.
//
// `store`, getItem/setItem olan herhangi bir nesne: tarayıcıda
// `localStorage`, testlerde bellek içi sahte nesne. Yok, bozuk veya başka
// sürümden veri boş durum olarak okunur; uygulama hiçbir zaman çökmez.

import { emptyCart } from "./cart.js";
import { emptySales } from "./sales.js";

export const CART_KEY = "kasa.cart";
export const SALES_KEY = "kasa.sales";

function read(store, key, listField, empty) {
  try {
    const data = JSON.parse(store.getItem(key));
    if (data && data.version === 1 && Array.isArray(data[listField])) return data;
  } catch {
    // bozuk JSON: boş duruma düş
  }
  return empty();
}

function write(store, key, value) {
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false; // kota dolu veya gizli mod
  }
}

export const loadCart = (store) => read(store, CART_KEY, "items", emptyCart);
export const saveCart = (store, cart) => write(store, CART_KEY, cart);
export const loadSales = (store) => read(store, SALES_KEY, "sales", emptySales);
export const saveSales = (store, state) => write(store, SALES_KEY, state);
