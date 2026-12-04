import { brand } from "./brand";

/**
 * Absolute site URL, used for canonical tags, the sitemap, Open Graph and JSON-LD.
 * Set NEXT_PUBLIC_SITE_URL in each environment. A Vercel production build never uses a
 * localhost value (a copied .env.local); it falls back to the real domain instead.
 */
function resolveSiteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const isLocal = !configured || /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(configured);
  if (configured && !(isLocal && process.env.VERCEL_ENV === "production")) return configured;
  return `https://${brand.domain}`;
}

export const siteUrl = resolveSiteUrl().replace(/\/$/, "");

export function absoluteUrl(path = "/") {
  return `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

export const routes = {
  home: "/",
  editor: "/editor",
  projects: "/projects",
} as const;

/** Help docs for AngCut live on the hub. */
export const docsUrl = `https://www.${brand.parentDomain}/docs/angcut`;

/** Contact address shown on the site. Override with NEXT_PUBLIC_SUPPORT_EMAIL until hello@angyza.com receives mail. */
export const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || `hello@${brand.parentDomain}`;
