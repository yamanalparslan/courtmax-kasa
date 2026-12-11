/**
 * CourtMax liste sayfalarını kazıyıp `data/products.json` yazar.
 *
 * Liste sayfaları ürünleri JavaScript ile kuruyor; ham HTML'de ürün kartı
 * yok. Bu yüzden her sayfa başsız Chrome ile render ediliyor. Render
 * kodu `courtmax-padel/scripts/scrape-courtmax.mjs`'ten alındı; oradaki
 * gözlemler (Chrome 152+ kapanmıyor, bazen boş DOM veriyor) burada da geçerli.
 *
 * Ad, marka, fiyat ve fotoğraf karttan gelir. CourtMax stoğu biten ürünü
 * listeden çıkardığı için listede olan ürün stokta demek (tasarım 7.5).
 *
 * Yalnız ayakkabıların ürün sayfasına da gidilir: stoktaki numaralar orada
 * (düz HTML, Chrome gerekmez; scripts/lib/sizes.mjs). Bir sayfa okunamazsa
 * o ayakkabının önceki numaraları kalır; numaralar kazımayı hiç durdurmaz.
 *
 * Kötü kazımada (boş kategori, yarıdan fazla düşüş, fiyatsız kart oranı)
 * dosyaya dokunulmaz ve süreç 1 ile çıkar; dünkü dosya yayında kalır.
 *
 * Kullanım: node scripts/scrape.mjs
 */

import { readFile, writeFile, rename } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

import { parseCards } from "./lib/parse.mjs";
import { SOURCES, CATEGORIES, buildCatalog, checkGate } from "./lib/catalog.mjs";
import { SHOE_CATEGORIES, parseSizes, attachSizes } from "./lib/sizes.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT_FILE = path.join(ROOT, "data", "products.json");
const ORIGIN = "https://www.courtmax.com.tr";
const MAX_PAGES = 12;

// ── Tarayıcı (courtmax-padel'den) ──────────────────────────────────────────

function browserPath() {
  if (process.env.BROWSER_PATH) return process.env.BROWSER_PATH;
  const candidates = [
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ];
  return candidates.find((p) => existsSync(p));
}

/**
 * Sayfayı başsız tarayıcıda render edip DOM'u döndürür.
 *
 * Her çağrı ayrı profil dizini kullanıyor: aynı profili paylaşan iki örnek
 * birbirini kilitliyor. Güncel Chrome `--dump-dom` sonrası kapanmıyor; bu
 * yüzden sabit süre sonunda SIGKILL ile kapatılıp o ana kadarki çıktı
 * kullanılıyor.
 */
const RENDER_TIMEOUT_MS = 15_000;

function renderDom(url, label, timeoutMs = RENDER_TIMEOUT_MS) {
  const exe = browserPath();
  if (!exe) {
    throw new Error("Tarayıcı bulunamadı. BROWSER_PATH ortam değişkenine Chrome/Edge yolunu verin.");
  }

  return new Promise((resolve, reject) => {
    const child = spawn(
      exe,
      [
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--virtual-time-budget=25000",
        `--user-data-dir=${path.join(tmpdir(), "kasa-scrape", label)}`,
        "--dump-dom",
        url,
      ],
      { stdio: ["ignore", "pipe", "ignore"] },
    );

    const chunks = [];
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(Buffer.concat(chunks).toString("utf8"));
    };

    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      finish();
    }, timeoutMs);

    child.stdout.on("data", (c) => chunks.push(c));
    child.on("error", (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", finish);
  });
}

/**
 * Ürün listesi gelene kadar render eder. Boş render "sayfa bitti" demek
 * değil: Chrome bazen hiçbir şey yazmıyor. Süre her denemede uzuyor
 * (15 → 30 → 45 sn); hepsi boşsa hata.
 */
const RENDER_ATTEMPTS = 3;

async function renderCategoryPage(url, label) {
  for (let attempt = 1; attempt <= RENDER_ATTEMPTS; attempt += 1) {
    const dom = await renderDom(url, `${label}-${attempt}`, RENDER_TIMEOUT_MS * attempt);
    if (dom.includes("productName detailUrl")) return dom;
    console.log(`  ${label}: ürün listesi gelmedi (deneme ${attempt}/${RENDER_ATTEMPTS})`);
  }
  throw new Error(`Kategori sayfası render edilemedi: ${url}`);
}

// ── Kazıma ──────────────────────────────────────────────────────────────────

const counts = { noPrice: 0, soldOut: 0, total: 0 };

async function collect(basePath) {
  const cards = [];
  const seen = new Set();
  const label = basePath.replace(/\W+/g, "");

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const url = page === 1 ? `${ORIGIN}${basePath}` : `${ORIGIN}${basePath}?sayfa=${page}`;
    const parsed = parseCards(await renderCategoryPage(url, `${label}-${page}`));

    counts.noPrice += parsed.skipped.noPrice;
    counts.soldOut += parsed.skipped.soldOut;
    counts.total += parsed.total;

    const fresh = parsed.cards.filter((c) => !seen.has(c.id));
    for (const c of fresh) {
      seen.add(c.id);
      cards.push(c);
    }
    console.log(`  ${basePath} sayfa ${page}: ${parsed.cards.length} kart, ${fresh.length} yeni`);

    // Ticimax son sayfadan sonra aynı içeriği tekrar veriyor; sayfa
    // sayısına güvenilmiyor, yeni ürün gelmeyince duruluyor.
    if (fresh.length === 0) break;
  }

  return cards;
}

/** Ayakkabı sayfalarını sırayla çeker. Okunamayan sayfa: `null`. */
async function fetchSizes(products) {
  const fetched = new Map();
  for (const p of products) {
    try {
      const res = await fetch(`${ORIGIN}${p.id}`, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(20_000),
      });
      fetched.set(p.id, res.ok ? parseSizes(await res.text()) : null);
    } catch {
      fetched.set(p.id, null);
    }
  }
  return fetched;
}

async function readPrevious() {
  try {
    return JSON.parse(await readFile(OUT_FILE, "utf8"));
  } catch {
    return null;
  }
}

async function main() {
  const pages = {};
  for (const { path: p } of SOURCES) {
    console.log(`${p} kazınıyor…`);
    pages[p] = await collect(p);
  }

  const previous = await readPrevious();
  const built = buildCatalog(pages, new Date().toISOString());
  const shoes = built.products.filter((p) => p.categories.some((c) => SHOE_CATEGORIES.includes(c)));
  console.log(`${shoes.length} ayakkabının numaraları okunuyor…`);
  const fetched = await fetchSizes(shoes);
  const next = attachSizes(built, fetched, previous);
  const read = shoes.filter((p) => fetched.get(p.id) !== null).length;
  const kept = shoes.filter((p) => fetched.get(p.id) === null && next.products.find((x) => x.id === p.id)?.sizes).length;
  console.log(`Numaralar: ${read}/${shoes.length} ayakkabı sayfası okundu, ${kept} önceki veriden.`);

  const gate = checkGate(previous, next, counts);

  for (const { id, name } of CATEGORIES) {
    console.log(`${name}: ${next.products.filter((x) => x.categories.includes(id)).length} ürün`);
  }
  console.log(
    `Toplam ${next.products.length} ürün; kart ${counts.total}, fiyatsız ${counts.noPrice}, tükenmiş ${counts.soldOut}.`,
  );

  if (!gate.ok) {
    console.error("Güvenlik kapısı geçilemedi, dosya yazılmadı:");
    for (const r of gate.reasons) console.error(`  - ${r}`);
    process.exit(1);
  }

  const tmp = `${OUT_FILE}.tmp`;
  await writeFile(tmp, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  await rename(tmp, OUT_FILE);
  console.log(`${path.relative(ROOT, OUT_FILE)} yazıldı.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
