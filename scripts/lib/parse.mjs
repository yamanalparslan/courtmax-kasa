/**
 * CourtMax (Ticimax) liste sayfası ürün kartlarını okur.
 *
 * Girdi, başsız Chrome'un render ettiği DOM'dur. Kart yapısı kayıtlı
 * sayfalarda doğrulandı (tests/fixtures):
 *
 *   <div class="productItem ">
 *     … <img … data-original='…/UrunResimleri/buyuk/x.jpg'>
 *     <div class="productMarka" style="display: none;">Wilson</div>
 *     <div class="productName detailUrl"><a title="Ad" href='/yol'>…</a></div>
 *     <span class="discountPriceSpan"> ₺750,00 </span>
 *     (indirimdeyse ayrıca <span class="regularPriceSpan"> ₺900,00 </span>)
 *   … <div class="productIcon">
 *
 * Sayfada aynı sınıfı taşıyan Handlebars şablon blokları da var; içlerinde
 * ürün bağlantısı olmadığı için yok sayılıyorlar. "Tükendi" sözcüğü sayfada
 * çeviri metni olarak da geçiyor; bu yüzden tükendi kontrolü yalnız kartın
 * kendi metnine bakıyor.
 */

const CARD_START = /<div class="productItem\s*">/;
const NAME_LINK = /class="productName detailUrl"[^>]*>\s*<a\b([^>]*)>/;
const SOLD_OUT = /t[üu]kendi|stokta yok/i;

const NAMED_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return NAMED_ENTITIES[e.toLowerCase()] ?? m;
  });
}

const clean = (s) => decodeEntities(s).replace(/\s+/g, " ").trim();

function attr(attrs, name) {
  const m = attrs.match(new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, "s"));
  return m ? m[2] : null;
}

/** "₺13.299,00" → 13299, "₺1.249,90" → 1249.9, sayı yoksa null. */
export function parsePrice(text) {
  const raw = String(text).replace(/[^\d.,]/g, "");
  if (!/\d/.test(raw)) return null;
  const n = Number(raw.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export function parseCards(html) {
  const cards = [];
  const skipped = { noPrice: 0, soldOut: 0 };
  const seen = new Set();
  let total = 0;

  for (const segment of html.split(CARD_START).slice(1)) {
    const card = segment.split('class="productIcon"')[0];

    const link = card.match(NAME_LINK);
    const title = link && attr(link[1], "title");
    const href = link && attr(link[1], "href");
    if (!title || !href) continue; // şablon bloğu, ürün değil
    total += 1;

    if (SOLD_OUT.test(card)) {
      skipped.soldOut += 1;
      continue;
    }

    const priceText = card.match(/class="discountPriceSpan"[^>]*>([^<]*)</);
    const price = priceText ? parsePrice(priceText[1]) : null;
    if (!price) {
      skipped.noPrice += 1;
      continue;
    }

    const id = href.split(/[?#]/)[0].toLowerCase();
    if (seen.has(id)) continue;
    seen.add(id);

    const brand = card.match(/class="productMarka"[^>]*>([^<]*)</);
    const img = card.match(/<img\b[^>]*>/);
    const image = img ? (attr(img[0], "data-original") ?? attr(img[0], "src") ?? "") : "";

    cards.push({
      id,
      name: clean(title),
      brand: brand ? clean(brand[1]) : "",
      price,
      image,
      thumb: image.replace("/UrunResimleri/buyuk/", "/UrunResimleri/thumb/"),
    });
  }

  return { cards, skipped, total };
}
