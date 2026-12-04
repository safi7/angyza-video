#!/usr/bin/env node
/**
 * Brand guard. Fails (exit 1) when:
 *  1. A color token in src/app/globals.css differs from src/config/brand.ts.
 *  2. A hex color appears in src/ outside the allowed token files.
 *  3. The product name is written wrongly (ANGYZA AI, Angyza.ai, AngyzaAI).
 *  4. A Tailwind default palette color (bg-blue-500, text-gray-600...) is used instead of a token.
 *  5. An old brand colour from before the Sunset kit (#5B4BFF, #4A3AE8, #FF6B4A) appears outside the video palette.
 * AngCut: names, tokens and palette rules are the same as in the other Angyza repos.
 * Run: npm run check:brand   (also part of npm run check)
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { brand } from "../src/config/brand.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "src");

// Files allowed to contain hex colors.
const HEX_ALLOWED = new Set([
  "src/app/globals.css", // the CSS tokens
  "src/config/brand.ts", // the same tokens for non-CSS code (OG images, manifest)
  "src/config/video-palette.ts", // colours users pick for their own videos
]);

const problems = [];

// 1. Token parity -------------------------------------------------------------------------
const css = await readFile(path.join(src, "app/globals.css"), "utf8");
for (const [name, hex] of Object.entries(brand.colors)) {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{3,8})\\s*;`));
  if (!m) problems.push(`globals.css is missing --${name} (brand.ts has ${hex})`);
  else if (m[1].toLowerCase() !== hex.toLowerCase()) problems.push(`--${name} is ${m[1]} in globals.css but ${hex} in brand.ts`);
}
// Only the Sunset kit colours may be hex values in globals.css; everything else is derived with color-mix().
const kitHex = new Set(Object.values(brand.colors).map((h) => h.toLowerCase()));
for (const m of css.matchAll(/#[0-9a-fA-F]{6}\b/g)) if (!kitHex.has(m[0].toLowerCase())) problems.push(`globals.css: ${m[0]} is not a brand kit colour`);

// 2-4. Scan source files ---------------------------------------------------------------------
async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else if (/\.(tsx?|css|mjs|js)$/.test(entry.name)) yield p;
  }
}

const HEX = /(^|[\s"'`(:,=])#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![0-9a-zA-Z_-])/g;
const BAD_NAME = /\b(ANGYZA AI|Angyza\.ai|AngyzaAI|Angyza Ai|ANGCUT|Angcut|Ang Cut|AngCut AI|Angyza Video)\b/;
const TW_PALETTE =
  /\b(?:bg|text|border|ring|fill|stroke|from|via|to|outline|decoration|divide|placeholder|shadow|accent|caret)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white)(?:-\d{2,3})?\b/;

for await (const file of walk(src)) {
  const rel = path.relative(root, file).split(path.sep).join("/");
  const text = await readFile(file, "utf8");
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    if (line.includes("brand-check-ignore")) return;
    const where = `${rel}:${i + 1}`;
    if (!HEX_ALLOWED.has(rel)) {
      for (const m of line.matchAll(HEX)) problems.push(`${where} hardcoded hex ${m[0].trim()}; use a brand token`);
    }
    if (!HEX_ALLOWED.has(rel) && /#5B4BFF|#4A3AE8|#FF6B4A/i.test(line)) problems.push(`${where} old brand colour; use the Sunset tokens (docs/brand.md)`);
    if (BAD_NAME.test(line)) problems.push(`${where} write the names as "AngCut" and "Angyza AI"`);
    if (/\.(tsx|ts)$/.test(rel) && TW_PALETTE.test(line)) {
      problems.push(`${where} Tailwind palette color "${line.match(TW_PALETTE)[0]}"; use a token class (bg-brand, text-muted...)`);
    }
  });
}

if (problems.length) {
  console.error(`Brand check failed (${problems.length}):\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log("Brand check passed.");
