"use client";

import { useEffect } from "react";
import { CONSENT_EVENT, REGION_READY_EVENT, consentState } from "./consent-state";

let loaded = false;

function loadGtm(id: string) {
  if (loaded) return;
  loaded = true;
  const w = window as Window & { dataLayer?: Record<string, unknown>[] };
  w.dataLayer = w.dataLayer ?? [];
  w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s);
}

/** Loads GTM only when analytics is allowed (after Accept in consent regions). */
export function GtmLoader({ gtmId }: { gtmId: string }) {
  useEffect(() => {
    if (consentState().analyticsAllowed) loadGtm(gtmId);
    const onChange = (e: Event) => {
      if ((e as CustomEvent).detail === "granted") loadGtm(gtmId);
    };
    const onRegion = () => {
      if (consentState().analyticsAllowed) loadGtm(gtmId);
    };
    window.addEventListener(CONSENT_EVENT, onChange);
    window.addEventListener(REGION_READY_EVENT, onRegion);
    return () => {
      window.removeEventListener(CONSENT_EVENT, onChange);
      window.removeEventListener(REGION_READY_EVENT, onRegion);
    };
  }, [gtmId]);
  return null;
}
