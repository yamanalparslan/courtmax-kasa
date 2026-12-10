// Metin yardımcıları: para biçimi, Türkçe arama biçimi, HTML kaçışlama.
// Tarayıcıda ve Node testlerinde aynı modül çalışır; DOM'a dokunmaz.

const tl0 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const tl2 = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 13299 → "13.299 ₺", 1249.9 → "1.249,90 ₺". */
export function formatTL(amount) {
  const fmt = Number.isInteger(amount) ? tl0 : tl2;
  return `${fmt.format(amount)} ₺`;
}

/**
 * Aramada karşılaştırma biçimi: Türkçe küçük harf, ı → i, aksanlar atılır
 * (ü → u, ş → s), boşluklar teke iner. "WİLSON" ve "wilson", "KILIF" ve
 * "kılıf" aynı sonuca iner.
 */
export function normalizeTr(s) {
  return String(s)
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

/**
 * Çalışanın yazdığı ücreti tam liraya çevirir: "450", "1.200", " 1200 ₺ ".
 * Kuruş (virgül) ya da başka karakter içeren yazım tam lira değildir: NaN.
 */
export function parseLira(text) {
  const digits = String(text ?? "").replace(/[\s₺.]/g, "");
  return /^\d+$/.test(digits) ? Number(digits) : NaN;
}
