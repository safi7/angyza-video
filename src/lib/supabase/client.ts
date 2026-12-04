"use client";

import { createBrowserClient } from "@supabase/ssr";
import { authCookieOptions } from "./cookie";

let browserClient: ReturnType<typeof createBrowserClient> | null = null;

/** Browser Supabase client (publishable key, RLS applies). Shared Angyza cookie. */
export function createClient() {
  if (browserClient) return browserClient;
  browserClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { cookieOptions: authCookieOptions(window.location.host) },
  );
  return browserClient;
}
