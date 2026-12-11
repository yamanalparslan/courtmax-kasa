# Ayakkabı Numarası Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Staff pick a shoe's size when adding it to the cart; the size is kept on the cart line and in the sale record, and the product list shows the sizes in stock.

**Architecture:** The scraper also fetches each shoe's product page as plain HTML, reads the in-stock sizes from `productDetailModel.productVariantData`, and writes them to `products.json` as `sizes`. In the app, tapping `+` on a shoe opens a size sheet; a sized cart line has the id `<productId>#<size>`, so quantity and removal code keeps working by id.

**Tech Stack:** Plain HTML/CSS/ES modules, no build step, no dependencies; Node 24 `fetch` in the scraper; `node --test`; playwright-core from `~/projects/courtmax-aksesuar-reklam` with system Chrome for the browser scenario (script in the job tmp dir, not committed).

**Spec:** `docs/superpowers/specs/2026-12-11-ayakkabi-numara-design.md`

## Global Constraints

- No new dependencies, no build step. UI text is Turkish.
- Shoe categories: `padel-ayakkabi`, `tenis-ayakkabi`. Only products in one of them get a size sheet and are fetched for sizes.
- `sizes` in `products.json`: in-stock (`stokAdedi > 0`), `aktif` and `urunAktif` true, `ekSecenekTipiTanim === "Numara"`, ordered by `sira`, no duplicates, written as on the site (`"40.5"`). The field is omitted when empty.
- A product page that cannot be fetched or parsed keeps the previous run's `sizes` for that product. Size failures never fail the scrape or touch the safety gate.
- Typed size: trim, `,` → `.`, must match `^\d{2}(\.5)?$`; otherwise the error "Numarayı yazın, ör. 42 ya da 42.5." and nothing is added.
- Sized cart line: `{ id: "<productId>#<size>", productId, size, name, brand, price, image, thumb, qty }`. Same id again → qty + 1. No stock cap.
- A line without `size` and a sale item without `size` behave exactly as today. Storage `version` stays 1.
- The size sheet always opens for a shoe, even with one size. Clicks inside it are ignored for `GHOST_TAP_MS` after it opens and after it closes.
- Every scraped or typed text that reaches HTML goes through `escapeHtml`.
- Service worker shell cache becomes `kasa-shell-v4`.

## Review Focus

1. Plain `fetch` of product pages may be blocked or challenged from GitHub Actions IPs (HTML without `productDetailModel`): the scrape must still succeed and keep previous sizes.
2. Same shoe in two sizes plus the same size twice: two lines, quantities right, the product-list badge shows the sum, removing one size leaves the other.
3. Typed sizes "42", "42,5", " 42.5 " are accepted; "4", "425", "42.3", "abc", "" show the error and add nothing.
4. A cart saved before this change (shoe line with `id` = product id, no `size`) still renders, steps, removes and counts in the badge.
5. A double tap on a shoe's `+` must open the sheet and add nothing; a shoe without `sizes` shows only the typed-size field.

---

### Task 1: Scraper reads shoe sizes

**Files:**
- Create: `scripts/lib/sizes.mjs`, `tests/fixtures/urun-numara.html`
- Modify: `scripts/scrape.mjs`
- Test: `tests/sizes.test.mjs`

**Interfaces:**
- Produces: `SHOE_CATEGORIES: string[]`; `parseSizes(html: string): string[] | null` (null = no parsable model); `attachSizes(catalog, fetched: Map<string, string[] | null>, previous: catalog | null): catalog` (returns a new catalog; input untouched).
- `products.json` products may now carry `sizes: string[]`.

- [ ] **Step 1: Write the fixture** `tests/fixtures/urun-numara.html`: a minimal page with `<script>var productDetailModel = {…};var productsModel = {"x":1};</script>`. The model has `"productName": "Test {Özel} \"Ayakkabı\""` (braces and escaped quotes inside a string) and `productVariantData` (all `ekSecenekTipiTanim: "Numara"`, `aktif: true`, `urunAktif: true` unless stated), deliberately out of `sira` order:

| tanim | sira | stokAdedi | note |
|---|---|---|---|
| 42 | 20 | 0 | out of stock |
| 40.5 | 16 | 1 | |
| 40.5 | 17 | 2 | duplicate label |
| 40 | 14 | 3 | |
| 34 | 10 | 1 | `aktif: false` |
| 35 | 12 | 1 | `urunAktif: false` |
| 44.5 | 28 | 1 | |
| S | 30 | 5 | `ekSecenekTipiTanim: "Renk"` |

- [ ] **Step 2: Write the failing tests** in `tests/sizes.test.mjs`:

```js
test("parseSizes: stokta ve satışta olan numaralar, site sırasıyla, tekrarsız", () => {
  assert.deepEqual(parseSizes(fixture("urun-numara.html")), ["40", "40.5", "44.5"]);
});
test("parseSizes: model yoksa null, stokta numara yoksa boş", () => {
  assert.equal(parseSizes("<html><body>Bir dakika…</body></html>"), null);
  assert.deepEqual(parseSizes('<script>var productDetailModel = {"productVariantData":[{"tanim":"42","sira":1,"stokAdedi":0,"aktif":true,"urunAktif":true,"ekSecenekTipiTanim":"Numara"}]};</script>'), []);
});
test("attachSizes: çekilen numara yazılır, çekilemeyen önceki veriden kalır", () => {
  // catalog: shoe A (padel-ayakkabi), shoe B (tenis-ayakkabi), shoe C (tenis-ayakkabi), racket R (padel-raket)
  // fetched: A → ["41"], B → null, C → [] ; previous: B sizes ["39"], C sizes ["44"], R no sizes
  // expect: A.sizes ["41"]; B.sizes ["39"]; C has no `sizes` key; R has no `sizes` key; input catalog unchanged
});
test("ayakkabı kategorileri uygulamayla aynı", () => {
  assert.deepEqual(SHOE_CATEGORIES, APP_SHOE_CATEGORIES); // from src/cart.js (Task 2) — add this test in Task 2
});
```

(Leave the last test for Task 2, where `src/cart.js` exports the list.)

- [ ] **Step 3: Run** `node --test tests/sizes.test.mjs` — Expected: FAIL, module `scripts/lib/sizes.mjs` not found.

- [ ] **Step 4: Implement `scripts/lib/sizes.mjs`.** `parseSizes` finds `var productDetailModel = `, scans to the matching closing brace while skipping string contents (handle `\"` escapes), `JSON.parse`s that slice, and applies the Global Constraints filter. Any exception → `null`. `attachSizes` follows the test's rules for products in `SHOE_CATEGORIES` only.

- [ ] **Step 5: Run** `node --test tests/sizes.test.mjs` — Expected: PASS.

- [ ] **Step 6: Wire `scripts/scrape.mjs`.** After `buildCatalog` and before `checkGate`, fetch each shoe's `${ORIGIN}${id}` sequentially with `fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(20_000) })`; non-OK status or a thrown error → `null`; otherwise `parseSizes(text)`. Build the `Map`, call `attachSizes(next, map, previous)` (read `previous` once and reuse it for `checkGate`). Log one line: `Numaralar: <ok>/<shoes> ayakkabı sayfası okundu, <kept> önceki veriden.` Update the file's header comment (product pages are now fetched for shoes only).

- [ ] **Step 7: Run the real scraper once:** `npm run scrape` — Expected: the `Numaralar:` line shows 17/17 (or close), and `node -e` on `data/products.json` shows `sizes` on shoes matching the site. Then restore the committed data: `git checkout -- data/products.json` (the bot owns that file; committing it would collide with its pushes).

- [ ] **Step 8: Run** `npm test` — Expected: all pass.

- [ ] **Step 9: Commit**

```bash
git add scripts/lib/sizes.mjs scripts/scrape.mjs tests/sizes.test.mjs tests/fixtures/urun-numara.html
git commit -m "feat: scraper reads in-stock shoe sizes"
```

### Task 2: Sized cart lines, sale records and views

**Files:**
- Modify: `src/text.js`, `src/cart.js`, `src/sales.js`, `src/views.js`
- Test: `tests/text.test.mjs`, `tests/cart.test.mjs`, `tests/sales.test.mjs`, `tests/views.test.mjs`, `tests/sizes.test.mjs`

**Interfaces:**
- Consumes: `products.json` `sizes` (Task 1); `SHOE_CATEGORIES` from `scripts/lib/sizes.mjs` (test only).
- Produces: `normalizeSize(text): string | null` (text.js); `SHOE_CATEGORIES`, `isShoe(product): boolean`, `addProduct(cart, product, size?)`, `qtyOfProduct(cart, productId): number` (cart.js); `sizePickerHtml(product): string` (views.js).

- [ ] **Step 1: Write the failing tests.**
  - text: `normalizeSize` → `"42"` for "42", `"42.5"` for "42,5" and " 42.5 "; `null` for "4", "425", "42.3", "abc", "", undefined.
  - cart: adding shoe S with "40.5" twice and "41" once gives two lines `S#40.5` (qty 2, `size` "40.5", `productId` S.id) and `S#41` (qty 1); `qtyOfProduct(cart, S.id)` = 3; adding a legacy line (unsized `addProduct(cart, S)`) makes it 4; `removeItem(cart, "S#41")` leaves `S#40.5`; `setQty(cart, "S#40.5", 5)` works. `addProduct` without size behaves exactly as before (existing tests stay green). `isShoe` true for `categories` containing either shoe id, false otherwise.
  - sizes.test.mjs: add the "ayakkabı kategorileri uygulamayla aynı" test from Task 1.
  - sales: a sale of a sized line stores `{ id, name, price, qty, size }`; an unsized product item is stored exactly as today (no `size` key).
  - views:
    - `productRowHtml({ ...shoe, sizes: ["40", "40.5"] }, 0)` contains `Numaralar: 40 · 40.5`; without `sizes` no `Numaralar`.
    - `cartRowHtml(sizedLine)` contains `Numara: 40.5` and the remove label `Sepetten çıkar: <name> 40.5 numara`.
    - `saleDetailHtml` shows `<name> · 40.5 numara` for a sized item and the plain name for an unsized one.
    - `sizePickerHtml` escapes a name with `<b>"&` and a size label `4"<`. It renders one `data-action="pick-size"` button per size with `data-size`. With no `sizes` it renders `Numara bilgisi yok. Numarayı aşağıya yazın.` and no buttons.

- [ ] **Step 2: Run** `npm test` — Expected: FAIL on the new tests only (missing exports / missing text).

- [ ] **Step 3: Implement.** `addProduct(cart, product, size)`: when `size` is given, the line id is `${product.id}#${size}` and the new line also stores `productId` and `size`; otherwise unchanged. `qtyOfProduct` sums lines where `(line.productId ?? line.id) === productId`. In sales, `saleItem` adds `size` only when present. Views as the tests say. `sizePickerHtml` renders a `<h2>` with the name, the price, `Numara seçin` and a `.size-grid` of buttons; the typed-size form is static markup (Task 3).

- [ ] **Step 4: Run** `npm test` — Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/text.js src/cart.js src/sales.js src/views.js tests/
git commit -m "feat: sized cart lines, sizes in sales and views"
```

### Task 3: Size sheet in the app

**Files:**
- Modify: `index.html`, `src/app.js`, `app.css`, `sw.js`, `README.md`
- Browser scenario: `/Users/yamanalparslan/.claude/jobs/3d01022b/tmp/sizes-e2e.mjs` (not committed)

**Interfaces:**
- Consumes: everything Task 2 produces.

- [ ] **Step 1: Write the browser scenario** (playwright-core, 390×844 touch, service workers blocked). Use `page.route` on `**/data/products.json` to serve the worktree's catalog with `sizes: ["40", "40.5"]` added to the first Tenis Ayakkabı product (shoe X), and with `sizes` removed from a second shoe (shoe Y). Checks:
  1. Shoe X's row shows `Numaralar: 40 · 40.5`.
  2. `+` on a non-shoe product adds it directly; no sheet opens.
  3. `+` on shoe X opens `#size-picker` with buttons 40 and 40.5. Tapping 40.5 closes it, shows the toast `40.5 numara sepete eklendi` and the badge `(1)`.
  4. Wait 500 ms. Then 40.5 again and 40: the cart has two shoe-X lines, 40.5 with qty 2, and the badge shows `(3)`.
  5. Typed "41,5" adds a line with `Numara: 41.5`. Typed "4" shows `Numarayı yazın, ör. 42 ya da 42.5.` and the cart is unchanged.
  6. Shoe Y's sheet shows `Numara bilgisi yok` and no size buttons.
  7. Two touch taps 120 ms apart on shoe X's `+`: the sheet is open and the cart is unchanged.
  8. Sell; the sale detail shows `· 40.5 numara`.
  9. Seed `kasa.cart` with a legacy unsized line for shoe X (`id` = product id), reload: the line renders, `+` on the line works, and the badge counts it.
  10. No page errors.

- [ ] **Step 2: Run it** against `node /Users/yamanalparslan/.claude/jobs/3d01022b/tmp/hangserver.mjs <worktree> 8792` — Expected: FAIL at check 1 (no sizes line yet; Task 2 views are not wired) or at check 3 (no sheet).

- [ ] **Step 3: Add the sheet to `index.html`**, after `#detail`:

```html
<dialog id="size-picker" class="sheet">
  <div id="size-body"></div>
  <form id="size-form" class="size-form" novalidate>
    <label for="size-input">Listede yok</label>
    <div class="size-manual">
      <input id="size-input" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="ör. 42.5" aria-describedby="size-error">
      <button type="submit" class="ghost">Ekle</button>
    </div>
    <p id="size-error" class="field-error" role="alert" hidden></p>
  </form>
  <form method="dialog"><button class="ghost close">Vazgeç</button></form>
</dialog>
```

- [ ] **Step 4: Wire `src/app.js`.**
  - `actions.add`: if `isShoe(product)`, open the sheet. To open it, set `state.pickingId`, fill `#size-body` with `sizePickerHtml`, reset the form, hide the error, call `showModal()` and set `ignoreClicksUntil = now + GHOST_TAP_MS`. Otherwise add the product as today.
  - New action `pick-size`: call `addSized(btn.dataset.size)`.
  - `#size-form` submit: check `ignoreClicksUntil`, then run `normalizeSize`. A bad size shows the error and focuses the field; a good one calls `addSized`.
  - `addSized(size)`: run `setCart(addProduct(state.cart, product, size))`, close the sheet, refresh and flash the product row, and show the toast `${size} numara sepete eklendi`.
  - The sheet's `close` event sets `ignoreClicksUntil` and clears `state.pickingId`.
  - `renderProducts` and `renderProductRow` take the badge count from `qtyOfProduct`.
  - Guard `$("size-picker")` with `?.` the same way as `#kordaj-form` (a stale cached page).

- [ ] **Step 5: Style in `app.css`.**
  - `.product .sizes`: small, muted, one line.
  - `.size-grid`: a wrapping grid of buttons at least 56 px wide and 48 px tall, in the existing chip and button look.
  - `.size-form`: uses the kordaj-form field look.
  - `.cart-item .size`: like `.note`.

- [ ] **Step 6:** Bump `SHELL` in `sw.js` to `kasa-shell-v4`. Add one line under "Kullanım" in the README: "**Ayakkabı:** `+`'ya dokununca numara seçin; listede yoksa numarayı yazıp **Ekle**'ye dokunun. Satılan numara satış ayrıntısında görünür."

- [ ] **Step 7: Run** the scenario. Expected: all checks PASS. Then re-run `tmp/e2e.mjs` (16/16), `tmp/kordaj-e2e.mjs` (16/16) and `tmp/fixes.mjs` (6/6). Look at screenshots of the sheet and of the cart.

- [ ] **Step 8: Run** `npm test` — Expected: all pass.

- [ ] **Step 9: Commit**

```bash
git add index.html src/app.js app.css sw.js README.md
git commit -m "feat: size sheet for shoes"
```
