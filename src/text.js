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
 * Çalışanın yazdığı ücreti tam liraya çevirir: "450", "1.200", "1 200",
 * " 1200 ₺ ". Nokta ve boşluk yalnız üçlü binlik gruplarda kabul edilir;
 * "450.00", "12.5" ya da "12,5" gibi kuruşlu yazım tam lira değildir: NaN.
 */
/**
 * Elle yazılan ayakkabı numarası: iki hane, isteğe bağlı ".5" ("42", "42,5",
 * " 42.5 "). Sitedeki gibi noktalı döner; geçersizse null.
 */
export function normalizeSize(text) {
  const s = String(text ?? "").trim().replace(",", ".");
  return /^\d{2}(\.5)?$/.test(s) ? s : null;
}

export function parseLira(text) {
  const s = String(text ?? "").replace("₺", "").trim();
  if (/^\d+$/.test(s)) return Number(s);
  if (/^\d{1,3}(\.\d{3})+$/.test(s) || /^\d{1,3}( \d{3})+$/.test(s)) return Number(s.replace(/[. ]/g, ""));
  return NaN;
}
