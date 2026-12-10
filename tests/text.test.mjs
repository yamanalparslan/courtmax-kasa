import { test } from "node:test";
import assert from "node:assert/strict";
import { formatTL, normalizeTr, escapeHtml, parseLira } from "../src/text.js";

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

test("parseLira: tam lira, yerel yazım", () => {
  assert.equal(parseLira("450"), 450);
  assert.equal(parseLira("1.200"), 1200);
  assert.equal(parseLira(" 1200 ₺ "), 1200);
  for (const bad of ["", "abc", "12,5", "4 5a", "₺"]) assert.ok(Number.isNaN(parseLira(bad)), bad);
});
