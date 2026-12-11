// Uygulama: durum, olaylar ve DOM. Hesap ve HTML üretimi saf modüllerde;
// bu dosya yalnız onları birbirine ve ekrana bağlar.

import { formatTL, escapeHtml, parseLira, normalizeSize } from "./text.js";
import {
  emptyCart, addProduct, addKordaj, setQty, removeItem, setDiscount, qtyOf, qtyOfProduct, cartTotals,
  isShoe, KORDAJ_MAX_PRICE,
} from "./cart.js";
import { makeSale, addSale, removeSale, summarize } from "./sales.js";
import { loadCart, saveCart, loadSales, saveSales } from "./storage.js";
import { loadCatalog, productsIn, searchProducts, isStale, formatFetched } from "./catalog.js";
import {
  productRowHtml, cartRowHtml, totalsHtml, summaryHtml, saleRowHtml, saleDetailHtml, sizePickerHtml,
} from "./views.js";

const $ = (id) => document.getElementById(id);

// Kategori sekmelerinin sonundaki sabit sekme: ürün listesi yerine kordaj
// formu. Katalogdan gelmez; ürün listesi yüklenemese de görünür.
const KORDAJ_TAB = "kordaj";

const state = {
  catalog: null,
  catalogFailed: false,
  category: "padel-raket",
  query: "",
  view: "urunler",
  cart: loadCart(localStorage),
  sales: loadSales(localStorage),
  picking: null, // numara penceresi açıkken o ayakkabı (açıldığı andaki haliyle)
};

// ── Yardımcılar ────────────────────────────────────────────────────────────

let toastTimer;
function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 2200);
}

function persistCart() {
  if (!saveCart(localStorage, state.cart)) toast("Kaydedilemedi");
}

function persistSales() {
  if (!saveSales(localStorage, state.sales)) toast("Kaydedilemedi");
}

// Pencere kapanınca ekran değişiyor; çift dokunmanın ikincisi alttaki yeni
// düğmeye (örneğin ürünün `+`'sına) düşmesin diye kısa süre dokunuş yok sayılır.
const GHOST_TAP_MS = 400;
let ignoreClicksUntil = 0;

/** Onay penceresi. `true` yalnız onay düğmesiyle. */
function confirmAction(text, okLabel) {
  const dialog = $("confirm");
  $("confirm-text").textContent = text;
  $("confirm-ok").textContent = okLabel;
  return new Promise((resolve) => {
    dialog.addEventListener(
      "close",
      () => {
        ignoreClicksUntil = performance.now() + GHOST_TAP_MS;
        resolve(dialog.returnValue === "ok");
      },
      { once: true },
    );
    dialog.returnValue = "";
    dialog.showModal();
  });
}

const productById = (id) => state.catalog?.products.find((p) => p.id === id);

// ── Çizim ───────────────────────────────────────────────────────────────────

function renderHeader() {
  const el = $("fetched");
  if (!state.catalog) {
    el.textContent = "";
    return;
  }
  el.textContent = `Fiyatlar: ${formatFetched(state.catalog.fetchedAt)}`;
  el.classList.toggle("stale", isStale(state.catalog.fetchedAt, new Date()));
}

function renderCategories() {
  const nav = $("categories");
  const cats = [...(state.catalog?.categories ?? []), { id: KORDAJ_TAB, name: "Kordaj" }];
  nav.innerHTML = cats
    .map(
      (c) =>
        `<button type="button" data-action="category" data-id="${escapeHtml(c.id)}"${
          c.id === state.category && !state.query ? ' aria-current="true"' : ""
        }>${escapeHtml(c.name)}</button>`,
    )
    .join("");
}

function visibleProducts() {
  if (!state.catalog) return [];
  return state.query.trim()
    ? searchProducts(state.catalog, state.query)
    : productsIn(state.catalog, state.category);
}

function renderProducts() {
  renderCategories();
  const list = $("product-list");
  const empty = $("product-empty");

  // Arama yazılıyken kordaj formu değil, arama sonuçları görünür.
  const kordaj = state.category === KORDAJ_TAB && !state.query.trim();
  const form = $("kordaj-form"); // eski önbellekli sayfada yok (aşağıya bakın)
  if (form) form.hidden = !kordaj;
  list.hidden = kordaj;
  if (kordaj) {
    empty.hidden = true;
    return;
  }

  if (!state.catalog) {
    list.innerHTML = "";
    empty.hidden = false;
    empty.textContent = state.catalogFailed
      ? "Ürün listesi yüklenemedi. İnternete bağlanıp sayfayı yenileyin."
      : "Ürünler yükleniyor…";
    return;
  }

  const products = visibleProducts();
  list.innerHTML = products.map((p) => productRowHtml(p, qtyOfProduct(state.cart, p.id))).join("");
  empty.hidden = products.length > 0;
  empty.textContent = state.query.trim() ? "Sonuç yok." : "Bu kategoride ürün yok.";
}

/** Tek ürün satırını yeniler (tüm listeyi çizmeden; kaydırma ve fotoğraflar yerinde kalır). */
function renderProductRow(id) {
  const btn = $("product-list").querySelector(`button[data-action="add"][data-id="${CSS.escape(id)}"]`);
  const row = btn?.closest("li");
  const product = productById(id);
  if (!row || !product) return null;
  row.outerHTML = productRowHtml(product, qtyOfProduct(state.cart, id));
  return $("product-list").querySelector(`button[data-action="add"][data-id="${CSS.escape(id)}"]`);
}

function renderCart() {
  const t = cartTotals(state.cart);
  const empty = t.count === 0;
  $("cart-list").innerHTML = state.cart.items.map(cartRowHtml).join("");
  $("cart-empty").hidden = !empty;
  $("cart-totals").innerHTML = empty ? "" : totalsHtml(t);
  $("sold").disabled = empty;
  $("clear").disabled = empty;
}

function renderBars() {
  const t = cartTotals(state.cart);
  const bar = $("cart-bar");
  bar.hidden = state.view !== "urunler" || t.count === 0;
  bar.innerHTML = `<span>Sepet: ${t.count} adet</span><strong class="score">${formatTL(t.total)}</strong>`;
  const count = $("cart-count");
  count.hidden = t.count === 0;
  count.textContent = String(t.count);
}

function renderSales() {
  const sales = state.sales.sales;
  $("sales-summary").innerHTML = summaryHtml(summarize(state.sales, new Date()));
  $("sales-list").innerHTML = sales.map(saleRowHtml).join("");
  $("sales-empty").hidden = sales.length > 0;
}

function showView(view) {
  state.view = view;
  for (const section of document.querySelectorAll(".view")) section.hidden = section.id !== view;
  for (const tab of document.querySelectorAll(".tabbar button")) {
    if (tab.dataset.view === view) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
  if (view === "sepet") renderCart();
  if (view === "ciro") renderSales();
  renderBars();
  window.scrollTo(0, 0);
}

function renderAll() {
  renderHeader();
  renderProducts();
  renderCart();
  renderSales();
  renderBars();
}

// ── Eylemler ────────────────────────────────────────────────────────────────

function setCart(cart) {
  state.cart = cart;
  persistCart();
  renderBars();
}

let selling = false;
async function sell() {
  if (selling || state.cart.items.length === 0) return;
  selling = true;
  try {
    const { total } = cartTotals(state.cart);
    const ok = await confirmAction(`${formatTL(total)} satış kaydedilsin mi?`, "Satışı kaydet");
    // Çift dokunma: onay gelene kadar sepet boşalmış olabilir.
    if (!ok || state.cart.items.length === 0) return;
    const sales = addSale(state.sales, makeSale(state.cart, new Date(), crypto.randomUUID()));
    // Kayıt yazılamadıysa satış yapılmamış sayılır: sepet olduğu gibi kalır.
    if (!saveSales(localStorage, sales)) {
      toast("Satış kaydedilemedi. Sepet duruyor, tekrar deneyin.");
      return;
    }
    state.sales = sales;
    setCart(emptyCart());
    renderCart();
    renderProducts();
    toast("Satış kaydedildi");
    showView("urunler");
  } finally {
    selling = false;
  }
}

async function clearCart() {
  if (state.cart.items.length === 0) return;
  if (!(await confirmAction("Sepet boşaltılsın mı?", "Sepeti boşalt"))) return;
  setCart(emptyCart());
  renderCart();
  renderProducts();
}

function openSale(id) {
  const sale = state.sales.sales.find((s) => s.id === id);
  if (!sale) return;
  $("detail-body").innerHTML = saleDetailHtml(sale);
  $("detail").showModal();
}

async function deleteSale(id) {
  $("detail").close();
  if (!(await confirmAction("Bu satış silinsin mi?", "Satışı sil"))) return;
  state.sales = removeSale(state.sales, id);
  persistSales();
  renderSales();
  toast("Satış silindi");
}

function flashProductRow(id) {
  const fresh = renderProductRow(id);
  fresh?.classList.add("added");
  setTimeout(() => fresh?.classList.remove("added"), 300);
}

// ── Numara penceresi ────────────────────────────────────────────────────────
// Ayakkabının `+`'sı pencere açar; numara seçilince satır sepete girer.
// Açılıştan sonraki GHOST_TAP_MS içinde pencerenin hiçbir yeri dokunuş almaz
// ("arming" sınıfı): çift dokunmanın ikincisi bir numaraya, Vazgeç'e ya da
// numara kutusuna denk gelip yanlış numara eklemesin, pencereyi kapatmasın.
// Kapanıştan sonra da aynı süre sayfadaki dokunuşlar yok sayılır.
// Ürün, pencere açılırken saklanır: bu arada katalog yenilenip ayakkabı
// listeden düşse de seçilen numara eklenir, fiyat pencerede görülen fiyattır.
// Eski önbellekli sayfada pencere yok; o açılışta ayakkabı numarasız eklenir
// (önceki sürümün davranışı).

const sizePicker = $("size-picker");
let armTimer;

function openSizePicker(product) {
  state.picking = product;
  $("size-body").innerHTML = sizePickerHtml(product);
  $("size-form").reset();
  $("size-error").textContent = "";
  $("size-error").hidden = true;
  sizePicker.classList.add("arming");
  clearTimeout(armTimer);
  armTimer = setTimeout(() => sizePicker.classList.remove("arming"), GHOST_TAP_MS);
  sizePicker.showModal();
  ignoreClicksUntil = performance.now() + GHOST_TAP_MS;
}

function addSized(size) {
  const product = state.picking;
  sizePicker.close();
  if (!product) return;
  setCart(addProduct(state.cart, product, size));
  flashProductRow(product.id);
  toast(`${size} numara sepete eklendi`);
}

sizePicker?.addEventListener("close", () => {
  ignoreClicksUntil = performance.now() + GHOST_TAP_MS;
  state.picking = null;
});

$("size-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (performance.now() < ignoreClicksUntil) return;
  const size = normalizeSize($("size-input").value);
  if (!size) {
    const error = $("size-error");
    error.textContent = "Numarayı yazın, ör. 42 ya da 42.5.";
    error.hidden = false;
    $("size-input").focus();
    return;
  }
  addSized(size);
});

const actions = {
  add(btn) {
    const product = productById(btn.dataset.id);
    if (!product) return;
    if (isShoe(product) && sizePicker) {
      openSizePicker(product);
      return;
    }
    setCart(addProduct(state.cart, product));
    flashProductRow(product.id);
  },
  "pick-size": (btn) => addSized(btn.dataset.size),
  inc(btn) {
    setCart(setQty(state.cart, btn.dataset.id, qtyOf(state.cart, btn.dataset.id) + 1));
    renderCart();
  },
  dec(btn) {
    setCart(setQty(state.cart, btn.dataset.id, qtyOf(state.cart, btn.dataset.id) - 1));
    renderCart();
  },
  remove(btn) {
    setCart(removeItem(state.cart, btn.dataset.id));
    renderCart();
  },
  discount(btn) {
    setCart(setDiscount(state.cart, Number(btn.dataset.pct)));
    renderCart();
  },
  sold: sell,
  clear: clearCart,
  sale: (btn) => openSale(btn.dataset.id),
  "delete-sale": (btn) => deleteSale(btn.dataset.id),
  tab(btn) {
    if (btn.dataset.view === "urunler") renderProducts();
    showView(btn.dataset.view);
  },
  category(btn) {
    state.category = btn.dataset.id;
    state.query = "";
    $("search").value = "";
    renderProducts();
    window.scrollTo(0, 0);
  },
};

document.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-action]");
  if (!btn || btn.disabled || performance.now() < ignoreClicksUntil) return;
  actions[btn.dataset.action]?.(btn);
});

// `?.`: yayından hemen sonra önbellekten eski index.html (formsuz) ile yeni
// app.js gelebiliyor; o açılışta uygulama kordajsız ama çalışır kalsın.
let kordajSubmitUntil = 0;
$("kordaj-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (performance.now() < Math.max(ignoreClicksUntil, kordajSubmitUntil)) return;
  const price = parseLira($("kordaj-price").value);
  const error = $("kordaj-error");
  if (!(price >= 1 && price <= KORDAJ_MAX_PRICE)) {
    error.textContent = `Ücreti tam lira yazın (1–${formatTL(KORDAJ_MAX_PRICE).replace(" ₺", "")}).`;
    error.hidden = false;
    $("kordaj-price").focus();
    return;
  }
  setCart(addKordaj(state.cart, { price, note: $("kordaj-note").value }, `kordaj:${crypto.randomUUID()}`));
  event.currentTarget.reset();
  error.hidden = true;
  // Çift dokunmanın ikincisi boşalmış formu gönderip sahte hata göstermesin.
  // Yalnız form: hemen ardından sepet çubuğuna dokunmak engellenmez.
  kordajSubmitUntil = performance.now() + GHOST_TAP_MS;
  document.activeElement?.blur(); // klavye kapansın, sepet çubuğu görünsün
  toast("Kordaj sepete eklendi");
});

$("search").addEventListener("input", (event) => {
  state.query = event.target.value;
  renderProducts();
});

// Fotoğraf yüklenemezse önce büyük fotoğrafı dene, o da olmazsa gri kutu.
document.addEventListener(
  "error",
  (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    const fallback = img.dataset.fallback;
    if (fallback && img.src !== fallback && !img.dataset.triedFallback) {
      img.dataset.triedFallback = "1";
      img.src = fallback;
    } else {
      img.classList.add("broken");
      img.removeAttribute("src");
    }
  },
  true,
);

// ── Katalog ─────────────────────────────────────────────────────────────────

async function refreshCatalog() {
  const result = await loadCatalog();
  if (result.ok) {
    state.catalog = result.catalog;
    state.catalogFailed = false;
    if (state.category !== KORDAJ_TAB && !state.catalog.categories.some((c) => c.id === state.category)) {
      state.category = state.catalog.categories[0]?.id ?? state.category;
    }
  } else if (!state.catalog) {
    state.catalogFailed = true;
  }
  renderHeader();
  renderProducts();
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    refreshCatalog();
    if (state.view === "ciro") renderSales();
  }
});

renderAll();
refreshCatalog();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {
    // Service worker yoksa uygulama yine çalışır; yalnız çevrimdışı açılmaz.
  });
}
