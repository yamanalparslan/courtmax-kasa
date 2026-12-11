# Ayakkabı numarası — tasarım

Tarih: 2026-12-11. Durum: kullanıcı davranışı onayladı ("tamam, böyle olsun").

## Amaç

Çalışan ayakkabıyı sepete eklerken numarasını seçer. Satılan numara satış
kaydında ve satış ayrıntısında görünür. Ürün listesinde de stoktaki numaralar
görünür; böylece sepete eklemeden müşteriye hangi numaraların olduğu
söylenebilir.

Kapsam dışı: numara başına stok sınırı, numara başına ciro raporu, ayakkabı
dışındaki ürünlerde seçenek (sitede başka ürünlerde numara yok).

## Sitedeki veri (2026-12-11 incelemesi)

- Kasadaki 17 ayakkabının (Tenis Ayakkabı + Padel Ayakkabı) her ürün sayfasının
  düz HTML'inde `var productDetailModel = {…}` var. Chrome gerekmez.
- `productDetailModel.productVariantData[]`: her numara bir kayıt.
  `ekSecenekTipiTanim` = `"Numara"`, `tanim` = numara (`"40"`, `"40.5"`),
  `stokAdedi` = adet, `aktif` ve `urunAktif` = satışta mı, `sira` = sitedeki
  sıra.
- Çoğu numara 0 adet; ayakkabı başına genelde 1–4 numara stokta, çoğu 1 adet.
  Bir sayfada aynı numara iki kez geçebiliyor (Nike Zoom Vapor 12: `40.5`).
- Sayfa başına 0,35–1,3 s; 17 sayfa bir güncellemeye yaklaşık 10 s ekler.

## Yaklaşımlar

1. **Seçilen:** kazıyıcı her güncellemede ayakkabıların ürün sayfalarını düz
   HTML olarak çeker, stoktaki numaraları `products.json`'a yazar; uygulama
   oradan okur.
2. Uygulama numaraları siteden canlı çeker: olmaz. Site başka kökenden gelen
   isteğe izin vermiyor (CORS) ve internetsiz çalışmaz.
3. Ürün sayfalarını Chrome ile çekmek: gereksiz. Veri düz HTML'de; Chrome yavaş
   ve kırılgan.

## Davranış (kullanıcı onayladı)

- **Ürün listesi:** ayakkabının adının altında "Numaralar: 40.5 · 45".
  Numara bilgisi yoksa bu satır yok.
- **`+`'ya dokununca** numara penceresi açılır: ürün adı, fiyatı, stoktaki her
  numara için büyük bir düğme, "Listede yok" alanı (elle numara) ve Vazgeç.
  Tek numara olsa da pencere açılır; numara her satışta bilerek seçilir.
- **"Listede yok":** veri iki saate kadar eski olabilir ya da o ayakkabının
  sayfası çekilememiş olabilir; satış durmasın. Numara bilgisi hiç yoksa
  pencerede yalnız bu alan olur.
- **Sepet:** satırda numara görünür. Aynı ayakkabının başka numarası ayrı satır;
  aynı numara tekrar eklenince adet 1 artar. Adet stokla sınırlanmaz (veri eski
  olabilir; diğer ürünlerde de sınır yok).
- **Satış:** numara satış kaydına ve satış ayrıntısına yazılır.
- **Eski kayıtlar:** numarasız sepet ve satışlar aynen çalışır; depolama sürümü
  değişmez.
- **Veri güncellemesi:** numaralar fiyatlarla birlikte iki saatte bir çekilir.
  Bir sayfa açılamazsa o ayakkabının önceki numaraları kalır. Numaralar
  alınamadı diye fiyat güncellemesi durmaz.

## Kararlarım (kullanıcıya bildirildi, düzeltebilir)

- `products.json`'da ayakkabıya isteğe bağlı `sizes: ["40.5", "45"]` alanı:
  yalnız stokta (adet > 0) ve satışta olan numaralar, sitedeki sırayla, tekrarsız.
  Adet saklanmaz (sınır yok, gerek yok).
- Numara sitedeki gibi yazılır: `40.5` (virgül değil). Elle yazılan `40,5`
  `40.5`'e çevrilir. Elle numara: 2 hane, isteğe bağlı `.5` (`^\d{2}([.,]5)?$`);
  aksi hata: "Numarayı yazın, ör. 42 ya da 42.5".
- Pencere açılması için ölçüt: ürün bir ayakkabı kategorisinde
  (`tenis-ayakkabi`, `padel-ayakkabi`). Arama sonucundaki ayakkabılar da aynı.
- Sepet satırının kimliği `<ürün kimliği>#<numara>`; satırda ayrıca `size`
  alanı. Ürün listesindeki sepet adedi rozeti ayakkabının tüm numaralarının
  toplamıdır.
- Uygulama kabuğu önbelleği `kasa-shell-v4`.

## Kurucuya kalan

Pencerenin görünümü mevcut onay penceresi ve kordaj formuyla aynı dilde; ghost
tap koruması (pencere kapanınca 400 ms) numara penceresine de uygulanır.
Kazıyıcıdaki ayrıştırma saf bir işlev olur ve küçük bir fixture ile test edilir.
