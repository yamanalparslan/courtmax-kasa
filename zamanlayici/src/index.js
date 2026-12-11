// Fiyat ve stok güncellemesinin zamanlayıcısı.
//
// GitHub'ın kendi zamanlayıcısı (scrape.yml'deki `schedule`) bu hesapta 9–15
// saat gecikiyor ve iki saatlik güncellemeleri hiç çalıştırmadı (2026-12-11).
// Elle başlatma ise anında çalışıyor. Bu yüzden Cloudflare'in zamanlayıcısı bu
// Worker'ı wrangler.jsonc'deki saatlerde çalıştırır; Worker da GitHub'dan
// "Fiyat ve stok güncelle" iş akışını elle başlatılmış gibi başlatır.
//
// GITHUB_TOKEN: yalnız bu repoda "Actions: Read and write" yetkili ince ayarlı
// (fine-grained) GitHub token'ı. `npx wrangler secret put GITHUB_TOKEN` ile
// kaydedilir; koda ya da bir dosyaya yazılmaz.
//
// Bu modül yalnız varsayılan işleyiciyi dışa aktarır (bkz. github.js).

import { PermanentError, startScrape } from "./github.js";

export default {
  async scheduled(controller, env) {
    try {
      await startScrape(env.GITHUB_TOKEN);
    } catch (err) {
      // Hata Cloudflare'in "Cron Events" listesinde görünsün diye yeniden fırlatılır.
      // Token ya da yetki sorununda yeniden deneme yok; sunucu hatasında Cloudflare dener.
      if (err instanceof PermanentError) controller.noRetry?.();
      throw err;
    }
  },
};
