#!/usr/bin/env node
/**
 * AngCut: copies the Sunset brand kit files this app uses into public/brand and src/app, then renders the
 * default Open Graph image (public/brand/og-default.png) from the brand fonts and mark.
 *
 *   npm run brand:sync                    # kit at ../angyza-brand-kit-sunset
 *   BRAND_KIT=/path/to/kit npm run brand:sync
 *
 * Never edit the copied files by hand: change the kit and run this again.
 */
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement as h } from "react";
import { ImageResponse } from "next/og.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const kit = process.env.BRAND_KIT ?? path.resolve(root, "../angyza-brand-kit-sunset");
const out = path.join(root, "public/brand");
await mkdir(out, { recursive: true });

const FILES = {
  "logo/mark.svg": "mark.svg",
  "logo/mark-flat.svg": "mark-flat.svg",
  "logo/mark-mono-white.svg": "mark-mono-white.svg",
  "logo/mark-mono-ink.svg": "mark-mono-ink.svg",
  "logo/lockup-light.svg": "lockup-light.svg",
  "logo/lockup-dark.svg": "lockup-dark.svg",
  "logo/mark-512.png": "mark-512.png",
  "logo/app-icon-light-512.png": "app-icon-light-512.png",
  "web/icon-192.png": "icon-192.png",
  "web/icon-512.png": "icon-512.png",
  "web/apple-touch-icon.png": "apple-touch-icon.png",
  "web/favicon.svg": "favicon.svg",
  "web/favicon-32.png": "favicon-32.png",
  "social/avatar/avatar-light-400.png": "avatar-light-400.png",
};
// Older file names the app and Supabase emails link to.
const ALIASES = { "icon.svg": "web/favicon.svg", "logo.svg": "logo/lockup-light.svg", "favicon.ico": "web/favicon.ico", "icon-maskable-512.png": "web/icon-512.png" };
for (const [from, to] of Object.entries(FILES)) await copyFile(path.join(kit, from), path.join(out, to));
for (const [to, from] of Object.entries(ALIASES)) await copyFile(path.join(kit, from), path.join(out, to));
await copyFile(path.join(kit, "web/favicon.ico"), path.join(root, "src/app/favicon.ico"));
await copyFile(path.join(kit, "web/favicon.svg"), path.join(root, "src/app/icon.svg"));
await copyFile(path.join(kit, "web/apple-touch-icon.png"), path.join(root, "src/app/apple-icon.png"));

// Default OG image (used where a page has no image of its own).
const { brand } = await import("../src/config/brand.ts");
const c = brand.colors;
const [semibold, regular, mark] = await Promise.all([
  readFile(path.join(root, "src/assets/fonts/Sora-SemiBold.woff")),
  readFile(path.join(root, "src/assets/fonts/Sora-Regular.woff")),
  readFile(path.join(out, "mark-512.png")),
]);
const gradient = `linear-gradient(135deg, ${c["sunset-1"]} 0%, ${c["sunset-2"]} 55%, ${c["sunset-3"]} 100%)`;
const el = h(
  "div",
  { style: { width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, fontFamily: "Sora", color: c.ink, background: `radial-gradient(circle at 85% 10%, ${c["glow-peach"]}, ${c["glow-peach"]}00 50%), radial-gradient(circle at 100% 100%, ${c["glow-blush"]}, ${c["glow-blush"]}00 50%), ${c.cream}` } },
  h("div", { style: { display: "flex", alignItems: "center", gap: 16 } }, h("img", { src: `data:image/png;base64,${mark.toString("base64")}`, width: 72, height: 72 }), h("div", { style: { display: "flex", fontSize: 42, fontWeight: 600, letterSpacing: -0.6 } }, "Ang", h("span", { style: { backgroundImage: gradient, backgroundClip: "text", color: "transparent" } }, "Cut"))),
  h(
    "div",
    { style: { display: "flex", flexDirection: "column" } },
    h("div", { style: { fontSize: 72, fontWeight: 600, letterSpacing: -1.6, lineHeight: 1.08 } }, "Edit videos in your browser."),
    h("div", { style: { display: "flex", fontSize: 72, fontWeight: 600, letterSpacing: -1.6, lineHeight: 1.08, backgroundImage: gradient, backgroundClip: "text", color: "transparent" } }, "Free, with no watermark."),
    h("div", { style: { fontSize: 30, color: c.muted, marginTop: 24 } }, "Trim, cut, merge, add text and music. Nothing is uploaded."),
  ),
  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } }, h("div", { style: { fontSize: 26, fontWeight: 600 } }, brand.domain), h("div", { style: { display: "flex", backgroundImage: gradient, color: c.surface, fontSize: 26, fontWeight: 600, padding: "14px 34px", borderRadius: 9999 } }, "Open the editor")),
);
const img = new ImageResponse(el, { width: 1200, height: 630, fonts: [{ name: "Sora", data: semibold, weight: 600 }, { name: "Sora", data: regular, weight: 400 }] });
await writeFile(path.join(out, "og-default.png"), Buffer.from(await img.arrayBuffer()));
console.log(`Brand kit synced from ${path.relative(root, kit)} and og-default.png rendered.`);
