/**
 * Kazınan sayfaları uygulamanın kataloğuna çevirir ve kötü kazımayı durdurur.
 *
 * Kurallar tasarımın 7.1 bölümünde. Özet: `/padel` sayfası karışık (raket,
 * top, aksesuar birlikte). Bir ürünün raket olduğunu `/padel-tenis-raketi`
 * listesinde bulunması söyler; kalanlar adına göre top ya da aksesuar.
 */

import { normalizeTr } from "../../src/text.js";

export const CATEGORIES = [
  { id: "padel-raket", name: "Padel Raket" },
  { id: "padel-aksesuar", name: "Padel Aksesuar" },
  { id: "padel-top", name: "Padel Top" },
  { id: "tenis-raket", name: "Tenis Raket" },
  { id: "tenis-aksesuar", name: "Tenis Aksesuar" },
  { id: "tenis-top", name: "Tenis Top" },
  { id: "tenis-ayakkabi", name: "Tenis Ayakkabı" },
];

/** Kazınacak liste sayfaları. Sıra önemli: raket listesi `/padel`'den önce. */
export const SOURCES = [
  { path: "/padel-tenis-raketi" },
  { path: "/padel" },
  { path: "/tenis-raketleri" },
  { path: "/tenis-toplari" },
  { path: "/tenis-aksesuarlari" },
  { path: "/tenis-ayakkabilari" },
];

const DIRECT = {
  "/padel-tenis-raketi": "padel-raket",
  "/tenis-raketleri": "tenis-raket",
  "/tenis-toplari": "tenis-top",
  "/tenis-aksesuarlari": "tenis-aksesuar",
  "/tenis-ayakkabilari": "tenis-ayakkabi",
};

/**
 * "3lü Padel Top", "Padel Topu", "Topları" → true; "Laptop", "Raket Kılıfı"
 * → false. Top atma makinesi adında "Top" geçse de top değil, aksesuar.
 */
export function isBallName(name) {
  const n = normalizeTr(name);
  return /\btop(u|lari)?\b/.test(n) && !/\bmakine/.test(n);
}

export function buildCatalog(pages, fetchedAt) {
  const racketIds = new Set((pages["/padel-tenis-raketi"] ?? []).map((c) => c.id));
  const byId = new Map();

  const put = (card, categoryId) => {
    const existing = byId.get(card.id);
    if (existing) {
      if (!existing.categories.includes(categoryId)) existing.categories.push(categoryId);
      return;
    }
    const { id, name, brand, price, image, thumb } = card;
    byId.set(id, { id, name, brand, price, image, thumb, categories: [categoryId] });
  };

  for (const [path, cards] of Object.entries(pages)) {
    for (const card of cards) {
      if (path === "/padel") {
        if (racketIds.has(card.id)) continue;
        put(card, isBallName(card.name) ? "padel-top" : "padel-aksesuar");
      } else if (DIRECT[path]) {
        put(card, DIRECT[path]);
      }
    }
  }

  return { fetchedAt, categories: CATEGORIES, products: [...byId.values()] };
}

export function checkGate(prev, next, counts) {
  const reasons = [];

  for (const { id, name } of CATEGORIES) {
    if (!next.products.some((p) => p.categories.includes(id))) reasons.push(`${name}: 0 ürün`);
  }

  if (prev && next.products.length < prev.products.length * 0.5) {
    reasons.push(`Ürün sayısı yarıdan fazla düştü: ${prev.products.length} → ${next.products.length}`);
  }

  if (counts.total > 0 && counts.noPrice / counts.total > 0.2) {
    reasons.push(`Fiyatı okunamayan kart oranı %${Math.round((counts.noPrice / counts.total) * 100)}`);
  }

  return { ok: reasons.length === 0, reasons };
}
