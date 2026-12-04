import type { Metadata } from "next";
import { brand, pageTitle } from "@/config/brand";

const DEFAULT_IMAGE = { url: "/brand/og-default.png", width: 1200, height: 630, alt: brand.tagline };

/**
 * Metadata for one page: title, description, canonical, Open Graph and Twitter
 * all point at the same path. Next.js replaces (not merges) openGraph from the
 * layout, so every page builds the full set here.
 *
 * `title` is the page name ("Sign in"); the layout adds " | AngCut".
 * Pass `absoluteTitle` to use a title as is (the home page).
 * Pages with their own `opengraph-image.tsx` pass `fileImage` so Next.js uses that file.
 */
export function pageMetadata({
  title,
  absoluteTitle,
  description,
  path,
  noindex = false,
  fileImage = false,
  languages,
  openGraphLocale = "en_US",
}: {
  title?: string;
  absoluteTitle?: string;
  description: string;
  path?: string;
  noindex?: boolean;
  fileImage?: boolean;
  /** hreflang code -> path. Include "x-default" when there is an English URL. */
  languages?: Record<string, string>;
  openGraphLocale?: string;
}): Metadata {
  const fullTitle = absoluteTitle ?? pageTitle(title);
  return {
    title: absoluteTitle ? { absolute: absoluteTitle } : title,
    description,
    ...(path
      ? { alternates: { canonical: path, ...(languages ? { languages } : {}) } }
      : languages
        ? { alternates: { languages } }
        : {}),
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: "website",
      siteName: brand.name,
      locale: openGraphLocale,
      title: fullTitle,
      description,
      ...(path ? { url: path } : {}),
      ...(fileImage ? {} : { images: [DEFAULT_IMAGE] }),
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, ...(fileImage ? {} : { images: [DEFAULT_IMAGE.url] }) },
  };
}
