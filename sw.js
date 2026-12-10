// Service worker: uygulama internet olmadan da açılsın.
//
// - Uygulama dosyaları: önce önbellek, arka planda güncelleme
//   (stale-while-revalidate). Yeni sürüm bir sonraki açılışta gelir.
// - data/products.json: önce ağ (güncel fiyat ve stok), ağ yoksa önbellek.
// - Ürün fotoğrafları (static.ticimax.cloud): önce önbellek. <img>
//   crossorigin="anonymous" ile istendiği için yanıt opak değil; opak
//   yanıtlar tarayıcı kotasında çok büyük sayılıyor.

const SHELL = "kasa-shell-v1";
const DATA = "kasa-data";
const IMG = "kasa-img";
const IMG_LIMIT = 400;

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
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting()),
  );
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

async function networkFirst(request) {
  const cache = await caches.open(DATA);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    return cached ?? new Response("", { status: 503, statusText: "Çevrimdışı" });
  }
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
    event.respondWith(networkFirst(request));
  } else if (url.hostname === "static.ticimax.cloud") {
    event.respondWith(cacheFirst(request));
  } else if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(event));
  }
});
