// Service worker: uygulama internet olmadan da açılsın.
//
// - Uygulama dosyaları: önce önbellek, arka planda güncelleme
//   (stale-while-revalidate). Yeni sürüm bir sonraki açılışta gelir.
// - data/products.json: önce ağ (güncel fiyat ve stok), ağ yoksa önbellek.
// - Ürün fotoğrafları (static.ticimax.cloud): önce önbellek. <img>
//   crossorigin="anonymous" ile istendiği için yanıt opak değil; opak
//   yanıtlar tarayıcı kotasında çok büyük sayılıyor.

// Uygulama kodu değişen her yayında sürümü artırın: yeni service worker
// dosyaların hepsini birden alır, eski ve yeni modüller karışmaz.
const SHELL = "kasa-shell-v3";
const DATA = "kasa-data";
const IMG = "kasa-img";
const IMG_LIMIT = 400;
const PRODUCTS = "data/products.json";
// İnternet "bağlı ama gitmiyor"sa beklemeden önbellekteki listeyi göster.
const NETWORK_WAIT_MS = 3000;

const SHELL_FILES = [
  "./",
  "index.html",
  "app.css",
  "manifest.webmanifest",
  "src/app.js",
  "src/text.js",
  "src/cart.js",
  "src/sales.js",
  "src/storage.js",
  "src/catalog.js",
  "src/views.js",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  // Ürün listesi de kurulumda alınır: ilk açılıştaki istek service worker
  // devreye girmeden yapılıyor ve önbelleğe girmiyor. Bu olmadan bir kez
  // açılmış uygulama internetsiz açılışta boş liste gösteriyordu.
  const data = caches
    .open(DATA)
    .then((cache) => cache.add(new Request(PRODUCTS, { cache: "no-cache" })))
    .catch(() => {});
  // cache: "reload": tarayıcının HTTP önbelleğinden (GitHub Pages 10 dk)
  // eski dosya alınmasın; yeni sürümün dosyaları hep birlikte gelsin.
  const shell = caches
    .open(SHELL)
    .then((cache) => cache.addAll(SHELL_FILES.map((url) => new Request(url, { cache: "reload" }))));
  event.waitUntil(Promise.all([shell, data]).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  const keep = new Set([SHELL, DATA, IMG]);
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => !keep.has(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

/**
 * Önce ağ; ağ hata verirse ya da NETWORK_WAIT_MS içinde yanıt gelmezse
 * önbellekteki liste. Geç gelen ağ yanıtı yine önbelleğe yazılır.
 */
async function networkFirst(event) {
  const { request } = event;
  const cache = await caches.open(DATA);
  const network = fetch(request).then(async (response) => {
    if (response.ok) await cache.put(request, response.clone());
    return response;
  });
  event.waitUntil(network.catch(() => {}));

  const cached = await cache.match(request, { ignoreSearch: true });
  if (!cached) {
    return network.catch(() => new Response("", { status: 503, statusText: "Çevrimdışı" }));
  }
  const slow = new Promise((resolve) => setTimeout(() => resolve(cached), NETWORK_WAIT_MS));
  return Promise.race([network.catch(() => cached), slow]);
}

async function trimImages(cache) {
  const keys = await cache.keys();
  const extra = keys.length - IMG_LIMIT;
  for (let i = 0; i < extra; i += 1) await cache.delete(keys[i]); // en eski kayıtlar başta
}

async function cacheFirst(request) {
  const cache = await caches.open(IMG);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
    trimImages(cache);
  }
  return response;
}

async function staleWhileRevalidate(event) {
  const cache = await caches.open(SHELL);
  const cached = await cache.match(event.request, { ignoreSearch: true });
  const network = fetch(event.request)
    .then((response) => {
      if (response.ok) cache.put(event.request, response.clone());
      return response;
    })
    .catch(() => cached);
  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  return network;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin && url.pathname.endsWith("/data/products.json")) {
    event.respondWith(networkFirst(event));
  } else if (url.hostname === "static.ticimax.cloud") {
    event.respondWith(cacheFirst(request));
  } else if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(event));
  }
});
