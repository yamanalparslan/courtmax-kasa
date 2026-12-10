# CourtMax Kasa

Mağazada sepet toplamını, indirimi ve günlük ciroyu hesaplayan telefon
uygulaması. Ürünler ve fiyatlar courtmax.com.tr'den otomatik gelir.

Adres: https://yamanalparslan.github.io/courtmax-kasa/

## Telefona kurma

**iPhone (Safari):**
1. Adresi Safari'de açın.
2. Alttaki Paylaş düğmesine dokunun.
3. "Ana Ekrana Ekle"yi seçin, sonra "Ekle"ye dokunun.

**Android (Chrome):**
1. Adresi Chrome'da açın.
2. Sağ üstteki üç noktaya dokunun.
3. "Ana ekrana ekle" veya "Uygulamayı yükle"yi seçin.

Uygulama ana ekrandaki "Kasa" simgesiyle açılır. İnternet yokken de açılır,
son alınan fiyatlarla çalışır.

## Kullanım

- **Ürünler:** Kategoriye dokunun veya ürün adı ya da marka arayın. `+`
  ürünü sepete 1 adet ekler.
- **Kordaj:** Ürünler'deki Kordaj sekmesinde ücreti (tam lira) ve isterseniz
  ip/gerginlik notunu yazıp **Sepete ekle**'ye dokunun. İndirim kordaja
  uygulanmaz.
- **Sepet:** Adedi `−` / `+` ile değiştirin, `✕` ile ürünü çıkarın. İndirimi
  (%3, %5, %7, %10) seçin; toplam hemen güncellenir. Satış bitince
  **Satıldı**'ya dokunun.
- **Ciro:** Bugünkü, bu ayki ve toplam satışlar. Satışa dokununca ayrıntısı
  açılır; yanlış kaydedilen satışı oradan silebilirsiniz.

Sepet ve ciro yalnız bu telefonda saklanır. Uygulama ana ekrandan silinirse
ciro geçmişi de silinir.

## Fiyat ve stok

- Fiyat ve stok her gün 07:30–21:30 arasında iki saatte bir
  courtmax.com.tr'den alınır. Başlıktaki "Fiyatlar: …" son alım zamanıdır.
  6 saatten eskiyse turuncu görünür.
- Sitede stokta olmayan ürün uygulamada görünmez.
- Hemen güncellemek için: GitHub'da depo → **Actions** → **Fiyat ve stok
  güncelle** → **Run workflow**.
- Kazıma bozuk sonuç verirse (boş kategori, ürün sayısında büyük düşüş)
  dosya güncellenmez; önceki fiyatlar kalır ve Actions'ta hata görünür.

## Geliştirme

Derleme adımı ve bağımlılık yok. Node 24 gerekir.

```bash
npm test          # birim testleri
npm run serve     # http://localhost:8790/
npm run scrape    # fiyatları yerelde çek (Chrome gerekir)
```

Tasarım: `docs/superpowers/specs/2026-12-10-courtmax-kasa-design.md`
