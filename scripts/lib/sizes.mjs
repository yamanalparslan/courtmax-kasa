/**
 * Ayakkabı numaraları (tasarım: docs/superpowers/specs/2026-12-11-ayakkabi-numara-design.md).
 *
 * Ticimax ürün sayfasının düz HTML'inde `var productDetailModel = {…}` var;
 * `productVariantData` her numara için bir kayıt tutuyor (`tanim` numara,
 * `stokAdedi` adet, `sira` sitedeki sıra). Chrome gerekmiyor.
 */

/** Numara seçtirilen kategoriler. src/cart.js'teki listeyle aynı olmalı (test eder). */
export const SHOE_CATEGORIES = ["padel-ayakkabi", "tenis-ayakkabi"];

const MARKER = "var productDetailModel = ";

/** `{` ile başlayan JSON nesnesinin sonunu bulur; dize içindeki süslü parantezleri atlar. */
function objectEnd(text, start) {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
    } else if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return i + 1;
  }
  return -1;
}

/**
 * Stokta ve satışta olan numaralar, sitedeki sırayla, tekrarsız.
 * Model yoksa ya da okunamıyorsa `null` (sayfa engellendi, değişti…).
 */
export function parseSizes(html) {
  try {
    const at = String(html).indexOf(MARKER);
    if (at < 0) return null;
    const start = at + MARKER.length;
    const end = objectEnd(html, start);
    if (end < 0) return null;
    const variants = JSON.parse(html.slice(start, end)).productVariantData;
    if (!Array.isArray(variants)) return null;
    const sizes = variants
      .filter((v) => v.ekSecenekTipiTanim === "Numara" && v.stokAdedi > 0 && v.aktif && v.urunAktif)
      .sort((a, b) => a.sira - b.sira)
      .map((v) => String(v.tanim).trim())
      .filter(Boolean);
    return [...new Set(sizes)];
  } catch {
    return null;
  }
}

const isShoe = (product) => product.categories.some((c) => SHOE_CATEGORIES.includes(c));

/** Okunamayan sayfada önceki numaralar en çok bu kadar eski olabilir. */
export const SIZES_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Ayakkabılara `sizes` ve okunduğu anı (`sizesAt`, katalogun `fetchedAt`'i)
 * yazar. `fetched` ürün kimliğinden numaralara; `null` ya da eksik = o sayfa
 * okunamadı, önceki çalışmanın numaraları 24 saate kadar kalır. Daha eskiyse
 * (site uzun süre engellerse) silinir: çalışan eski numarayı güncel sanmasın,
 * numarayı yazarak eklesin. Boş liste yazılmaz. Girdi değişmez.
 */
export function attachSizes(catalog, fetched, previous) {
  const now = Date.parse(catalog.fetchedAt);
  const before = new Map((previous?.products ?? []).map((p) => [p.id, p]));
  const products = catalog.products.map((product) => {
    const { sizes: _old, sizesAt: _oldAt, ...rest } = product;
    if (!isShoe(product)) return rest;
    const got = fetched.get(product.id);
    if (Array.isArray(got)) return got.length > 0 ? { ...rest, sizes: [...got], sizesAt: catalog.fetchedAt } : rest;
    const prev = before.get(product.id);
    const fresh = prev?.sizes?.length > 0 && now - Date.parse(prev.sizesAt) < SIZES_MAX_AGE_MS;
    return fresh ? { ...rest, sizes: [...prev.sizes], sizesAt: prev.sizesAt } : rest;
  });
  return { ...catalog, products };
}
