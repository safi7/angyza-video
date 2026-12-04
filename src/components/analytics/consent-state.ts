"use client";

import { CONSENT_COOKIE, CONSENT_MAX_AGE, REGION_COOKIE } from "@/lib/consent";
import { cookieDomainFor } from "@/lib/supabase/cookie";

export const CONSENT_EVENT = "az:consent";
export const OPEN_CONSENT_EVENT = "az:open-consent";
export const REGION_READY_EVENT = "az:region";

function readCookie(name: string) {
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return m ? decodeURIComponent(m[1]!) : null;
}

export function consentState() {
  const choice = readCookie(CONSENT_COOKIE) as "granted" | "denied" | null;
  const region = readCookie(REGION_COOKIE);
  const mustAsk = region !== "default";
  const analyticsAllowed = choice === "granted" || (!choice && !mustAsk);
  return { choice, mustAsk, analyticsAllowed };
}

export function setConsent(choice: "granted" | "denied") {
  const domain = cookieDomainFor(location.host);
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${choice}; Path=/; Max-Age=${CONSENT_MAX_AGE}; SameSite=Lax${domain ? `; Domain=${domain}` : ""}${secure}`;
  const w = window as unknown as { gtag?: (...args: unknown[]) => void };
  w.gtag?.("consent", "update", { analytics_storage: choice });
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: choice }));
}

export function openConsentSettings() {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}

/** Ask /api/region once when the HTML did not set the cookie, so the page itself can be cached. */
export async function ensureRegion() {
  const existing = readCookie(REGION_COOKIE);
  if (existing === "consent" || existing === "default") return;
  try {
    await fetch("/api/region", { credentials: "same-origin", cache: "no-store" });
  } catch {
    return;
  }
  const region = readCookie(REGION_COOKIE);
  if (region === "default" && readCookie(CONSENT_COOKIE) !== "denied") {
    const w = window as unknown as { gtag?: (...args: unknown[]) => void };
    w.gtag?.("consent", "update", { analytics_storage: "granted" });
  }
  window.dispatchEvent(new Event(REGION_READY_EVENT));
}
