import { brand } from "@/config/brand";
import { absoluteUrl } from "@/config/site";
import type { Locale } from "@/content/types";

/** Path of a page in a locale: "/trim-video", "/ps/trim-video". Home is "" + "/" -> "/", "/ps", "/fa". */
export function localePath(locale: Locale, path = "/") {
  if (locale === "en") return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** hreflang map for a page that exists in every locale. */
export function hreflang(path = "/") {
  return {
    en: localePath("en", path),
    ps: localePath("ps", path),
    "fa-AF": localePath("fa", path),
    "x-default": localePath("en", path),
  };
}

export const OG_LOCALE: Record<Locale, string> = { en: "en_US", ps: "ps_AF", fa: "fa_AF" };

const ORG_ID = `https://${brand.parentDomain}/#organization`;

export function webAppJsonLd({ name, description, path, locale, features }: { name: string; description: string; path: string; locale: Locale; features?: string[] }) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    description,
    url: absoluteUrl(path),
    applicationCategory: "MultimediaApplication",
    applicationSubCategory: "Video editor",
    operatingSystem: "Any (web browser)",
    browserRequirements: "Requires a recent version of Chrome, Edge, Safari or Firefox",
    inLanguage: locale === "fa" ? "fa-AF" : locale,
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    ...(features?.length ? { featureList: features } : {}),
    publisher: { "@id": ORG_ID },
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: brand.parentName,
    url: `https://www.${brand.parentDomain}`,
    logo: absoluteUrl("/brand/mark-512.png"),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}
