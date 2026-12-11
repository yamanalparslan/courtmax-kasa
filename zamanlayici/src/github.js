// GitHub'da "Fiyat ve stok güncelle" iş akışını (scrape.yml) başlatır.
// Giriş modülünden (index.js) ayrı: Cloudflare giriş modülünün her dışa
// aktarımını işleyici sayar, metin ya da yardımcı dışa aktarılamaz.

export const WORKFLOW_URL =
  "https://api.github.com/repos/yamanalparslan/courtmax-kasa/actions/workflows/scrape.yml/dispatches";

/** GitHub yanıtı bu durumdaysa yeniden denemek düzeltmez: token ya da yetki sorunu. */
export class PermanentError extends Error {}

export async function startScrape(token, fetchFn = fetch) {
  if (!token) {
    throw new PermanentError("GITHUB_TOKEN tanımlı değil: npx wrangler secret put GITHUB_TOKEN");
  }
  const res = await fetchFn(WORKFLOW_URL, {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "courtmax-kasa-zamanlayici",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify({ ref: "main" }),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    const Err = res.status >= 400 && res.status < 500 ? PermanentError : Error;
    throw new Err(`GitHub iş akışını başlatmadı: HTTP ${res.status} ${detail}`);
  }
}
