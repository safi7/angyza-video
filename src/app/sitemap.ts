import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/config/site";
import { TASK_PAGES } from "@/content/tasks";
import { TEMPLATE_PAGES } from "@/content/templates";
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
  const templates = [
    ...LOCALES.map((l) => ({
      url: absoluteUrl(localePath(l, "/templates")),
      lastModified: HOME_UPDATED,
      changeFrequency: "monthly" as const,
      priority: l === "en" ? 0.7 : 0.6,
      alternates: alternates("/templates"),
    })),
    ...TEMPLATE_PAGES.flatMap((p) =>
      LOCALES.map((l) => ({
        url: absoluteUrl(localePath(l, `/templates/${p.slug}`)),
        lastModified: p.updated,
        changeFrequency: "monthly" as const,
        priority: l === "en" ? 0.6 : 0.5,
        alternates: alternates(`/templates/${p.slug}`),
      })),
    ),
  ];
  return [...home, ...tasks, ...templates];
}
