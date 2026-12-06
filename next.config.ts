import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") ?? "";
const isProd = process.env.NODE_ENV === "production";

/**
 * Content Security Policy (same approach as the other Angyza sites).
 * - Enforced: directives that can't break a page.
 * - Report-only: the full allow list. Move it to enforced once a few days pass with no reports.
 * AngCut processes media in the browser: blob: and data: are needed for media, workers and wasm encoders.
 * No cross-origin isolation (COOP/COEP): it would break GTM and the shared consent banner (docs/PRD.md 6.2).
 */
const enforcedCsp = [
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self' https://*.angyza.com https://angyza.com",
].join("; ");

const fullCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isProd ? "" : " 'unsafe-eval'"} https://www.googletagmanager.com https://cdn.jsdelivr.net`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  ["connect-src 'self' blob: data:", supabaseUrl, "https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.angyza.com https://angyza.com",
    // In-browser models (pinned revisions on the Hugging Face hub; files redirect to its CDN) and the ONNX runtime.
    "https://huggingface.co https://*.huggingface.co https://*.hf.co https://cdn.jsdelivr.net"]
    .filter(Boolean)
    .join(" "),
  "worker-src 'self' blob:",
  "frame-src https://www.googletagmanager.com",
  "media-src 'self' blob: data:",
  "manifest-src 'self'",
  enforcedCsp,
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  // Recording (Phase 2) needs the camera, microphone and screen capture on this site only.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), display-capture=(self), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Content-Security-Policy", value: enforcedCsp },
  { key: "Content-Security-Policy-Report-Only", value: fullCsp },
  { key: "Access-Control-Allow-Origin", value: (process.env.NEXT_PUBLIC_SITE_URL || "https://video.angyza.com").replace(/\/$/, "") },
];

const nextConfig: NextConfig = {
  experimental: {
    // Scope hoisting inlined mediabunny's entry (it has side effects) into two merged modules, so it ran twice
    // ("Mediabunny was loaded twice"). Keep it off until that's fixed in Turbopack.
    turbopackScopeHoisting: false,
  },
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    return [
      { source: "/privacy", destination: "https://www.angyza.com/privacy", permanent: true },
      { source: "/terms", destination: "https://www.angyza.com/terms", permanent: true },
      { source: "/cookies", destination: "https://www.angyza.com/cookies", permanent: true },
      { source: "/help", destination: "https://www.angyza.com/docs/angcut", permanent: false },
    ];
  },
  async rewrites() {
    return [
      { source: "/apple-touch-icon.png", destination: "/brand/apple-touch-icon.png" },
      { source: "/apple-touch-icon-precomposed.png", destination: "/brand/apple-touch-icon.png" },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/fonts/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // The service worker must update as soon as a new deploy ships.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: "/" }] },
    ];
  },
};

export default withNextIntl(nextConfig);
