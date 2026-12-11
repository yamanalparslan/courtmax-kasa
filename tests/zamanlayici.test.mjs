import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../zamanlayici/src/index.js";
import { WORKFLOW_URL, startScrape } from "../zamanlayici/src/github.js";

function fakeFetch(status, body = "") {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init });
    return { ok: status >= 200 && status < 300, status, text: async () => body };
  };
  return { fn, calls };
}

test("zamanlayıcı: GitHub'da scrape.yml iş akışını main için başlatır", async () => {
  const { fn, calls } = fakeFetch(204);
  await startScrape("tkn", fn);
  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    "https://api.github.com/repos/yamanalparslan/courtmax-kasa/actions/workflows/scrape.yml/dispatches",
  );
  assert.equal(WORKFLOW_URL, calls[0].url);
  const { method, headers, body } = calls[0].init;
  assert.equal(method, "POST");
  assert.equal(headers.Authorization, "Bearer tkn");
  assert.equal(headers.Accept, "application/vnd.github+json");
  assert.ok(headers["User-Agent"], "GitHub API User-Agent ister");
  assert.deepEqual(JSON.parse(body), { ref: "main" });
});

test("zamanlayıcı: GitHub reddederse hata verir", async () => {
  const { fn } = fakeFetch(401, '{"message":"Bad credentials"}');
  await assert.rejects(startScrape("eski", fn), /HTTP 401.*Bad credentials/);
});

test("zamanlayıcı: token yoksa GitHub'a gitmez", async () => {
  const { fn, calls } = fakeFetch(204);
  await assert.rejects(startScrape(undefined, fn), /GITHUB_TOKEN/);
  assert.equal(calls.length, 0);
});

test("zamanlayıcı: token hatasında yeniden denemez, sunucu hatasında dener", async () => {
  const realFetch = globalThis.fetch;
  try {
    for (const [status, expectNoRetry] of [[401, true], [403, true], [404, true], [502, false]]) {
      globalThis.fetch = fakeFetch(status).fn;
      let noRetry = false;
      const controller = { cron: "x", scheduledTime: 0, noRetry: () => { noRetry = true; } };
      await assert.rejects(worker.scheduled(controller, { GITHUB_TOKEN: "t" }, {}), /HTTP/);
      assert.equal(noRetry, expectNoRetry, `HTTP ${status}`);
    }
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("zamanlayıcı: giriş modülü yalnız Worker işleyicisini dışa aktarır", async () => {
  // Cloudflare her dışa aktarımı işleyici sayar; metin dışa aktarımı Worker'ı açılmaz yapıyordu.
  const entry = await import("../zamanlayici/src/index.js");
  assert.deepEqual(Object.keys(entry), ["default"]);
  assert.equal(typeof entry.default.scheduled, "function");
});

test("zamanlayıcı: cron 07:30–21:30 Türkiye saatinde iki saatte bir", () => {
  const text = readFileSync(new URL("../zamanlayici/wrangler.jsonc", import.meta.url), "utf8");
  const config = JSON.parse(text.replace(/^\s*\/\/.*$/gm, ""));
  assert.equal(config.triggers.crons.length, 1);
  const [minute, hours, ...rest] = config.triggers.crons[0].split(" ");
  assert.equal(minute, "30");
  assert.deepEqual(rest, ["*", "*", "*"]);
  // Cloudflare cron UTC'dir; Türkiye UTC+3.
  const trHours = hours.split(",").map((h) => Number(h) + 3);
  assert.deepEqual(trHours, [7, 9, 11, 13, 15, 17, 19, 21]);
  assert.equal(config.workers_dev, false, "Worker'ın açık bir adresi olmasın");
});
