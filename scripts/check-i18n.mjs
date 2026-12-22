#!/usr/bin/env node
/**
 * Lightweight i18n QA for RustonOS (no dependencies).
 * - duplicate keys inside a dictionary
 * - Russian source keys used by the UI that are missing from English (the runtime fallback language)
 * - placeholder mismatches ({name}, {n}, …) between a source key and its translation
 * - per-locale coverage summary + optional --strict (requires every locale to be complete)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const msgDir = path.join(root, "src/i18n/messages");
const strict = process.argv.includes("--strict");

const CORE = {
  ru: "ru.ts",
  en: "en.ts",
  de: "de.ts",
  fr: "fr.ts",
  es: "es.ts",
  "pt-BR": "pt-BR.ts",
  pl: "pl.ts",
  tr: "tr.ts",
  "zh-CN": "zh-CN.ts",
  "ja-JP": "ja-JP.ts",
  ar: "ar.ts",
};
const EXTRA = {
  en: "en-apps.ts",
  de: "de-apps.ts",
  fr: "fr-apps.ts",
  es: "es-apps.ts",
  "pt-BR": "pt-BR-apps.ts",
  pl: "pl-apps.ts",
  tr: "tr-apps.ts",
  "zh-CN": "zh-CN-apps.ts",
  "ja-JP": "ja-JP-apps.ts",
  ar: "ar-apps.ts",
};

const lineRe = /^\s*"((?:\\.|[^"\\])*)"\s*:\s*"((?:\\.|[^"\\])*)"\s*,?\s*$/gm;

function unquote(raw) {
  try {
    return JSON.parse(`"${raw}"`);
  } catch {
    return raw;
  }
}

function parseFile(file) {
  const full = path.join(msgDir, file);
  if (!fs.existsSync(full)) return { entries: [], duplicates: [] };
  const text = fs.readFileSync(full, "utf8");
  const entries = [];
  for (const m of text.matchAll(lineRe)) {
    entries.push([unquote(m[1]), unquote(m[2])]);
  }
  const seen = new Map();
  const duplicates = [];
  for (const [k] of entries) {
    seen.set(k, (seen.get(k) || 0) + 1);
    if (seen.get(k) === 2) duplicates.push(k);
  }
  return { entries, duplicates };
}

function placeholders(s) {
  return [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
}

const dicts = {};
const problems = [];
const warnings = [];

for (const [locale, file] of Object.entries(CORE)) {
  const core = parseFile(file);
  const extra = EXTRA[locale] ? parseFile(EXTRA[locale]) : { entries: [], duplicates: [] };
  for (const d of [...core.duplicates, ...extra.duplicates]) {
    problems.push(`duplicate key in ${locale}: ${JSON.stringify(d)}`);
  }
  const map = Object.fromEntries(core.entries);
  for (const [k, v] of extra.entries) {
    if (k in map) {
      warnings.push(`key overridden by ${EXTRA[locale]}: ${JSON.stringify(k)}`);
    }
    map[k] = v;
  }
  dicts[locale] = map;
}

// Keys the UI asks for via t("…", …) in TSX files.
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : [p];
  });
}
const usedKeys = new Set();
for (const file of walk(path.join(root, "src")).filter((f) => f.endsWith(".tsx"))) {
  const text = fs.readFileSync(file, "utf8");
  for (const m of text.matchAll(/\bt\("((?:\\.|[^"\\])*)"?/g)) {
    usedKeys.add(unquote(m[1]));
  }
}

// English is the runtime fallback: it must cover every key the UI uses.
for (const key of usedKeys) {
  if (!(key in dicts.en)) problems.push(`English is missing a used key: ${JSON.stringify(key)}`);
}

// Placeholder parity for every translation.
for (const [locale, map] of Object.entries(dicts)) {
  if (locale === "ru") continue;
  for (const [key, value] of Object.entries(map)) {
    const need = placeholders(key);
    if (!need.length) continue;
    const got = placeholders(value);
    const missing = need.filter((p) => !got.includes(p));
    if (missing.length) {
      problems.push(
        `${locale}: ${JSON.stringify(key)} → missing placeholder(s) ${missing.map((p) => `{${p}}`).join(", ")} in ${JSON.stringify(value)}`,
      );
    }
  }
}

const total = Object.keys(dicts.en).length;
console.log("RustonOS i18n check");
console.log("───────────────────");
for (const locale of Object.keys(CORE)) {
  if (locale === "ru") {
    console.log(`ru     source language (${Object.keys(dicts.ru).length} intent overrides)`);
    continue;
  }
  const have = Object.keys(dicts[locale]).length;
  const pct = Math.round((have / total) * 100);
  console.log(`${locale.padEnd(6)} ${String(have).padStart(3)} / ${total} entries (${pct}%)`);
}
console.log(`UI keys requested via t(): ${usedKeys.size}`);

if (warnings.length) {
  console.log(`\nWarnings (${warnings.length}):`);
  for (const w of warnings) console.log(`  • ${w}`);
}

// Translations are allowed to fall back to English while a locale is being completed,
// unless --strict is passed.
const incomplete = Object.entries(dicts)
  .filter(([locale, map]) => locale !== "ru" && Object.keys(map).length < total)
  .map(([locale, map]) => `${locale} (${total - Object.keys(map).length} missing)`);
if (strict && incomplete.length) {
  problems.push(`incomplete locales: ${incomplete.join(", ")}`);
}

if (problems.length) {
  console.error(`\nProblems (${problems.length}):`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  process.exit(1);
}

if (!strict && incomplete.length) {
  console.log(`\nEnglish fallback still used for: ${incomplete.join(", ")}`);
  console.log("Run with --strict to require complete dictionaries.");
}
console.log("\n✓ No structural i18n problems found.");
