# Kordaj — kısa tasarım

Tarih: 10.12.2026. Durum: kullanıcı onayladı.

## Amaç

Mağazada raket kordajı da satılıyor. Ücret ipe ve işe göre değiştiği için
siteden çekilmiyor; çalışan her seferinde tutarı kendisi yazıyor. Kordaj
satışı, ürünlerle aynı sepette, aynı "Satıldı" ve ciro akışında yer almalı.

Kordaj fiyat listesi (tarife) yok. Siteden kordaj ipi de çekilmiyor; çekilen
verilerde kordaj ipi ürünü yok.

## Kullanıcının kararları

- Ücreti çalışan girer.
- İndirim (%3, %5, %7, %10) yalnız ürünlere uygulanır. Kordaj her zaman tam
  fiyat. (Seçenek B; A bütün sepete uygulamaktı.)
- Tasarım aşağıdaki haliyle onaylandı.

## Yaklaşımlar

1. **Sepette ayrı türde satır (seçilen).** Kordaj, sepetin `items` listesinde
   `kind: "kordaj"` olan bir satır. Adet, çıkarma, kayıt ve satış akışı
   ürünlerle ortak; toplamda ürünler ve kordaj ayrı toplanır.
2. Ayrı bir kordaj listesi (`cart.kordaj`). Sepet, satış, kayıt ve görünüm
   kodunu ikiye böler; reddedildi.
3. Katalogda sahte bir "Kordaj" ürünü. Katalog iki saatte bir kazımayla
   yeniden yazılıyor ve fiyatı düzenlenemiyor; reddedildi.

## Tasarım

**Ürünler ekranı.** Kategori sekmelerinin sonunda her zaman bir "Kordaj"
sekmesi var; ürün listesi yüklenemese de görünür. Sekmede:

- Ücret: tam lira, 1 ile 99.999 arası. "450", "1.200", "1200 ₺" kabul; "12,5",
  "0", boş ve harf hata.
- Not: isteğe bağlı, en çok 60 karakter (örnek "RPM Blast 24 kg").
- "Sepete ekle". Her ekleme yeni bir satır açar; aynı iş iki raket içinse adet
  sepette `+` ile artırılır.

Arama yazılıyken kordaj formu görünmez; arama yalnız ürünleri bulur.

**Sepet ekranı.** Kordaj satırının fotoğrafı yok; yerinde raket teli deseni
olan bir kutu var. Adı "Kordaj", notu altında.

```
Wilson 3lü Padel Topu   750 ₺ × 2
Kordaj · RPM 24 kg      450 ₺ × 2
──────────────────────────────
Ürünler                 1.500 ₺
İndirim (%10)            −150 ₺
Kordaj                    900 ₺
Toplam                  2.250 ₺
```

- İndirim tutarı = yuvarla(ürün toplamı × yüzde / 100).
- Sepette kordaj yoksa ekran bugünkü gibi ("Ara toplam" satırı).
- Sepette yalnız kordaj varsa indirim seçenekleri gizli; indirim 0 sayılır.

**Satış ve ciro.** Satış kaydı kordaj satırını notuyla tutar ve
`kordajTotal` alanı ekler. Satış ayrıntısında "Kordaj · not" satırı ve
"Ürünler / Kordaj" ara toplamları görünür. Ciro toplamı kordajı içerir; ayrı
kordaj cirosu yok. Satış satırındaki adet kordaj adedini de sayar.

**Eski kayıtlar.** `kind` alanı olmayan satır üründür; `kordajTotal` olmayan
satış 0 kordaj demek. Kayıt sürümü (`version: 1`) değişmez.

**Yayın.** Uygulama kodu değiştiği için service worker kabuk önbelleği
`kasa-shell-v3` olur.

## Builder'a kalanlar

Form yerleşimi, hata metninin yeri, tel deseninin çizimi ve yeni CSS
uygulamanın mevcut tasarım diline (kort yeşili, top sarısı skor tablosu)
uyacak şekilde serbest.
