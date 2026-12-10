# CourtMax Kasa — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Amaç:** Mağaza çalışanının telefondan ürün seçip sepet toplamını ve indirimli
tutarı gördüğü, satışları ciro olarak tuttuğu, fiyatları courtmax.com.tr'den
iki saatte bir alan bir PWA.

**Mimari:** Derleme adımı olmayan statik site (HTML, CSS, ES modülleri).
`src/` altındaki saf modüller (sepet, satış, katalog, görünüm) hem tarayıcıda
hem `node:test` ile çalışır; DOM'a yalnız `src/app.js` dokunur. Node kazıyıcı
(`scripts/`) başsız Chrome ile liste sayfalarını render edip
`data/products.json` yazar; GitHub Actions iki saatte bir çalıştırır ve Pages'e
yayınlar.

**Teknoloji:** Sade JS (ES2022 modülleri), Node 24 (`node:test`), başsız
Chrome, GitHub Actions, GitHub Pages (Actions ile yayın), Service Worker.
**Bağımlılık yok** (`package.json`'da `dependencies`/`devDependencies` yok).

**Tasarım:** `docs/superpowers/specs/2026-12-10-courtmax-kasa-design.md`
(uygulayıcı planla birlikte bunu da okur).

## Genel Kısıtlar

- Bağımlılık yok; `npm install` gerektiren hiçbir şey eklenmez.
- `package.json`: `"type": "module"`, `"engines": { "node": ">=24" }`.
- Test komutu: `node --test "tests/**/*.test.mjs"` (`npm test`).
- Site `https://yamanalparslan.github.io/courtmax-kasa/` altında yayınlanır:
  HTML, CSS, JS, manifest ve service worker içindeki **bütün yollar göreli**
  (`./`, `data/products.json`), hiçbiri `/` ile başlamaz.
- `src/*.js` modülleri içe aktarıldığında DOM, `window`, `localStorage` veya
  `fetch`'e dokunmaz (Node testleri bunları yükler).
- Arayüz dili Türkçe. Para: `formatTL(13299) === "13.299 ₺"`.
- İndirim seçenekleri tam olarak `[0, 3, 5, 7, 10]`; indirim tutarı
  `Math.round(araToplam * yuzde / 100)`.
- Adet aralığı 1–99.
- `localStorage` anahtarları: `kasa.cart`, `kasa.sales`; ikisinde de
  `version: 1`.
- Fiyat tarihi 6 saatten eskiyse turuncu.
- Kazıma cron'u: `30 4-18/2 * * *` (UTC) + `workflow_dispatch`.
- Güvenlik kapısı: herhangi bir kategoride 0 ürün → hata; toplam ürün önceki
  dosyanın %50'sinin altına düşerse → hata; fiyatı okunamayan kart oranı
  %20'yi geçerse → hata. Hata durumunda `data/products.json` yazılmaz, süreç
  `exit 1`.
- Ürün fotoğrafları: listede `thumb` (`/UrunResimleri/thumb/…`, ~10 KB),
  yüklenmezse `image` (`/UrunResimleri/buyuk/…`). `<img>` etiketleri
  `crossorigin="anonymous"` taşır (sunucu `access-control-allow-origin: *`
  döndürür; böylece service worker opak yanıt saklamaz).
- Commit mesajları Conventional Commits, son satır:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Kod `main` dışında bir dalda yazılır (`ilk-surum`). `main`'e ve GitHub'a
  gönderme kullanıcı onayıyla, Görev 11'de.

## Gözden Geçirme Odağı

Tasarımın ima ettiği ama testlerin doğrudan sınamadığı, kullanıcıyı en çok
etkileyebilecek beş durum. Her birinin testi ilgili göreve eklendi.

1. **"Satıldı"ya iki kez hızlı dokunma:** tek satış kaydedilmeli. →
   Görev 6 `makeSale` boş sepette hata verir; Görev 9 onay işleyicisi boş
   sepette hiçbir şey yapmaz.
2. **İlk açılışta internet yok veya `products.json` bozuk:** boş beyaz ekran
   değil, "Ürün listesi yüklenemedi…" mesajı; açık sepet yine görünür. →
   Görev 7 `loadCatalog` testleri, Görev 9 mesajı.
3. **Ürün adında `&`, `'`, `"`, `<`:** adı doğru görünür, HTML bozulmaz. →
   Görev 2 (HTML varlıklarını çözme), Görev 8 (kaçışlama) testleri.
4. **Türkçe harfler aramada:** "kilif", "KILIF", "WİLSON" doğru ürünleri
   bulur. → Görev 1 `normalizeTr`, Görev 7 `searchProducts` testleri.
5. **Fotoğraf yüklenemezse:** `thumb` yoksa büyük fotoğraf, o da yoksa gri
   kutu; satır düzeni bozulmaz. → Görev 8 `data-fallback` ve
   `crossorigin` testi, Görev 9 hata işleyicisi.

---

## Dosya Yapısı

```
courtmax-kasa/
  index.html              uygulama kabuğu: başlık, 3 görünüm, sepet çubuğu, sekmeler, dialog
  app.css                 bütün stiller
  manifest.webmanifest    PWA tanımı
  sw.js                   service worker (kök kapsam için kökte)
  icons/                  icon.svg, icon-192.png, icon-512.png, apple-touch-icon.png
  data/products.json      kazıyıcı çıktısı (Actions günceller)
  src/
    text.js               formatTL, normalizeTr, escapeHtml
    cart.js               saf sepet mantığı
    sales.js              saf satış/ciro mantığı
    storage.js            localStorage okuma/yazma, sürüm ve bozuk veri koruması
    catalog.js            katalog yükleme, kategori filtresi, arama, tazelik
    views.js              saf HTML üreticileri (kaçışlanmış)
    app.js                durum, olaylar, DOM, service worker kaydı
  scripts/
    lib/parse.mjs         liste sayfası kart ayrıştırıcı
    lib/catalog.mjs       kategori kuralları, birleştirme, güvenlik kapısı
    scrape.mjs            CLI: Chrome render + sayfalama + yazma
  tests/
    fixtures/             kayıtlı CourtMax liste sayfaları
    *.test.mjs
  .github/workflows/
    scrape.yml            iki saatte bir kazı, commit, yayınla
    deploy.yml            Pages'e yayın (push, elle, scrape'ten çağrı)
  package.json
  README.md               Türkçe: telefona kurulum, elle güncelleme
```

---

### Görev 1: Proje iskeleti ve metin yardımcıları

**Dosyalar:**
- Oluştur: `package.json`, `.gitignore`, `src/text.js`
- Test: `tests/text.test.mjs`

**Arayüzler:**
- Üretir:
  - `formatTL(amount: number): string` — tam sayı ise kuruşsuz
    (`"13.299 ₺"`), değilse iki hane (`"1.249,90 ₺"`). Bölücü `Intl.NumberFormat("tr-TR")`.
  - `normalizeTr(s: string): string` — `toLocaleLowerCase("tr-TR")`, `ı`→`i`,
    NFD + birleşik işaretleri silme, boşlukları teke indirme, `trim`.
  - `escapeHtml(s: string): string` — `& < > " '` kaçışlanır.

- [ ] **Adım 1: `package.json` ve `.gitignore` yaz**

`package.json`: `name: "courtmax-kasa"`, `private: true`, `type: "module"`,
`engines.node: ">=24"`, scripts: `test` = `node --test "tests/**/*.test.mjs"`,
`scrape` = `node scripts/scrape.mjs`, `serve` = `python3 -m http.server 8790`.
`.gitignore`: `node_modules/`, `.DS_Store`.

- [ ] **Adım 2: Başarısız testi yaz** (`tests/text.test.mjs`)

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatTL, normalizeTr, escapeHtml } from "../src/text.js";

test("formatTL", () => {
  assert.equal(formatTL(13299), "13.299 ₺");
  assert.equal(formatTL(750), "750 ₺");
  assert.equal(formatTL(1249.9), "1.249,90 ₺");
  assert.equal(formatTL(0), "0 ₺");
});

test("normalizeTr Türkçe harfleri tek biçime indirir", () => {
  assert.equal(normalizeTr("WİLSON"), "wilson");
  assert.equal(normalizeTr("KILIF"), "kilif");
  assert.equal(normalizeTr("Raket Kılıfı"), "raket kilifi");
  assert.equal(normalizeTr("  3'lü   Tüp "), "3'lu tup");
});

test("escapeHtml", () => {
  assert.equal(escapeHtml(`<b>"A&B'</b>`), "&lt;b&gt;&quot;A&amp;B&#39;&lt;/b&gt;");
});
```

- [ ] **Adım 3: Testin başarısız olduğunu gör**

Çalıştır: `npm test` — Beklenen: FAIL, `Cannot find module '../src/text.js'`.

- [ ] **Adım 4: `src/text.js`'yi yaz.**

- [ ] **Adım 5: Testlerin geçtiğini gör** — `npm test`, Beklenen: 3 test PASS.

- [ ] **Adım 6: Commit** — `feat: add project skeleton and text helpers`

---

### Görev 2: Liste sayfası kart ayrıştırıcı

**Dosyalar:**
- Oluştur: `scripts/lib/parse.mjs`
- Kopyala: `~/projects/courtmax-yilbasi-reklam/raw/{padel,padel-tenis-raketi,tenis-cantalari}.html`
  → `tests/fixtures/` (değiştirmeden; içlerindeki "Tükendi" çeviri metinleri
  testin parçası)
- Test: `tests/parse.test.mjs`

**Arayüzler:**
- Tüketir: —
- Üretir:
  - `parsePrice(text: string): number | null` — `"₺13.299,00"`→`13299`,
    `"₺1.249,90"`→`1249.9`, sayı yoksa `null`.
  - `parseCards(html: string): { cards: Card[], skipped: { noPrice: number, soldOut: number }, total: number }`
  - `Card = { id, name, brand, price, image, thumb }` (hepsi string, `price` number)

Ayrıştırma kuralları (kayıtlı HTML'de doğrulandı):
- Kartlar `/<div class="productItem\s*">/` ile bölünür; kart metni
  `class="productIcon"`'a kadar.
- Kartta `class="productName detailUrl"` içinde `<a title="…" href='…'>` yoksa
  kart **yok sayılır** ve hiçbir sayaca girmez (sayfadaki Handlebars
  şablon blokları böyle).
- `total` = bağlantısı olan kart sayısı.
- `id` = `href`, küçük harf, `?`/`#` sonrası atılmış.
- `name` = `title` niteliği, HTML varlıkları çözülmüş (`&amp;`, `&#39;`,
  `&quot;`, `&lt;`, `&gt;`), boşluk teke indirilmiş.
- `brand` = gizli `class="productMarka"` kutusunun metni, yoksa `""`.
- `price` = `class="discountPriceSpan"` metni; `regularPriceSpan`
  kullanılmaz. `null` veya `0` → `skipped.noPrice++`, kart atlanır.
- Kart metni `/t[üu]kendi|stokta yok/i` içeriyorsa → `skipped.soldOut++`,
  kart atlanır.
- `image` = `data-original` (yoksa `src`); `thumb` = `image` içinde
  `/UrunResimleri/buyuk/` → `/UrunResimleri/thumb/`.
- Aynı sayfada aynı `id` ikinci kez gelirse atlanır.

- [ ] **Adım 1: Fixture'ları kopyala.**

- [ ] **Adım 2: Başarısız testi yaz** (`tests/parse.test.mjs`)

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCards, parsePrice } from "../scripts/lib/parse.mjs";

const fx = (n) => readFileSync(new URL(`./fixtures/${n}`, import.meta.url), "utf8");

test("parsePrice", () => {
  assert.equal(parsePrice("₺13.299,00"), 13299);
  assert.equal(parsePrice(" ₺1.249,90 "), 1249.9);
  assert.equal(parsePrice("₺"), null);
});

test("padel sayfası: 27 kart, şablonlar ve çeviri metinleri atlatmaz", () => {
  const { cards, skipped, total } = parseCards(fx("padel.html"));
  assert.equal(cards.length, 27);
  assert.equal(total, 27);
  assert.deepEqual(skipped, { noPrice: 0, soldOut: 0 });
  assert.deepEqual(cards[0], {
    id: "/wilson-3lu-padel-topu",
    name: "Wilson 3lü Padel Topu",
    brand: "Wilson",
    price: 750,
    image: "https://static.ticimax.cloud/34293/Uploads/UrunResimleri/buyuk/padel-topu-wilson-3lu-padel-topu-bb5-0a.jpg",
    thumb: "https://static.ticimax.cloud/34293/Uploads/UrunResimleri/thumb/padel-topu-wilson-3lu-padel-topu-bb5-0a.jpg",
  });
});

test("indirimli fiyat alınır, üstü çizili fiyat alınmaz", () => {
  const { cards } = parseCards(fx("tenis-cantalari.html"));
  assert.equal(cards.find((c) => c.id === "/courtmax-siyah-tenis-raket-kilifi").price, 499);
});

const card = (inner) => `<div class="productItem "><div class="productMarka" style="display: none;">Head</div>
<div class="productName detailUrl" data-id="1"><a title="Head &amp; Co &#39;X&#39;" href='/head-x?renk=1'>x</a></div>
${inner}<div class="productIcon"></div>`;

test("tükenmiş kart ve fiyatsız kart atlanır, sayılır", () => {
  const html =
    card(`<span class="discountPriceSpan"> ₺100,00 </span><div class="tukendiIcon">Tükendi</div>`) +
    card(`<span class="discountPriceSpan"> ₺0,00 </span>`) +
    card(`<span class="discountPriceSpan"> ₺100,00 </span>`);
  const r = parseCards(html);
  assert.deepEqual(r.skipped, { noPrice: 1, soldOut: 1 });
  assert.equal(r.total, 3);
  assert.equal(r.cards.length, 1); // aynı id üçüncü kartta: ilk geçerli kart o
  assert.equal(r.cards[0].id, "/head-x");
  assert.equal(r.cards[0].name, "Head & Co 'X'");
});
```

- [ ] **Adım 3: Testin başarısız olduğunu gör** — `npm test`, Beklenen: FAIL
  (modül yok).

- [ ] **Adım 4: `parsePrice` ve `parseCards`'ı yaz.** Regex ile; DOM
  kütüphanesi yok. Örnek mantık: `~/projects/courtmax-yilbasi-reklam/tools/parse_list.py`.

- [ ] **Adım 5: Testlerin geçtiğini gör** — `npm test`, Beklenen: PASS.

- [ ] **Adım 6: Commit** — `feat(scraper): parse CourtMax listing cards`

---

### Görev 3: Kategori kuralları, birleştirme ve güvenlik kapısı

**Dosyalar:**
- Oluştur: `scripts/lib/catalog.mjs`
- Test: `tests/catalog-build.test.mjs`

**Arayüzler:**
- Tüketir: `Card` (Görev 2), `normalizeTr` (Görev 1).
- Üretir:
  - `CATEGORIES` — sıra ve adlar aynen:
    `padel-raket` "Padel Raket", `padel-aksesuar` "Padel Aksesuar",
    `padel-top` "Padel Top", `tenis-raket` "Tenis Raket",
    `tenis-aksesuar` "Tenis Aksesuar", `tenis-top` "Tenis Top".
  - `SOURCES` — `[{ path: "/padel-tenis-raketi" }, { path: "/padel" }, { path: "/tenis-raketleri" }, { path: "/tenis-toplari" }, { path: "/tenis-aksesuarlari" }]`
  - `isBallName(name: string): boolean` — `normalizeTr(name)` üzerinde
    `/\btop(u|lari)?\b/`.
  - `buildCatalog(pages: Record<string, Card[]>, fetchedAt: string): Catalog`
  - `Catalog = { fetchedAt, categories: CATEGORIES, products: Product[] }`,
    `Product = Card & { categories: string[] }`
  - `checkGate(prev: Catalog | null, next: Catalog, counts: { noPrice: number, total: number }): { ok: boolean, reasons: string[] }`

Kurallar:
- `/padel-tenis-raketi` → `padel-raket`; `/tenis-raketleri` → `tenis-raket`;
  `/tenis-toplari` → `tenis-top`; `/tenis-aksesuarlari` → `tenis-aksesuar`.
- `/padel`: id `/padel-tenis-raketi` listesindeyse bu sayfadan kategori
  eklenmez; değilse `isBallName` → `padel-top`, aksi hâlde `padel-aksesuar`.
- Ürünler `id` ile birleştirilir; ilk görülen alanlar kalır, `categories`
  ilk görülme sırasıyla birleşir. Ürün sırası ilk görülme sırasıdır.
- Kapı nedenleri (metin aynen): `"<Kategori adı>: 0 ürün"`,
  `"Ürün sayısı yarıdan fazla düştü: <önceki> → <yeni>"`,
  `"Fiyatı okunamayan kart oranı %<oran>"`. Önceki katalog yoksa düşüş
  kontrolü atlanır. Sınırlar: `next < prev * 0.5` hata, `noPrice / total > 0.2` hata.

- [ ] **Adım 1: Başarısız testi yaz** (`tests/catalog-build.test.mjs`)

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCards } from "../scripts/lib/parse.mjs";
import { buildCatalog, checkGate, isBallName, CATEGORIES } from "../scripts/lib/catalog.mjs";

const fx = (n) => parseCards(readFileSync(new URL(`./fixtures/${n}`, import.meta.url), "utf8")).cards;
const inCat = (cat, id) => cat.products.filter((p) => p.categories.includes(id));

test("isBallName", () => {
  assert.ok(isBallName("Babolat Court 3lü Padel Top"));
  assert.ok(isBallName("Wilson 3lü Padel Topu"));
  assert.ok(!isBallName("Babolat Cover Siyah Padel Raket Kılıfı"));
  assert.ok(!isBallName("Laptop Çantası"));
});

test("/padel karışık sayfası raket, top ve aksesuara ayrılır", () => {
  const cat = buildCatalog(
    { "/padel-tenis-raketi": fx("padel-tenis-raketi.html"), "/padel": fx("padel.html") },
    "2026-12-10T04:30:00Z",
  );
  assert.equal(inCat(cat, "padel-raket").length, 27);
  assert.deepEqual(inCat(cat, "padel-top").map((p) => p.name), [
    "Wilson 3lü Padel Topu", "Babolat Court 3lü Padel Top", "Babolat Ace Padel 3lü Padel Top",
    "Wilson Premier Padel 3lü Padel Top", "Head Padel ProS+ 3lü Padel Top",
  ]);
  assert.equal(inCat(cat, "padel-aksesuar").length, 10);
  assert.equal(cat.fetchedAt, "2026-12-10T04:30:00Z");
  assert.deepEqual(cat.categories, CATEGORIES);
});

test("iki sayfadaki aynı ürün tek kayıt, iki kategori", () => {
  const p = { id: "/grip", name: "Babolat Pro Tour 2.0 Overgrip 3lü", brand: "Babolat", price: 700, image: "i", thumb: "t" };
  const cat = buildCatalog({ "/padel": [p], "/tenis-aksesuarlari": [{ ...p, price: 999 }] }, "x");
  assert.equal(cat.products.length, 1);
  assert.deepEqual(cat.products[0].categories, ["padel-aksesuar", "tenis-aksesuar"]);
  assert.equal(cat.products[0].price, 700);
});

const fake = (n) => ({
  fetchedAt: "x", categories: CATEGORIES,
  products: Array.from({ length: n }, (_, i) => ({ id: `/p${i}`, categories: [CATEGORIES[i % 6].id] })),
});

test("güvenlik kapısı", () => {
  assert.deepEqual(checkGate(null, fake(12), { noPrice: 0, total: 12 }), { ok: true, reasons: [] });
  const empty = { ...fake(12), products: fake(12).products.filter((p) => p.categories[0] !== "padel-top") };
  assert.deepEqual(checkGate(null, empty, { noPrice: 0, total: 10 }).reasons, ["Padel Top: 0 ürün"]);
  assert.equal(checkGate(fake(100), fake(50), { noPrice: 0, total: 50 }).ok, true);
  assert.deepEqual(checkGate(fake(100), fake(49), { noPrice: 0, total: 49 }).reasons,
    ["Ürün sayısı yarıdan fazla düştü: 100 → 49"]);
  assert.equal(checkGate(null, fake(12), { noPrice: 20, total: 100 }).ok, true);
  assert.deepEqual(checkGate(null, fake(12), { noPrice: 21, total: 100 }).reasons,
    ["Fiyatı okunamayan kart oranı %21"]);
});
```

- [ ] **Adım 2: Testin başarısız olduğunu gör** — `npm test`, FAIL.
- [ ] **Adım 3: `scripts/lib/catalog.mjs`'yi yaz.**
- [ ] **Adım 4: Testlerin geçtiğini gör** — `npm test`, PASS.
- [ ] **Adım 5: Commit** — `feat(scraper): categorise products and gate bad scrapes`

---

### Görev 4: Kazıyıcı CLI ve GitHub Actions iş akışları

**Dosyalar:**
- Oluştur: `scripts/scrape.mjs`, `.github/workflows/scrape.yml`,
  `.github/workflows/deploy.yml`, `data/products.json` (ilk gerçek kazıma)

**Arayüzler:**
- Tüketir: `parseCards` (Görev 2); `SOURCES`, `buildCatalog`, `checkGate` (Görev 3).
- Üretir: `data/products.json` (tasarım 7.2 biçimi; `Product` alanları
  `id, name, brand, price, image, thumb, categories`), 2 boşluk girinti,
  sonda yeni satır.

- [ ] **Adım 1: `scripts/scrape.mjs`'yi yaz**

  - `browserPath`, `renderDom` ve `renderCategoryPage` işlevlerini
    `~/projects/courtmax-padel/scripts/scrape-courtmax.mjs`'ten **olduğu gibi**
    al (15 sn zaman aşımı + `SIGKILL`, 3 deneme 15/30/45 sn, işaretçi
    `productName detailUrl`). Tek değişiklik: profil dizini
    `path.join(tmpdir(), "kasa-scrape", label)`.
  - Her `SOURCES` yolu için sayfa 1..12: `https://www.courtmax.com.tr<path>`,
    2. sayfadan itibaren `?sayfa=N`. Her sayfa `parseCards`; yeni `id`
    gelmeyince dur. Sayfa başına `noPrice`, `soldOut`, `total` toplanır.
  - `buildCatalog(pages, new Date().toISOString())`; varsa eski
    `data/products.json` okunur → `checkGate`.
  - Kapı geçmezse: nedenleri `console.error` ile yaz, dosyaya dokunma,
    `process.exit(1)`.
  - Geçerse: `data/products.json.tmp`'ye yaz, `rename` ile değiştir; kategori
    başına ürün sayısını ve atlanan sayıları yaz.

- [ ] **Adım 2: Yerelde gerçek kazımayı çalıştır**

Çalıştır: `npm run scrape`
Beklenen: 0 çıkış kodu; altı kategorinin her birinde en az 1 ürün;
`data/products.json` oluştu. Süre birkaç dakika.

- [ ] **Adım 3: Stok çapraz kontrolü (bir kerelik)**

```bash
node -e '
const k=require("./data/products.json"), r=require(process.env.HOME+"/projects/courtmax-padel/data/rackets.json").rackets;
const ids=new Set(k.products.filter(p=>p.categories.includes("padel-raket")).map(p=>p.id));
console.log(r.filter(x=>x.inStock===false&&ids.has(x.buyPath.toLowerCase())).map(x=>x.buyPath));'
```

Beklenen: `[]`. Boş değilse listedeki her ürünün sayfasındaki JSON-LD
`offers.availability` değerine bak: `InStock` ise ürün o günden beri stoğa
girmiştir (sorun yok); `OutOfStock` ise tasarım 7.5 varsayımı yanlıştır —
dur ve kullanıcıya bildir.

- [ ] **Adım 4: `.github/workflows/deploy.yml`'ı yaz**

  - `on`: `push` (`main`), `workflow_dispatch`, `workflow_call`.
  - `permissions`: `contents: read`, `pages: write`, `id-token: write`.
  - `concurrency`: `group: pages`, `cancel-in-progress: false`.
  - Tek iş, `environment: github-pages`: `actions/checkout@v4` **`ref: main`**
    (scrape'ten çağrıldığında az önce itilen commit'i alsın),
    `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`
    (`path: .`), `actions/deploy-pages@v4`. Daha yeni ana sürüm varsa
    (`gh api repos/actions/deploy-pages/releases/latest`) onu kullan.

- [ ] **Adım 5: `.github/workflows/scrape.yml`'ı yaz**

  - `name: Fiyat ve stok güncelle`; `on`: `schedule` cron `30 4-18/2 * * *`,
    `workflow_dispatch`.
  - `permissions`: `contents: write`, `pages: write`, `id-token: write`.
  - `concurrency`: `group: kasa-scrape`, `cancel-in-progress: false`.
  - İş `scrape` (`ubuntu-latest`, `timeout-minutes: 20`): checkout,
    `actions/setup-node@v4` (`node-version: 24`), `npm test`,
    `node scripts/scrape.mjs` (`env: BROWSER_PATH: /usr/bin/google-chrome`),
    sonra `github-actions[bot]` kimliğiyle
    `git add data/products.json && git commit -m "chore(veri): fiyat ve stok — <N> ürün"`
    ve `courtmax-padel/.github/workflows/veri-guncelle.yml`'daki gibi 3
    denemeli `git push origin HEAD:main` / `git pull --rebase`.
  - İş `deploy`: `needs: scrape`, `uses: ./.github/workflows/deploy.yml`.
    (`GITHUB_TOKEN` ile yapılan push `deploy.yml`'ın `push` tetikleyicisini
    çalıştırmaz; yayını bu çağrı yapar.)

- [ ] **Adım 6: İş akışlarının sözdizimini kontrol et**

Çalıştır: `ruby -ryaml -e 'ARGV.each{|f| YAML.load_file(f); puts "ok #{f}"}' .github/workflows/*.yml`
Beklenen: iki dosya için `ok`. (Gerçek koşu Görev 11'de.)

- [ ] **Adım 7: Commit** — `feat(scraper): scrape CLI, scheduled update and Pages deploy`
  (`data/products.json` dahil).

---

### Görev 5: Sepet mantığı

**Dosyalar:**
- Oluştur: `src/cart.js`
- Test: `tests/cart.test.mjs`

**Arayüzler:**
- Tüketir: `Product` (Görev 3 biçimi).
- Üretir (hepsi saf, girdiyi değiştirmez, yeni nesne döndürür):
  - `DISCOUNTS = [0, 3, 5, 7, 10]`, `MAX_QTY = 99`
  - `emptyCart(): Cart` → `{ version: 1, discountPct: 0, items: [] }`
  - `Item = { id, name, brand, price, image, thumb, qty }`
  - `addProduct(cart: Cart, product: Product): Cart` — varsa `qty + 1`
    (99'da durur), yoksa sona `qty: 1` ile ekler (ad, fiyat, fotoğraf kopyası).
  - `setQty(cart, id: string, qty: number): Cart` — 1..99'a sıkıştırır;
    bilinmeyen id → değişmez.
  - `removeItem(cart, id: string): Cart`
  - `setDiscount(cart, pct: number): Cart` — `DISCOUNTS` dışı → `RangeError`.
  - `qtyOf(cart, id: string): number` — yoksa 0.
  - `cartTotals(cart): { count, subtotal, discountPct, discountAmount, total }`

- [ ] **Adım 1: Başarısız testi yaz** (`tests/cart.test.mjs`)

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyCart, addProduct, setQty, removeItem, setDiscount, qtyOf, cartTotals } from "../src/cart.js";

const P = (id, price) => ({ id, name: id, brand: "B", price, image: "i", thumb: "t", categories: [] });
const head = P("/head", 15500), ball = P("/ball", 800), grip = P("/grip", 700);

test("tasarım örneği: 17.800 ara toplam, %5 → 890, toplam 16.910", () => {
  let c = emptyCart();
  c = addProduct(c, head); c = addProduct(c, ball); c = addProduct(c, ball); c = addProduct(c, grip);
  c = setDiscount(c, 5);
  assert.equal(c.items.length, 3);
  assert.equal(qtyOf(c, "/ball"), 2);
  assert.deepEqual(cartTotals(c), { count: 4, subtotal: 17800, discountPct: 5, discountAmount: 890, total: 16910 });
});

test("indirim tam liraya yuvarlanır", () => {
  const c = setDiscount(addProduct(emptyCart(), P("/r", 13299)), 3);
  assert.equal(cartTotals(c).discountAmount, 399);
  assert.equal(cartTotals(c).total, 12900);
});

test("adet 1..99 aralığında kalır, ürün değişince indirim korunur", () => {
  let c = setDiscount(addProduct(emptyCart(), ball), 10);
  assert.equal(qtyOf(setQty(c, "/ball", 0), "/ball"), 1);
  c = setQty(c, "/ball", 99);
  assert.equal(qtyOf(addProduct(c, ball), "/ball"), 99);
  c = removeItem(addProduct(c, grip), "/grip");
  assert.equal(cartTotals(c).discountPct, 10);
});

test("geçersiz indirim reddedilir, girdi değişmez", () => {
  const c = emptyCart();
  assert.throws(() => setDiscount(c, 4), RangeError);
  addProduct(c, head);
  assert.equal(c.items.length, 0);
});
```

- [ ] **Adım 2: Başarısızlığı gör** — `npm test`, FAIL.
- [ ] **Adım 3: `src/cart.js`'yi yaz.**
- [ ] **Adım 4: Geçtiğini gör** — `npm test`, PASS.
- [ ] **Adım 5: Commit** — `feat: cart with quantity and discount`

---

### Görev 6: Satış, ciro ve cihazda saklama

**Dosyalar:**
- Oluştur: `src/sales.js`, `src/storage.js`
- Test: `tests/sales.test.mjs`, `tests/storage.test.mjs`

**Arayüzler:**
- Tüketir: `Cart`, `cartTotals`, `emptyCart` (Görev 5).
- Üretir:
  - `makeSale(cart: Cart, now: Date, id: string): Sale` — boş sepette
    `Error("Sepet boş")`. `Sale = { id, at: now.toISOString(), items (kopya), count, subtotal, discountPct, discountAmount, total }`.
  - `emptySales(): { version: 1, sales: [] }`
  - `addSale(state, sale)` (en yeni başta), `removeSale(state, id)`
  - `summarize(state, now: Date): { today: {count, total}, month: {count, total}, all: {count, total} }`
    — `count` satış sayısı; gün ve ay **cihazın yerel saatiyle**
    (`getFullYear/getMonth/getDate`).
  - `storage.js`: `CART_KEY = "kasa.cart"`, `SALES_KEY = "kasa.sales"`;
    `loadCart(store): Cart`, `saveCart(store, cart): boolean`,
    `loadSales(store)`, `saveSales(store, state): boolean`. `store`,
    `getItem/setItem` olan herhangi bir nesne. Yok, bozuk JSON, `version !== 1`
    veya `items`/`sales` dizi değilse boş durum döner. `save*` hata
    (kota) yakalar, `false` döner.

- [ ] **Adım 1: Başarısız testleri yaz**

`tests/sales.test.mjs`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyCart, addProduct, setDiscount } from "../src/cart.js";
import { makeSale, emptySales, addSale, removeSale, summarize } from "../src/sales.js";

const P = (id, price) => ({ id, name: id, brand: "B", price, image: "i", thumb: "t", categories: [] });
const cart = setDiscount(addProduct(addProduct(emptyCart(), P("/a", 1000)), P("/a", 1000)), 5);

test("satış sepetin kopyasını ve tutarlarını tutar", () => {
  const s = makeSale(cart, new Date(2026, 11, 10, 15, 42), "s1");
  assert.equal(s.total, 1900);
  assert.equal(s.count, 2);
  assert.equal(s.discountPct, 5);
  assert.notEqual(s.items, cart.items);
});

test("boş sepet satılamaz (çift dokunma koruması)", () => {
  assert.throws(() => makeSale(emptyCart(), new Date(), "x"), /Sepet boş/);
});

test("bugün / bu ay / toplam yerel saatle; gece yarısı ve ay sınırı", () => {
  let st = emptySales();
  st = addSale(st, makeSale(cart, new Date(2026, 10, 30, 12, 0), "kasim"));
  st = addSale(st, makeSale(cart, new Date(2026, 11, 9, 23, 59), "dun"));
  st = addSale(st, makeSale(cart, new Date(2026, 11, 10, 0, 1), "bugun"));
  const sum = summarize(st, new Date(2026, 11, 10, 0, 5));
  assert.deepEqual(sum, {
    today: { count: 1, total: 1900 }, month: { count: 2, total: 3800 }, all: { count: 3, total: 5700 },
  });
  assert.equal(st.sales[0].id, "bugun");
  assert.equal(removeSale(st, "dun").sales.length, 2);
});
```

`tests/storage.test.mjs`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCart, saveCart, loadSales, CART_KEY, SALES_KEY } from "../src/storage.js";
import { emptyCart } from "../src/cart.js";

const mem = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

test("kaydet / yükle", () => {
  const s = mem(); const c = { ...emptyCart(), discountPct: 7 };
  assert.equal(saveCart(s, c), true);
  assert.deepEqual(loadCart(s), c);
});

test("bozuk veya eski sürüm veri boş duruma döner, çökmez", () => {
  assert.deepEqual(loadCart(mem({ [CART_KEY]: "{bozuk" })), emptyCart());
  assert.deepEqual(loadCart(mem({ [CART_KEY]: '{"version":2,"items":[]}' })), emptyCart());
  assert.deepEqual(loadSales(mem({ [SALES_KEY]: '{"version":1,"sales":5}' })), { version: 1, sales: [] });
});

test("kota hatası false döner", () => {
  const s = { getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } };
  assert.equal(saveCart(s, emptyCart()), false);
});
```

- [ ] **Adım 2: Başarısızlığı gör** — `npm test`, FAIL.
- [ ] **Adım 3: `src/sales.js` ve `src/storage.js`'yi yaz.**
- [ ] **Adım 4: Geçtiğini gör** — `npm test`, PASS.
- [ ] **Adım 5: Commit** — `feat: sales, revenue summary and local storage`

---

### Görev 7: İstemci katalog modülü

**Dosyalar:**
- Oluştur: `src/catalog.js`
- Test: `tests/catalog-client.test.mjs`

**Arayüzler:**
- Tüketir: `Catalog`/`Product` (Görev 3), `normalizeTr` (Görev 1).
- Üretir:
  - `loadCatalog(fetchFn = globalThis.fetch): Promise<{ ok: true, catalog } | { ok: false }>`
    — `fetchFn("data/products.json", { cache: "no-cache" })`; ağ hatası,
    2xx dışı, bozuk JSON veya `products` dizi değilse `{ ok: false }`.
  - `productsIn(catalog, categoryId): Product[]` (dosya sırası)
  - `searchProducts(catalog, query): Product[]` — sorgu `normalizeTr` ile
    boşluktan bölünür; her parça `normalizeTr(name + " " + brand)` içinde
    geçmeli (VE). Boş sorgu → `[]`.
  - `isStale(fetchedAt: string, now: Date, hours = 6): boolean` — fark
    kesin olarak `hours`'tan büyükse `true`.
  - `formatFetched(fetchedAt: string): string` — yerel saatle `"GG.AA SS:DD"`.

- [ ] **Adım 1: Başarısız testi yaz** (`tests/catalog-client.test.mjs`)

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCatalog, productsIn, searchProducts, isStale, formatFetched } from "../src/catalog.js";

const cat = { fetchedAt: "x", categories: [], products: [
  { id: "/a", name: "Wilson 3lü Padel Topu", brand: "Wilson", categories: ["padel-top"] },
  { id: "/b", name: "Babolat Cover Siyah Padel Raket Kılıfı", brand: "Babolat", categories: ["padel-aksesuar"] },
  { id: "/c", name: "Babolat Pure Drive Tenis Raketi", brand: "Babolat", categories: ["tenis-raket", "padel-aksesuar"] },
]};

test("kategori filtresi dosya sırasını korur", () => {
  assert.deepEqual(productsIn(cat, "padel-aksesuar").map((p) => p.id), ["/b", "/c"]);
});

test("arama: Türkçe harf ve büyük harf duyarsız, kelimeler VE", () => {
  assert.deepEqual(searchProducts(cat, "kilif").map((p) => p.id), ["/b"]);
  assert.deepEqual(searchProducts(cat, "KILIF").map((p) => p.id), ["/b"]);
  assert.deepEqual(searchProducts(cat, "WİLSON top").map((p) => p.id), ["/a"]);
  assert.deepEqual(searchProducts(cat, "babolat pure").map((p) => p.id), ["/c"]);
  assert.deepEqual(searchProducts(cat, "   "), []);
});

test("tazelik sınırı 6 saat", () => {
  const t = new Date(2026, 11, 10, 7, 30);
  assert.equal(isStale(t.toISOString(), new Date(2026, 11, 10, 13, 30)), false);
  assert.equal(isStale(t.toISOString(), new Date(2026, 11, 10, 13, 31)), true);
  assert.equal(formatFetched(t.toISOString()), "10.12 07:30");
});

test("loadCatalog hata durumlarında ok:false döner", async () => {
  const res = (status, body) => async () => ({ ok: status < 300, status, json: async () => JSON.parse(body) });
  assert.deepEqual(await loadCatalog(res(500, "{}")), { ok: false });
  assert.deepEqual(await loadCatalog(res(200, "{bozuk")), { ok: false });
  assert.deepEqual(await loadCatalog(res(200, '{"products":5}')), { ok: false });
  assert.deepEqual(await loadCatalog(async () => { throw new TypeError("offline"); }), { ok: false });
  const ok = await loadCatalog(res(200, JSON.stringify(cat)));
  assert.equal(ok.ok, true);
  assert.equal(ok.catalog.products.length, 3);
});
```

- [ ] **Adım 2: Başarısızlığı gör** — `npm test`, FAIL.
- [ ] **Adım 3: `src/catalog.js`'yi yaz.**
- [ ] **Adım 4: Geçtiğini gör** — `npm test`, PASS.
- [ ] **Adım 5: Commit** — `feat: client catalog, search and freshness`

---

### Görev 8: Görünüm üreticileri

**Dosyalar:**
- Oluştur: `src/views.js`
- Test: `tests/views.test.mjs`

**Arayüzler:**
- Tüketir: `formatTL`, `escapeHtml` (Görev 1); `Item`, `cartTotals` çıktısı,
  `DISCOUNTS`, `MAX_QTY` (Görev 5); `Sale`, `summarize` çıktısı (Görev 6);
  `formatFetched` (Görev 7).
- Üretir (saf, string döndürür; bütün veri metni `escapeHtml`'den geçer):
  - `productRowHtml(product, qty: number)` — `<img>`: `src` = `thumb`,
    `data-fallback` = `image`, `crossorigin="anonymous"`, `loading="lazy"`,
    `alt=""`; ad, marka, fiyat; `qty > 0` ise `(qty)` rozeti; düğme
    `data-action="add" data-id="<id>"`.
  - `cartRowHtml(item)` — `✕` (`data-action="remove"`), `[−]`
    (`data-action="dec"`, `qty === 1` iken `disabled`), `[+]`
    (`data-action="inc"`, `qty === MAX_QTY` iken `disabled`); `qty > 1` ise
    `"800 ₺ × 2 = 1.600 ₺"` metni.
  - `totalsHtml(totals)` — ara toplam, beş indirim düğmesi
    (`data-action="discount" data-pct="<n>"`, seçili olan
    `aria-pressed="true"`, etiketler `Yok`, `%3`, `%5`, `%7`, `%10`), indirim
    satırı (yalnız `discountPct > 0` iken, `"−890 ₺"`), `TOPLAM`.
  - `summaryHtml(summary)` — "Bugün", "Bu ay", "Toplam" satırları.
  - `saleRowHtml(sale)` — metin `"10.12 15:42 · 4 adet · %5 · 16.910 ₺"`;
    indirim yoksa `"—"`; `data-action="sale" data-id="<id>"`.
  - `saleDetailHtml(sale)` — kalemler, indirim, toplam, `"Satışı sil"`
    düğmesi (`data-action="delete-sale"`).

- [ ] **Adım 1: Başarısız testi yaz** (`tests/views.test.mjs`)

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { productRowHtml, cartRowHtml, totalsHtml, saleRowHtml } from "../src/views.js";

const p = { id: "/x", name: `Head <b>"A&B'</b>`, brand: "Head", price: 800,
  image: "https://h/buyuk/x.jpg", thumb: "https://h/thumb/x.jpg", categories: [] };

test("ürün satırı: kaçışlama, fotoğraf yedeği, CORS, rozet", () => {
  const h = productRowHtml(p, 0);
  assert.ok(h.includes("Head &lt;b&gt;&quot;A&amp;B&#39;&lt;/b&gt;"));
  assert.ok(!h.includes("<b>"));
  assert.match(h, /src="https:\/\/h\/thumb\/x\.jpg"/);
  assert.match(h, /data-fallback="https:\/\/h\/buyuk\/x\.jpg"/);
  assert.match(h, /crossorigin="anonymous"/);
  assert.ok(!h.includes("(0)"));
  assert.ok(productRowHtml(p, 2).includes("(2)"));
});

test("sepet satırı: [−] 1'de kapalı, satır tutarı", () => {
  const one = cartRowHtml({ ...p, qty: 1 });
  assert.match(one, /data-action="dec"[^>]*disabled/);
  assert.ok(!one.includes("×"));
  assert.ok(cartRowHtml({ ...p, qty: 2 }).includes("800 ₺ × 2 = 1.600 ₺"));
  assert.match(cartRowHtml({ ...p, qty: 99 }), /data-action="inc"[^>]*disabled/);
});

test("toplamlar: seçili indirim ve tutarlar", () => {
  const h = totalsHtml({ count: 4, subtotal: 17800, discountPct: 5, discountAmount: 890, total: 16910 });
  assert.match(h, /data-pct="5"[^>]*aria-pressed="true"/);
  assert.ok(h.includes("17.800 ₺") && h.includes("−890 ₺") && h.includes("16.910 ₺"));
  assert.ok(!totalsHtml({ count: 1, subtotal: 800, discountPct: 0, discountAmount: 0, total: 800 }).includes("−"));
});

test("satış satırı metni", () => {
  const at = new Date(2026, 11, 10, 15, 42).toISOString();
  assert.ok(saleRowHtml({ id: "s", at, count: 4, discountPct: 5, total: 16910 })
    .includes("10.12 15:42 · 4 adet · %5 · 16.910 ₺"));
  assert.ok(saleRowHtml({ id: "s", at, count: 1, discountPct: 0, total: 12250 })
    .includes("10.12 15:42 · 1 adet · — · 12.250 ₺"));
});
```

- [ ] **Adım 2: Başarısızlığı gör** — `npm test`, FAIL.
- [ ] **Adım 3: `src/views.js`'yi yaz.** Tarih biçimi için Görev 7'deki
  `formatFetched` kullanılır (aynı `"GG.AA SS:DD"`).
- [ ] **Adım 4: Geçtiğini gör** — `npm test`, PASS.
- [ ] **Adım 5: Commit** — `feat: pure view builders`

---

### Görev 9: Uygulama kabuğu ve etkileşim

**Dosyalar:**
- Oluştur: `index.html`, `app.css`, `src/app.js`

**Arayüzler:**
- Tüketir: Görev 5–8'in bütün dışa aktarımları.
- Üretir: Çalışan uygulama (DOM). `index.html` içinde
  `<script type="module" src="src/app.js">`.

Davranış (tasarım 6. bölüm; burada yalnız kararlar):
- Görünümler: `#urunler`, `#sepet`, `#ciro`; alt sekme çubuğu; Ürünler
  görünümünde sabit sepet çubuğu `"Sepet: <count> adet · <total>"`; Sepet
  sekmesi rozeti `count`.
- Başlık: `"CourtMax Kasa"` ve `"Fiyatlar: <formatFetched>"`; `isStale` ise
  turuncu sınıf.
- Kategori sekmeleri yatay kayar; ilk açılışta `padel-raket`. Arama kutusu
  doluysa sekmeler yerine `searchProducts` sonucu; sonuç yoksa
  "Sonuç yok".
- Olaylar tek dinleyiciyle `data-action` üzerinden (`add`, `inc`, `dec`,
  `remove`, `discount`, `sold`, `clear`, `sale`, `delete-sale`, `tab`,
  `category`).
- Sepet boşken Sepet görünümünde `"Sepet boş"` ve Ürünler'e dönen düğme;
  "Satıldı" ve "Sepeti boşalt" `disabled`.
- Her sepet değişikliğinden sonra `saveCart(localStorage, cart)`;
  `false` dönerse kısa uyarı "Kaydedilemedi".
- `add` sonrası düğmeye 300 ms süren `added` sınıfı (görsel onay).
- Onaylar `<dialog>` ile: "Satıldı" → `"<toplam> satış kaydedilsin mi?"`;
  "Sepeti boşalt" → `"Sepet boşaltılsın mı?"`; "Satışı sil" →
  `"Bu satış silinsin mi?"`.
- "Satıldı" onayı: sepet boşsa **hiçbir şey yapma** (çift dokunma);
  değilse `makeSale(cart, new Date(), crypto.randomUUID())` → `addSale` →
  `saveSales` → `cart = emptyCart()` → `saveCart` → "Satış kaydedildi"
  uyarısı → Ürünler görünümü.
- Açılışta: `loadCart`, `loadSales`, ekranı çiz, sonra `loadCatalog`.
  `ok: false` ve elde katalog yoksa ürün alanında
  `"Ürün listesi yüklenemedi. İnternete bağlanıp sayfayı yenileyin."`;
  sepet ve ciro yine çalışır.
- `document.visibilitychange` → görünür olunca `loadCatalog` yeniden;
  başarılıysa yeniden çiz.
- Fotoğraf hatası: `document` üzerinde yakalama aşamasında `error`
  dinleyicisi; `img.dataset.fallback` varsa ve henüz denenmediyse `src`'yi
  ona çevir, yoksa `img`'e `broken` sınıfı (gri kutu, boyut sabit 64×64).
- Görsel: önce `frontend-design` (veya `ui-ux-pro-max`) becerisini çağır;
  büyük dokunma alanı (en az 44 px), yüksek kontrast, tek elle kullanım,
  fotoğraf kutusu `object-fit: contain` beyaz zemin (ürün fotoğrafları dikey,
  310×465).

- [ ] **Adım 1: `frontend-design` becerisiyle görsel yönü belirle** (renkler,
  yazı tipi sistem fontu, aralıklar). Kararları `app.css` başında yorum
  olarak yaz.
- [ ] **Adım 2: `index.html`, `app.css`, `src/app.js`'yi yaz.**
- [ ] **Adım 3: Yerel sunucuda dene**

Çalıştır: `npm run serve`, tarayıcıda `http://localhost:8790/`, 390×844
görünüm. (gstack `browse` becerisi veya başsız Chrome ekran görüntüsü.)
Senaryo ve beklenen:
1. Padel Raket listesi fotoğraflı açılır; başlıkta tarih var.
2. Wilson top `[+]` iki kez → satırda `(2)`, çubuk `Sepet: 2 adet · 1.500 ₺`.
3. Arama "kilif" → yalnız kılıflar.
4. Sepet: `[−]` 1'de pasif; `%5` → toplam güncellenir.
5. Sayfayı yenile → sepet ve indirim aynen geri gelir.
6. Satıldı → onay → Ciro'da "Bugün 1 satış"; satışa dokun → ayrıntı → sil.
7. Satıldı'ya onay penceresinde iki kez hızlı dokun → tek satış.
8. `data/products.json`'u geçici olarak yeniden adlandır, yenile → yükleme
   mesajı, sepet çalışıyor. Dosyayı geri al.
9. Bir ürünün `thumb` adresini bozuk yap (geliştirici araçlarında) →
   büyük fotoğraf yüklenir.

- [ ] **Adım 4: `npm test`** — hâlâ PASS.
- [ ] **Adım 5: Commit** — `feat: app shell, cart and revenue screens`

---

### Görev 10: PWA — manifest, ikonlar, service worker

**Dosyalar:**
- Oluştur: `manifest.webmanifest`, `sw.js`, `icons/icon.svg`,
  `icons/icon-192.png`, `icons/icon-512.png`, `icons/apple-touch-icon.png` (180 px)
- Değiştir: `index.html` (`<link rel="manifest">`, `apple-touch-icon`,
  `<meta name="apple-mobile-web-app-capable" content="yes">`,
  `apple-mobile-web-app-title` = "Kasa", `theme-color`),
  `src/app.js` (`navigator.serviceWorker.register("./sw.js")`).

**Arayüzler:**
- Tüketir: Görev 9'daki dosya adları.
- Üretir: Çevrimdışı açılan, ana ekrana eklenebilen uygulama.

Kararlar:
- Manifest: `name: "CourtMax Kasa"`, `short_name: "Kasa"`,
  `start_url: "./"`, `scope: "./"`, `display: "standalone"`,
  `background_color: "#ffffff"`, `theme_color` = Görev 9 ana rengi, ikonlar
  192/512 (`purpose: "any maskable"`).
- PNG ikonlar `icon.svg`'den başsız Chrome ile
  (`--headless=new --screenshot=… --window-size=512,512 file://…/icon.svg`);
  sonra `sips -z 192 192` ve `sips -z 180 180`.
- `sw.js` önbellekleri: `kasa-shell-v1`, `kasa-data`, `kasa-img`.
  - `install`: kabuk dosyalarını önbelleğe al (`./`, `index.html`,
    `app.css`, `manifest.webmanifest`, `src/*.js` tek tek, ikonlar),
    `skipWaiting()`.
  - `activate`: bu üç ad dışındaki önbellekleri sil, `clients.claim()`.
  - `fetch` (yalnız GET):
    - yolu `data/products.json` ile biten istek → **önce ağ**, başarılıysa
      `kasa-data`'ya yaz; ağ yoksa önbellek.
    - `static.ticimax.cloud` → **önce önbellek**; yoksa ağdan al,
      `response.ok` ise `kasa-img`'ye yaz. Önbellek 400 kaydı geçerse en
      eski kayıtları sil.
    - diğer aynı köken → **stale-while-revalidate** (`kasa-shell-v1`).

- [ ] **Adım 1: İkonları üret** (görsel içerik uygulayıcıya bırakıldı:
  CourtMax rengiyle basit "K" veya kasa simgesi).
- [ ] **Adım 2: Manifest, `sw.js` ve `index.html` etiketlerini yaz;
  kaydı `src/app.js`'ye ekle.**
- [ ] **Adım 3: Çevrimdışı dene**

`npm run serve` → sayfayı bir kez aç, birkaç kategori gez → sunucuyu durdur
→ yenile. Beklenen: uygulama açılır, ürünler ve gezilen fotoğraflar
görünür, sepet çalışır. Chrome Lighthouse "Installable" denetimi geçer (veya
DevTools Application → Manifest'te hata yok).

- [ ] **Adım 4: `npm test`** — PASS.
- [ ] **Adım 5: Commit** — `feat: installable offline PWA`

---

### Görev 11: Yayın (kullanıcı onayıyla)

**Dosyalar:**
- Oluştur: `README.md` (Türkçe: adres, iPhone ve Android'de ana ekrana
  ekleme adımları, fiyatı elle güncelleme = Actions → "Fiyat ve stok
  güncelle" → Run workflow)

Bu görev dışa açık işlemler içerir. Her adımdan önce kullanıcıya ne
yapılacağını söyle ve onay al. `main`'e gönderme ve depo oluşturma
kullanıcının kendi komutuyla yapılır.

- [ ] **Adım 1: `README.md`'yi yaz, commit** — `docs: add Turkish setup guide`
- [ ] **Adım 2: Kullanıcıya önerilecek komutlar** (kullanıcı `!` ile çalıştırır):

```bash
cd ~/projects/courtmax-kasa
git checkout main && git merge --ff-only ilk-surum
gh repo create yamanalparslan/courtmax-kasa --public --source . --push
gh api -X POST repos/yamanalparslan/courtmax-kasa/pages -f build_type=workflow
gh workflow run scrape.yml -R yamanalparslan/courtmax-kasa
```

- [ ] **Adım 3: Koşuyu doğrula**

Çalıştır: `gh run list -R yamanalparslan/courtmax-kasa --limit 3`
Beklenen: "Fiyat ve stok güncelle" başarılı; ardından
`https://yamanalparslan.github.io/courtmax-kasa/` 200 döner ve
`data/products.json` içindeki `fetchedAt` bugünün tarihi.

- [ ] **Adım 4: Telefonda son kontrol (kullanıcı)** — iPhone Safari'de adresi
  aç → Paylaş → Ana Ekrana Ekle → uygulamayı aç, iki ürün ekle, uygulamayı
  kapat-aç (sepet duruyor), uçak modunda aç (ürünler görünüyor).
