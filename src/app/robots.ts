import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  // Keep preview deployments out of search results.
  const production = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : true;
  if (!production) return { rules: [{ userAgent: "*", disallow: "/" }] };
  // /editor and /projects carry noindex and hold nothing for search; /api is not a page.
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/editor", "/projects", "/ps/editor", "/ps/projects", "/fa/editor", "/fa/projects"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
