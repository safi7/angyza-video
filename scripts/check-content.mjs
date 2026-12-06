#!/usr/bin/env node
/**
 * Content guard for the public pages (src/content/home.ts and src/content/tasks.ts). Fails (exit 1) when:
 *  - a locale is missing, or a title (with the " | AngCut" suffix) is longer than 60 characters
 *  - a description is outside 110-165 characters, or a title / description is used twice (any page, any locale)
 *  - steps are not exactly 3, or features / tips / FAQ / privacy point counts are out of range
 *  - an icon is not in PAGE_ICONS, a tool is not in TASK_TOOLS, a related slug is unknown or points to itself
 *  - the same FAQ question appears on two pages in one locale
 *  - a banned hype word is used, or a title / h1 has an exclamation mark
 * Run: npm run check:content
 * Optional for drafts: --tasks <file.ts> to check another tasks module, --no-home to skip the home page.
 */
import path from "node:path";
import { pathToFileURL } from "node:url";
import { LOCALES, PAGE_ICONS, TASK_TOOLS } from "../src/content/types.ts";

const args = process.argv.slice(2);
const tasksArg = args.indexOf("--tasks");
const tasksUrl = tasksArg >= 0 ? pathToFileURL(path.resolve(args[tasksArg + 1])).href : "../src/content/tasks.ts";
const { TASK_PAGES } = await import(tasksUrl);
const HOME = args.includes("--no-home") ? null : (await import("../src/content/home.ts")).HOME;

const SUFFIX = " | AngCut";
const BANNED = [
  "revolutionary", "revolutionize", "unleash", "game-changing", "seamless", "cutting-edge", "supercharge",
  "effortless", "delve", "leverage", "robust", "elevate", "magical", "magic",
];
const bannedRe = new RegExp(`(?<![\\p{L}\\p{N}-])(${BANNED.join("|")})(?![\\p{L}\\p{N}-])`, "giu");

const problems = [];
const icons = new Set(PAGE_ICONS);
const tools = new Set(TASK_TOOLS);
const titles = new Map();
const descriptions = new Map();
const faqQuestions = new Map(); // `${locale}\u0000${question}` -> page

const count = (where, name, list, min, max) => {
  const n = Array.isArray(list) ? list.length : 0;
  if (n < min || n > max) problems.push(`${where}: ${name} has ${n}, expected ${min === max ? min : `${min}-${max}`}`);
};

function unique(map, value, where, what) {
  const key = String(value ?? "").trim().toLowerCase();
  if (!key) return problems.push(`${where}: ${what} is empty`);
  if (map.has(key)) problems.push(`${where}: duplicate ${what} (also ${map.get(key)}): "${value}"`);
  else map.set(key, where);
}

function scanStrings(where, value) {
  if (typeof value === "string") {
    for (const m of value.matchAll(bannedRe)) problems.push(`${where}: banned word "${m[1]}"`);
  } else if (Array.isArray(value)) value.forEach((v) => scanStrings(where, v));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => scanStrings(where, v));
}

function checkDescription(where, d) {
  const n = String(d ?? "").length;
  if (n < 110 || n > 165) problems.push(`${where}: description is ${n} characters, expected 110-165`);
  unique(descriptions, d, where, "description");
}

function checkFeatures(where, features, min, max) {
  count(where, "features", features, min, max);
  for (const f of features ?? []) {
    if (!icons.has(f.icon)) problems.push(`${where}: icon "${f.icon}" is not in PAGE_ICONS`);
    if (!f.title || !f.body) problems.push(`${where}: feature without title or body`);
  }
}

function checkSteps(where, steps) {
  count(where, "steps", steps, 3, 3);
  for (const s of steps ?? []) if (!s.title || !s.body) problems.push(`${where}: step without title or body`);
}

function checkFaqs(where, faqs, min, max, page, locale) {
  count(where, "faqs", faqs, min, max);
  const seen = new Set();
  for (const f of faqs ?? []) {
    if (!f.q || !f.a) problems.push(`${where}: FAQ without question or answer`);
    const q = String(f.q ?? "").trim().toLowerCase();
    if (seen.has(q)) problems.push(`${where}: FAQ asked twice on the page: "${f.q}"`);
    seen.add(q);
    const key = `${locale}\u0000${q}`;
    if (faqQuestions.has(key) && faqQuestions.get(key) !== page) {
      problems.push(`${where}: FAQ also on ${faqQuestions.get(key)}: "${f.q}"`);
    } else faqQuestions.set(key, page);
  }
}

function noBang(where, field, text) {
  if (String(text ?? "").includes("!")) problems.push(`${where}: "!" in ${field}`);
}

// Home ----------------------------------------------------------------------------------------
if (HOME) {
  for (const locale of LOCALES) {
    const c = HOME[locale];
    const where = `home [${locale}]`;
    if (!c) {
      problems.push(`${where}: missing locale`);
      continue;
    }
    if (c.title.length > 60) problems.push(`${where}: title is ${c.title.length} characters, max 60`);
    if (!c.title.includes("AngCut")) problems.push(`${where}: title should include AngCut`);
    unique(titles, c.title, where, "title");
    checkDescription(where, c.description);
    noBang(where, "title", c.title);
    noBang(where, "h1", c.h1);
    checkSteps(where, c.steps);
    checkFeatures(where, c.features, 6, 12);
    count(where, "badges", c.badges, 3, 3);
    count(where, "privacyPoints", c.privacyPoints, 3, 5);
    checkFaqs(where, c.faqs, 6, 10, "home", locale);
    scanStrings(where, c);
  }
}

// Task pages ----------------------------------------------------------------------------------
const slugs = new Set();
for (const p of TASK_PAGES) {
  if (slugs.has(p.slug)) problems.push(`/${p.slug}: slug used twice`);
  slugs.add(p.slug);
}
for (const p of TASK_PAGES) {
  const base = `/${p.slug}`;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug)) problems.push(`${base}: slug is not lowercase-with-dashes`);
  if (!tools.has(p.tool)) problems.push(`${base}: tool "${p.tool}" is not in TASK_TOOLS`);
  if (!icons.has(p.icon)) problems.push(`${base}: icon "${p.icon}" is not in PAGE_ICONS`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.updated ?? "")) problems.push(`${base}: updated is not an ISO date`);
  count(base, "related", p.related, 3, 6);
  for (const r of p.related ?? []) {
    if (r === p.slug) problems.push(`${base}: related points to itself`);
    else if (!slugs.has(r)) problems.push(`${base}: related slug "${r}" is unknown`);
  }
  if (new Set(p.related).size !== (p.related ?? []).length) problems.push(`${base}: related has duplicates`);
  for (const locale of LOCALES) {
    const c = p.copy?.[locale];
    const where = `${base} [${locale}]`;
    if (!c) {
      problems.push(`${where}: missing locale`);
      continue;
    }
    const full = c.title + SUFFIX;
    if (full.length > 60) problems.push(`${where}: title with suffix is ${full.length} characters, max 60: "${full}"`);
    unique(titles, c.title, where, "title");
    checkDescription(where, c.description);
    noBang(where, "title", c.title);
    noBang(where, "h1", c.h1);
    for (const k of ["navTitle", "eyebrow", "h1", "intro", "cta"]) if (!c[k]) problems.push(`${where}: ${k} is empty`);
    checkSteps(where, c.steps);
    checkFeatures(where, c.features, 3, 6);
    count(where, "tips", c.tips, 3, 5);
    if (c.guide) {
      count(where, "guide sections", c.guide, 2, 4);
      for (const g of c.guide) {
        if (!g.title) problems.push(`${where}: guide section without a title`);
        count(`${where} guide "${g.title}"`, "paragraphs", g.paragraphs, 1, 3);
        for (const para of g.paragraphs ?? []) if (String(para).length < 120) problems.push(`${where}: guide paragraph under 120 characters: "${String(para).slice(0, 40)}"`);
      }
    }
    checkFaqs(where, c.faqs, 5, 8, p.slug, locale);
    scanStrings(where, c);
  }
}

// Templates -------------------------------------------------------------------------------------
const { TEMPLATE_PAGES, TEMPLATES_INDEX } = await import("../src/content/templates.ts");
const { TEMPLATE_IDS } = await import("../src/engine/templates.ts");
for (const locale of LOCALES) {
  const c = TEMPLATES_INDEX[locale];
  const where = `/templates [${locale}]`;
  if (!c) {
    problems.push(`${where}: missing locale`);
    continue;
  }
  if ((c.title + SUFFIX).length > 60) problems.push(`${where}: title with suffix is too long`);
  unique(titles, c.title, where, "title");
  checkDescription(where, c.description);
  noBang(where, "h1", c.h1);
  scanStrings(where, c);
}
const templateSlugs = new Set();
for (const p of TEMPLATE_PAGES) {
  const base = `/templates/${p.slug}`;
  if (templateSlugs.has(p.slug)) problems.push(`${base}: slug used twice`);
  templateSlugs.add(p.slug);
  if (!TEMPLATE_IDS.includes(p.template)) problems.push(`${base}: template "${p.template}" doesn't exist in the editor`);
  for (const locale of LOCALES) {
    const c = p.copy?.[locale];
    const where = `${base} [${locale}]`;
    if (!c) {
      problems.push(`${where}: missing locale`);
      continue;
    }
    const full = c.title + SUFFIX;
    if (full.length > 60) problems.push(`${where}: title with suffix is ${full.length} characters, max 60: "${full}"`);
    unique(titles, c.title, where, "title");
    checkDescription(where, c.description);
    noBang(where, "title", c.title);
    noBang(where, "h1", c.h1);
    for (const k of ["navTitle", "h1", "intro", "cta"]) if (!c[k]) problems.push(`${where}: ${k} is empty`);
    count(where, "uses", c.uses, 3, 3);
    checkFaqs(where, c.faqs, 3, 5, base, locale);
    scanStrings(where, c);
  }
}

if (problems.length) {
  console.error(`Content check failed (${problems.length}):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log("Content check passed.");
