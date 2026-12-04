import { NextResponse } from "next/server";
import { REGION_COOKIE, REGION_MAX_AGE, regionForCountry } from "@/lib/consent";
import { cookieDomainFor } from "@/lib/supabase/cookie";

/** Sets az_region from Vercel's country header without touching the cached HTML. */
export function GET(request: Request) {
  const region = regionForCountry(request.headers.get("x-vercel-ip-country"));
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const domain = cookieDomainFor(host);
  const current = request.headers.get("cookie")?.match(/(?:^|; )az_region=(consent|default)/)?.[1];
  const response = NextResponse.json({ region });
  response.headers.set("Cache-Control", "private, no-store");
  if (current !== region) {
    response.cookies.set(REGION_COOKIE, region, {
      path: "/",
      maxAge: REGION_MAX_AGE,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      ...(domain ? { domain } : {}),
    });
  }
  return response;
}
