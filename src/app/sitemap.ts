import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/config/site";
import { TASK_PAGES } from "@/content/tasks";
import { LOCALES } from "@/content/types";
import { hreflang, localePath } from "@/lib/structured-data";

const HOME_UPDATED = "2026-12-05";

function alternates(path: string) {
  return { languages: Object.fromEntries(Object.entries(hreflang(path)).map(([code, p]) => [code, absoluteUrl(p)])) };
}

/** Public pages in every locale. /editor and /projects are noindex and left out. */
export default function sitemap(): MetadataRoute.Sitemap {
  const home = LOCALES.map((l) => ({
    url: absoluteUrl(localePath(l)),
    lastModified: HOME_UPDATED,
    changeFrequency: "weekly" as const,
    priority: l === "en" ? 1 : 0.9,
    alternates: alternates("/"),
  }));
  const tasks = TASK_PAGES.flatMap((p) =>
    LOCALES.map((l) => ({
      url: absoluteUrl(localePath(l, `/${p.slug}`)),
      lastModified: p.updated,
      changeFrequency: "monthly" as const,
      priority: l === "en" ? 0.8 : 0.7,
      alternates: alternates(`/${p.slug}`),
    })),
  );
  return [...home, ...tasks];
}
