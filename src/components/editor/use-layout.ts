"use client";

import { useSyncExternalStore } from "react";

/** phone: under 768 px wide; tablet: 768 to 1023 px (no inspector column); desktop: 1024 px and up. */
export type Layout = "phone" | "tablet" | "desktop";

const PHONE = "(max-width: 767px)";
const TABLET = "(min-width: 768px) and (max-width: 1023px)";

function subscribe(cb: () => void) {
  const a = window.matchMedia(PHONE);
  const b = window.matchMedia(TABLET);
  a.addEventListener("change", cb);
  b.addEventListener("change", cb);
  return () => {
    a.removeEventListener("change", cb);
    b.removeEventListener("change", cb);
  };
}

const snapshot = (): Layout => (window.matchMedia(PHONE).matches ? "phone" : window.matchMedia(TABLET).matches ? "tablet" : "desktop");

export function useLayout(): Layout {
  return useSyncExternalStore(subscribe, snapshot, () => "desktop");
}
