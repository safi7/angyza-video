"use client";

import { useEffect } from "react";
import { create } from "zustand";

/** Chrome's install prompt, kept until the user asks to install (File menu > Install AngCut). */
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
export const useInstall = create<{ prompt: InstallPrompt | null; installed: boolean }>(() => ({ prompt: null, installed: false }));

export async function installApp(): Promise<boolean> {
  const p = useInstall.getState().prompt;
  if (!p) return false;
  await p.prompt();
  const { outcome } = await p.userChoice;
  useInstall.setState({ prompt: null, installed: outcome === "accepted" });
  return outcome === "accepted";
}

/**
 * Registers /sw.js (production, or in development with localStorage "angcut:sw" = "on"), then hands it the files
 * this page already loaded so the editor opens offline next time.
 */
export function ServiceWorker() {
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      useInstall.setState({ prompt: e as InstallPrompt });
    };
    const onInstalled = () => useInstall.setState({ prompt: null, installed: true });
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    if (window.matchMedia("(display-mode: standalone)").matches) useInstall.setState({ installed: true });

    const enabled = process.env.NODE_ENV === "production" || localStorage.getItem("angcut:sw") === "on";
    if (enabled && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => {
          const send = () => {
            const urls = performance.getEntriesByType("resource").map((e) => e.name);
            // In the editor, also keep the whole app for offline use (about 7 MB, once per deploy).
            reg.active?.postMessage({ type: "cache-urls", urls, precache: /\/editor$/.test(window.location.pathname) });
          };
          // After the page settles (lazy chunks, fonts, models used so far).
          setTimeout(send, 4000);
        })
        .catch(() => undefined);
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return null;
}
