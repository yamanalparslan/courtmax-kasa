# CourtMax Kasa — Tasarım

Tarih: 10.12.2026
Durum: Onay bekliyor (adet kararı işlendi)

## 1. Amaç ve neden

CourtMax-Tenis Atölyesi mağazasında (Bostanlı) çalışanlar, müşteri alışveriş
yaptığında alınan ürünleri ve sepet toplamını elle hesaplamakta zorlanıyor.

Uygulama bu hesabı yapacak:

- Ürünler, courtmax.com.tr'deki güncel fiyatlarıyla ve kapak fotoğraflarıyla
  listelenir.
- Çalışan kategorilerden ürün seçip müşterinin sepetini oluşturur.
- Sepet toplamı kendiliğinden hesaplanır. İndirim tek dokunuşla uygulanır.
- Satış bitince sepet "Satıldı" olarak işaretlenir ve ciroya eklenir.

Uygulama bir web uygulamasıdır (PWA). GitHub Pages'te yayınlanır. Telefonda
Safari veya Chrome ile açılır ve "Ana Ekrana Ekle" ile kurulur. App Store veya
Play Store yoktur.

Başarı ölçütü: Çalışan, hesap makinesi kullanmadan, bir dakikadan kısa sürede
sepeti kurar ve indirimli toplamı müşteriye söyler.

## 2. Hedefler

1. **Ürün listesi:** Kategoriye göre listelenen ürünler. Her satırda kapak
   fotoğrafı, ürün adı, marka ve fiyat bulunur.
2. **Arama:** Ürün adında ve markada arama yapan bir kutu. *(Benim önerim:
   kullanıcı istemedi. Raket kategorilerinde 30–50 ürün olduğu için gerekli.)*
3. **Sepet:** Ürün ekleme ve çıkarma, ara toplam, indirim, indirimli toplam.
4. **İndirim:** Yok, %3, %5, %7, %10 seçenekleri. Aynı anda yalnız bir
   seçenek etkindir. İndirim sepet toplamına uygulanır ve toplam hemen
   güncellenir.
5. **Satıldı:** Sepet satıldı olarak kaydedilir, sonra yeni boş sepet açılır.
6. **Ciro:** Satılan sepetlerin listesi ve toplamları.
7. **Otomatik fiyat:** Fiyatlar her sabah courtmax.com.tr'den çekilir.

## 3. Kapsam dışı

- Ortak veritabanı ve birden fazla cihaz arasında eşitleme. *(Kullanıcı
  kararı: veriler tek cihazda tutulur.)*
- Ödeme alma, fiş veya fatura kesme.
- Uygulama içinde stok takibi (satınca stok düşme vb.). Stok bilgisi
  yalnız siteden gelir (bölüm 7.5).
- Kullanıcı hesabı, giriş, PIN.
- Elle fiyat girme veya listede olmayan ürün ekleme.
- Bu aşamada kordaj tarifeleri ve diğer kategoriler (bölüm 10).

## 4. Olmaması gerekenler

Bunlar olursa uygulama çalışsa bile başarısız sayılır:

- **Sessizce yanlış veya eski fiyat.** Ekranda fiyatların hangi tarihte
  çekildiği her zaman görünür. Fiyat çekme işi başarısız olursa önceki günün
  fiyatları kalır ve tarih eski tarih olarak görünür.
- **Stokta olmayan ürünün listede görünmesi.** Site stoğu ile mağaza
  stoğu aynıdır. Sitede stokta olmayan ürün uygulamada da görünmez.
  *(Kullanıcı kararı, 10.12.2026.)*
- **Boş uygulama.** Scraper bozuk veya eksik sonuç üretirse bu sonuç
  yayınlanmaz (bölüm 7.4).
- **Satış sırasında sepetin kaybolması.** Uygulama kapanırsa, telefon
  kilitlenirse veya sayfa yenilenirse açık sepet aynen geri gelir.
- **Telefonda yavaşlık.** Liste kaydırma ve sepete ekleme anında olur.

## 5. Kısıtlar

- **Yayın:** GitHub Pages, statik dosya. Sunucu yok.
- **Teknoloji:** Sade HTML, CSS ve JavaScript (ES modülleri). Framework yok,
  derleme adımı yok. Depodaki dosyalar olduğu gibi yayınlanır. *(Kullanıcı
  kararı, yaklaşım 1.)*
- **Veri saklama:** Sepet ve ciro yalnız cihazda saklanır (`localStorage`).
  Ciro kaybı kritik değildir. *(Kullanıcı: "ciro o kadar önemli değil".)*
- **Depo:** Yeni GitHub deposu, `yamanalparslan/courtmax-kasa`. *(Ad benim
  önerim.)* Ücretsiz GitHub hesabında Pages için depo herkese açık olmalıdır.
  Bu sorun değildir: depoda yalnız sitede zaten herkese açık olan ürün ve
  fiyat bilgisi bulunur. Satış verisi hiçbir zaman cihazdan çıkmaz.
- **Dil:** Arayüz Türkçe. Para birimi `Intl.NumberFormat("tr-TR")` ile
  biçimlenir, örnek: `13.299 ₺`.
- **Cihaz:** Mağazadaki tek telefon veya tablet. Hem iOS Safari hem Android
  Chrome desteklenir.

## 6. Ekranlar ve davranış

Alt kısımda üç sekme vardır: **Ürünler**, **Sepet**, **Ciro**. Sepet
sekmesinde ürün sayısı rozet olarak görünür.

### 6.1 Ürünler (ana ekran)

```
┌─────────────────────────────────────┐
│ CourtMax Kasa   Fiyatlar: 10.12 07:00│
│ [ Ara…                             ] │
│ Padel Raket│Padel Aksesuar│Padel Top│…│  ← yatay kayan sekmeler
├─────────────────────────────────────┤
│ [foto] Babolat Technical Viper 3.0  │
│        Babolat         20.999 ₺ [+] │
│ [foto] Wilson Premier 3lü Padel Top │
│        Wilson        800 ₺ (2)  [+] │  ← sepette 2 adet
│ …                                   │
├─────────────────────────────────────┤
│ Sepet: 4 adet · 17.800 ₺          ▸ │  ← sabit çubuk, dokununca Sepet
├─────────────────────────────────────┤
│  Ürünler  │  Sepet (4)  │   Ciro    │
└─────────────────────────────────────┘
```

- Kapak fotoğrafı her satırın solunda, yaklaşık 64 px kare.
- Arama kutusu doluysa bütün kategorilerde arar ve sonuçları tek listede
  gösterir.
- `[+]` her dokunuşta ürünü sepete 1 adet ekler. Ürün sepetteyse fiyatın
  yanında sepetteki adedi gösteren rozet görünür, örnek `(2)`. Ürün
  listesinde çıkarma yoktur; adet azaltma ve silme Sepet ekranındadır
  (bölüm 6.3).
- Eklemede kısa bir görsel onay olur (rozet ve sepet çubuğu güncellenir),
  çalışan dokunuşun alındığını görür. *(Benim kararım.)*
- Başlıktaki tarih, `products.json` dosyasındaki çekim zamanıdır. Bu tarih
  6 saatten eskiyse turuncu renkte gösterilir. *(Benim kararım: kazıma
  gün içinde iki saatte bir çalışır, bölüm 7.4.)*
- Uygulama her açılışta ve arka plandan öne geldiğinde `products.json`
  dosyasını yeniden ister. Böylece gün içinde tükenen ürün listeden düşer.
  *(Benim kararım.)*

### 6.2 Sepet

```
┌─────────────────────────────────────┐
│ Sepet                               │
├─────────────────────────────────────┤
│ [foto] Head Extreme Pro           ✕ │
│        15.500 ₺      [−] 1 [+]      │
│ [foto] Wilson Premier 3lü         ✕ │
│        800 ₺ × 2 = 1.600 ₺ [−] 2 [+]│
│ [foto] Babolat Pro Tour 2.0       ✕ │
│        700 ₺         [−] 1 [+]      │
├─────────────────────────────────────┤
│ Ara toplam               17.800 ₺   │
│ İndirim: (Yok) (%3) (%5) (%7) (%10) │
│ İndirim (%5)               −890 ₺   │
│ TOPLAM                   16.910 ₺   │  ← büyük yazı
├─────────────────────────────────────┤
│ [   Satıldı   ]   [ Sepeti boşalt ] │
└─────────────────────────────────────┘
```

- Sepet boşsa "Sepet boş" yazısı ve Ürünler sekmesine dönüş bağlantısı
  görünür. Satıldı düğmesi devre dışıdır.
- "Satıldı" tek dokunuşla onay penceresi açar: "16.910 ₺ satış kaydedilsin
  mi?" Onaydan sonra sepet ciroya eklenir ve yeni boş sepet açılır.
- "Sepeti boşalt" de onay ister.

### 6.3 Adet

Aynı üründen bir sepette birden fazla adet satılabilir. *(Kullanıcı kararı,
10.12.2026.)*

- Her ürün sepette tek satırdır. Tekrar eklemek o satırın adedini artırır.
- Sepet satırında `[−] adet [+]` bulunur. `[−]` 1'de durur ve devre dışı
  olur. Satırı silmek için `✕` kullanılır. Böylece yanlışlıkla `[−]`'ye
  basmak ürünü silmez. *(Benim kararım.)*
- Adet 1'den büyükse satırda `fiyat × adet = satır tutarı` yazar.
- Sabit sepet çubuğu ve Sepet sekmesi rozeti toplam adedi gösterir.
- Bir satırda en fazla 99 adet. *(Benim kararım.)*

### 6.4 Ciro

```
┌─────────────────────────────────────┐
│ Ciro                                │
│ Bugün     2 satış        29.160 ₺   │
│ Bu ay    14 satış       186.950 ₺   │
│ Toplam   14 satış       186.950 ₺   │
├─────────────────────────────────────┤
│ 10.12 15:42 · 4 adet · %5 · 16.910 ₺│ ▸
│ 10.12 11:05 · 1 adet · —  · 12.250 ₺│ ▸
│ …                                   │
└─────────────────────────────────────┘
```

- Satıra dokununca satışın ürünleri, fiyatları ve indirimi açılır.
- Açılan ayrıntıda "Satışı sil" düğmesi vardır, onay ister. Yanlış basılan
  satışları düzeltmek için gerekir. *(Benim kararım.)*
- Bugün ve bu ay, cihazın saatine göre hesaplanır.

## 7. Veri

### 7.1 Kategoriler ve kaynak sayfalar

Bu aşamada altı kategori vardır. Kaynak sayfalar courtmax.com.tr'dedir.

| Uygulamadaki kategori | Kaynak sayfa | Kural |
|---|---|---|
| Padel Raket | `/padel-tenis-raketi` | Sayfadaki bütün ürünler |
| Padel Top | `/padel` | Raket olmayan ve adı "top"/"topu" içeren ürünler |
| Padel Aksesuar | `/padel` | Raket ve top olmayan kalan ürünler |
| Tenis Raket | `/tenis-raketleri` | Sayfadaki bütün ürünler |
| Tenis Top | `/tenis-toplari` | Sayfadaki bütün ürünler |
| Tenis Aksesuar | `/tenis-aksesuarlari` | Sayfadaki bütün ürünler |

Gözlem (09.12.2026 kayıtları): `/padel` sayfası karışıktır. Raket, top ve
aksesuarı birlikte listeler. Bir ürünün `/padel-tenis-raketi` listesinde
olması, onu raket yapar. Aynı ürün iki kategoride görünebilir (örnek: Babolat
Pro Tour 2.0 overgrip hem `/padel` hem `/tenis-aksesuarlari` sayfasında). Bu
durumda ürün iki kategoride de listelenir, ama tek ürün kimliği taşır.

### 7.2 `data/products.json`

```json
{
  "fetchedAt": "2026-12-10T04:03:12Z",
  "categories": [
    { "id": "padel-raket", "name": "Padel Raket" },
    { "id": "padel-aksesuar", "name": "Padel Aksesuar" },
    { "id": "padel-top", "name": "Padel Top" },
    { "id": "tenis-raket", "name": "Tenis Raket" },
    { "id": "tenis-aksesuar", "name": "Tenis Aksesuar" },
    { "id": "tenis-top", "name": "Tenis Top" }
  ],
  "products": [
    {
      "id": "/head-extreme-pro-370-gr-padel-tenis-raketi",
      "name": "Head Extreme Pro 370 gr Padel Tenis Raketi",
      "brand": "Head",
      "price": 15500,
      "image": "https://…",
      "categories": ["padel-raket"]
    }
  ]
}
```

- `id`, ürünün sitedeki yoludur ve kalıcıdır.
- `price`, ürün kartında gösterilen **güncel satış fiyatıdır** (indirimli
  fiyat varsa o). Üstü çizili eski fiyat kullanılmaz.

### 7.3 Cihazdaki veri

- `kasa.cart`: açık sepet. Her kalemde ürünün eklendiği andaki ad, fiyat ve
  fotoğraf adresi kopya olarak saklanır. Sabah fiyat güncellenirse açık
  sepetteki fiyat değişmez.
- `kasa.sales`: satış listesi. Her satış: kimlik, zaman, kalemler (kopya),
  ara toplam, indirim yüzdesi, indirim tutarı, toplam.
- Her kalemde `qty` (adet) alanı bulunur.
- Veri biçiminde `version` alanı bulunur, ileride biçim değişirse dönüştürme
  yapılabilsin.

### 7.4 Scraper ve günlük güncelleme

- Node betiği, `scripts/scrape.mjs`. Önceki projedeki yöntemi kullanır
  (`~/projects/courtmax-padel/scripts/scrape-courtmax.mjs`):
  - Kategori sayfaları JavaScript ile kurulduğu için başsız Chrome ile
    render edilir (`--headless=new --dump-dom`).
  - Chrome 152+ DOM'u yazdıktan sonra kapanmadığı için sabit süre sonunda
    `SIGKILL` ile kapatılır.
  - Ürün listesi gelmezse süre artırılarak üç kez yeniden denenir.
  - Sayfalama `?sayfa=N` ile yürür. Yeni ürün gelmeyince durur.
- Ürün sayfalarına gidilmez. Ad, marka, fiyat ve fotoğraf, liste sayfasındaki
  ürün kartından (`productItem`) okunur. Kart ayrıştırma örneği:
  `~/projects/courtmax-yilbasi-reklam/tools/parse_list.py`.
  - Kayıtlı kartlarda: ad ve `href` ad kutusunda, fotoğraf `data-original`
    içinde, marka gizli `productMarka` kutusunda. Güncel fiyat
    `discountPriceSpan` içinde. Üstü çizili fiyat ayrı `oldPrice` /
    `regularPrice` işaretlemesinde, kullanılmaz.
  - Fotoğraflar `static.ticimax.cloud` adresinden gelir. Sunucu
    `access-control-allow-origin: *` döndürür ve Referer kontrolü yapmaz.
    Doğrudan bağlantı ve service worker önbelleği çalışır (10.12.2026'da
    kontrol edildi).
- GitHub'ın `ubuntu-latest` makinesi siteye erişebiliyor: `courtmax-padel`
  deposundaki `veri-guncelle.yml` aynı siteyi her gün bu makinede kazıyor.
- **Güvenlik kapısı:** Aşağıdakilerden biri olursa yeni dosya yazılmaz, iş
  hata verir ve dünkü `products.json` yayında kalır:
  - Herhangi bir kategori 0 ürün döndürürse.
  - Toplam ürün sayısı önceki dosyaya göre %50'den fazla düşerse.
  - Bir ürünün fiyatı okunamazsa veya 0 ise (o ürün atlanır, sayısı loga
    yazılır; atlanan oran %20'yi geçerse iş hata verir).
- GitHub Actions iş akışı gün içinde iki saatte bir çalışır: 07:30, 09:30,
  …, 21:30 TR (cron `30 4-18/2 * * *`, UTC). Elle de tetiklenebilir.
  Her başarılı koşu `data/products.json` dosyasını `main`'e commit eder,
  ürünler değişmese bile: `fetchedAt` son başarılı kontrolün zamanıdır ve
  başlıktaki tarih ile turuncu uyarı buna dayanır. Günde en fazla sekiz
  küçük commit olur. Pages bu push ile yeniden yayınlanır.
  *(Benim kararım: mağazada satılan son ürün siteden düşünce uygulamadan da
  en geç iki saat içinde düşsün.)*
- Saat, `courtmax-padel`'in 04:00 UTC kazımasıyla çakışmaz. Siteye aynı
  anda iki yük binmez.

### 7.5 Stok

- Kullanıcı kararı: site stoğu ile mağaza stoğu aynıdır. Sitede stokta
  olmayan ürün uygulamada görünmez.
- CourtMax, stoğu biten ürünü kategori listesinden çıkarır. Bu davranış
  `courtmax-padel` kazıyıcısında gözlendi ve orada belgelendi
  (`scripts/scrape-courtmax.mjs`, "Kategoriden düşmüş ama sayfası duran
  ürünler" yorumu). Kayıtlı liste sayfalarındaki "Tükendi" sözcükleri ürün
  kartlarında değil, sayfanın çeviri metinlerinde geçiyor.
- Bu yüzden liste sayfasından kazımak zaten yalnız stoktaki ürünleri verir.
  Ürün sayfalarına gitmeye gerek yoktur.
- Ek güvence: Bir ürün kartında tükendi işareti bulunursa ürün atlanır.
- `courtmax-padel` gibi eski kayıtları koruma mantığı **kurulmaz**. Listeden
  düşen ürün uygulamadan da düşer.

## 8. PWA ve çevrimdışı çalışma

- `manifest.webmanifest`: ad "CourtMax Kasa", `display: standalone`, ikonlar
  (192 ve 512 px), tema rengi.
- iOS için `apple-touch-icon` ve `apple-mobile-web-app-capable` etiketleri.
- Service worker:
  - Uygulama dosyaları: önce önbellek, arka planda güncelleme.
  - `products.json`: önce ağ, ağ yoksa önbellek.
  - Ürün fotoğrafları: CourtMax sunucusundan doğrudan yüklenir ve önbelleğe
    alınır. Fotoğraflar depoya indirilmez. *(Benim kararım.)*
- İnternet kesilse bile uygulama açılır, son fiyatlarla çalışır.

## 9. Hesap kuralları

- Ara toplam: her kalem için `fiyat × adet`, bunların toplamı.
- İndirim tutarı: `ara toplam × yüzde / 100`, **en yakın tam liraya
  yuvarlanır**. *(Benim kararım: sitedeki fiyatlar tam lira.)*
- Toplam: `ara toplam − indirim tutarı`.
- Sepete ürün eklenince, çıkarılınca veya adet değişince seçili indirim korunur ve tutar
  yeniden hesaplanır.

## 10. Sonraki aşamalar (bu tasarıma dahil değil)

- Kordaj tarifeleri. Kullanıcı bunların önceki projelerde kazındığını
  söyledi, ama projelerde kordaj tarifesi çeken bir kod bulunamadı. Yalnız
  `/kordaj` kategorisi (kordaj ürünleri) var. Kaynak, o aşamada kullanıcıya
  sorulacak.
- Diğer kategoriler (ayakkabı, çanta, giyim vb.). Bölüm 7.1'deki tabloya yeni
  satır eklemek yeterli olmalı.

## 11. Testler

- Kart ayrıştırıcı: kayıtlı HTML örnekleriyle birim testi (`node:test`,
  bağımlılık yok).
- Kategori kuralları: `/padel` sayfasındaki raket, top ve aksesuar ayrımı.
- Güvenlik kapısı: 0 ürün ve %50 düşüş durumları.
- Stok: `courtmax-padel/data/rackets.json` içinde `inStock: false` olan
  raketler, kazınan Padel Raket listesinde bulunmamalı (bir kerelik elle
  kontrol).
- Sepet ve indirim hesabı: yuvarlama, indirim değişimi, adet artırma ve azaltma, ürün çıkarma.
- Son kontrol: iPhone Safari'de ana ekrana ekleme, çevrimdışı açılış,
  uygulama kapatılıp açılınca sepetin geri gelmesi.

## 12. Yaklaşımlar

1. **Sade HTML ve JavaScript, derleme yok (seçildi).** Parça sayısı en az.
   Pages dosyaları olduğu gibi yayınlar. Büyüdükçe kod düzeni elle korunmalı.
2. **Vite, React ve TypeScript.** Büyük uygulamada düzen ve tip kontrolü
   sağlar. Derleme adımı ve bağımlılık bakımı getirir, üç ekran için fazla.
3. Elenenler: Next.js (sunucu tarafı gerekmiyor), App Store veya Play Store
   uygulaması (mağaza yayını istenmiyor), ortak veritabanı (Supabase, kullanıcı
   tek cihaz seçti).

Kullanıcı yaklaşım 1'i seçti (10.12.2026).

## 13. Uygulayıcıya bırakılanlar

- Dosya düzeni ve modüllere bölme.
- Görsel tasarım: büyük dokunma alanları, yüksek kontrast, tek elle kullanım.
  Renkler CourtMax kimliğine yakın olabilir.
- Kart ayrıştırmadaki seçiciler (sitenin güncel HTML'ine göre).
- Uygulama ikonu.
