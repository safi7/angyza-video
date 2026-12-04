/**
 * Shared Angyza session cookie — keep in sync with angyza.com `src/lib/supabase/cookie.ts`.
 * See angyza docs/sso-integration.md.
 */
export const AUTH_COOKIE_NAME = "sb-angyza-auth";

const ROOT_DOMAIN = "angyza.com";

/** The cookie domain to use for a request host, or undefined for a host-only cookie. */
export function cookieDomainFor(host: string | null | undefined): string | undefined {
  if (!host) return undefined;
  const hostname = host.split(":")[0]!.toLowerCase().replace(/\.$/, "");
  return hostname === ROOT_DOMAIN || hostname.endsWith(`.${ROOT_DOMAIN}`) ? `.${ROOT_DOMAIN}` : undefined;
}

export function authCookieOptions(host: string | null | undefined) {
  return {
    name: AUTH_COOKIE_NAME,
    domain: cookieDomainFor(host),
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  };
}

/** True when the browser sent any chunk of the session cookie (sb-angyza-auth, sb-angyza-auth.0, ...). */
export function hasSessionCookie(names: Iterable<string>) {
  for (const n of names) if (n === AUTH_COOKIE_NAME || n.startsWith(`${AUTH_COOKIE_NAME}.`)) return true;
  return false;
}
