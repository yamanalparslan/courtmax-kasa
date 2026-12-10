// Ürün kataloğunu yükler; kategori filtresi, arama ve fiyat tarihinin tazeliği.

import { normalizeTr } from "./text.js";

const CATALOG_URL = "data/products.json";

/**
 * `{ ok: true, catalog }` ya da `{ ok: false }`. Ağ yoksa, sunucu hata
 * verirse veya dosya bozuksa çökmek yerine ok:false döner; uygulama son
 * bilinen kataloğu veya bir uyarı gösterir.
 */
export async function loadCatalog(fetchFn = globalThis.fetch) {
  try {
    const res = await fetchFn(CATALOG_URL, { cache: "no-cache" });
    if (!res.ok) return { ok: false };
    const catalog = await res.json();
    if (!catalog || !Array.isArray(catalog.products)) return { ok: false };
    return { ok: true, catalog };
  } catch {
    return { ok: false };
  }
}

export function productsIn(catalog, categoryId) {
  return catalog.products.filter((p) => p.categories.includes(categoryId));
}

/** Kelimelerin hepsi ad + markada geçmeli. Türkçe harf ve büyük/küçük harf duyarsız. */
export function searchProducts(catalog, query) {
  const words = normalizeTr(query).split(" ").filter(Boolean);
  if (words.length === 0) return [];
  return catalog.products.filter((p) => {
    const hay = normalizeTr(`${p.name} ${p.brand}`);
    return words.every((w) => hay.includes(w));
  });
}

export function isStale(fetchedAt, now, hours = 6) {
  return now.getTime() - new Date(fetchedAt).getTime() > hours * 3_600_000;
}

const pad = (n) => String(n).padStart(2, "0");

/** Yerel saatle "GG.AA SS:DD". */
export function formatFetched(iso) {
  const d = new Date(iso);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
