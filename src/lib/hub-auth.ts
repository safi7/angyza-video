import { brand } from "@/config/brand";
import { siteUrl } from "@/config/site";

/** Hub origin for sign-in / sign-out. Override locally with NEXT_PUBLIC_HUB_URL. */
export function hubOrigin() {
  const configured = process.env.NEXT_PUBLIC_HUB_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  if (process.env.NODE_ENV !== "production") return "http://localhost:3200";
  return `https://www.${brand.parentDomain}`;
}

/** Absolute URL on this tool (for `next` after hub sign-in). */
export function absoluteToolUrl(pathAndSearch = "/") {
  if (/^https?:\/\//i.test(pathAndSearch)) return pathAndSearch;
  const path = pathAndSearch.startsWith("/") ? pathAndSearch : `/${pathAndSearch}`;
  return `${siteUrl}${path}`;
}

/** Send the user to the hub auth page, then back here via `next`. */
export function hubAuthUrl(
  path: "login" | "signup" | "forgot-password" | "check-email" | "reset-password",
  nextAbsolute: string,
) {
  const hubPath = path === "reset-password" ? "/forgot-password" : `/${path}`;
  return `${hubOrigin()}${hubPath}?next=${encodeURIComponent(nextAbsolute)}`;
}

export function hubLogoutUrl() {
  return `${hubOrigin()}/logout`;
}
