import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { hubAuthUrl } from "@/lib/hub-auth";
import { toolEnabled } from "@/lib/tool-flag";

const handleI18n = createMiddleware(routing);
const HUB_AUTH_PATHS = new Set(["/login", "/signup", "/forgot-password", "/check-email", "/reset-password"]);

/**
 * 1. /en/* → /* (English has no prefix).
 * 2. Sign in lives on angyza.com: local auth paths 308 to the hub with `next` back here.
 * 3. Drop the old host-only Supabase cookie name so only the shared sb-angyza-auth remains.
 * 4. While AngCut is switched off in the CRM, /editor (in every language) redirects to the home page. The task
 *    pages, templates and projects list stay open.
 * AngCut needs no account to edit, so no page is protected. Pages read the session in the browser.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }
  const bare = pathname.replace(/^\/(ps|fa)(?=\/|$)/, "") || "/";
  if (HUB_AUTH_PATHS.has(bare)) {
    const next = new URL("/editor", request.nextUrl.origin).toString();
    return NextResponse.redirect(hubAuthUrl(bare.slice(1) as "login", next), 308);
  }
  if ((bare === "/editor" || bare.startsWith("/editor/")) && !(await toolEnabled("angcut"))) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(0, pathname.length - bare.length) || "/";
    url.search = "";
    return NextResponse.redirect(url, 307);
  }
  const response = handleI18n(request);
  for (const c of request.cookies.getAll()) {
    if (/^sb-[a-z0-9]+-auth-token(\.\d+)?$/i.test(c.name)) response.cookies.set(c.name, "", { path: "/", maxAge: 0 });
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|auth|_next|_vercel|fonts|brand|.*\\..*).*)"],
};
