/*
 * AngCut service worker: makes the editor installable and lets it open offline after the first visit.
 * - Pages: network first (fresh deploys win), the last copy when offline.
 * - Built files (/_next/static, content-hashed), fonts, brand, MediaPipe runtime and models, pinned CDN files:
 *   cache first.
 * - /api and everything else: straight to the network. Media is never fetched or stored here (it stays in OPFS).
 * Whisper model files are cached by Transformers.js itself ("transformers-cache"), so captions work offline too.
 */
const VERSION = "angcut-v1";
const PAGES = `${VERSION}-pages`;
const ASSETS = `${VERSION}-assets`;
const SHELL = ["/editor"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((c) => c.addAll(SHELL))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION) && k !== "transformers-cache").map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const sameOrigin = (url) => url.origin === self.location.origin;
const isAsset = (url) =>
  (sameOrigin(url) && /^\/(_next\/static|fonts|brand|vendor|models)\//.test(url.pathname)) ||
  (url.hostname === "cdn.jsdelivr.net" && /@\d/.test(url.pathname));

async function cacheFirst(request) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone()).catch(() => undefined);
  return res;
}

async function networkFirst(request) {
  const cache = await caches.open(PAGES);
  const key = new URL(request.url);
  key.search = ""; // ?project=… and other params open the same page.
  try {
    const res = await fetch(request);
    if (res.ok && res.type === "basic") cache.put(key.toString(), res.clone()).catch(() => undefined);
    return res;
  } catch {
    const hit = (await cache.match(key.toString())) || (/\/editor$/.test(key.pathname) ? null : await cache.match("/editor"));
    if (hit) return hit;
    return (await cache.match("/editor")) || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  // Worker scripts: never answer them here. Turbopack passes each worker its setup in the URL fragment
  // (#params=...), and a worker answered by a service worker takes its address from the response, which never keeps
  // the fragment, so the worker would fail with "Missing worker bootstrap config". The browser's own HTTP cache
  // still serves these hashed files offline.
  if (request.destination === "worker" || request.destination === "sharedworker") return;
  const url = new URL(request.url);
  if (sameOrigin(url) && url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate" && sameOrigin(url)) {
    event.respondWith(networkFirst(request));
    return;
  }
  if (isAsset(url)) event.respondWith(cacheFirst(request));
});

/** Keeps every built file of this deploy listed in /sw-assets.json (written after `next build`), drops old ones. */
async function precacheBuild(cache) {
  let list;
  try {
    list = await (await fetch("/sw-assets.json", { cache: "no-store" })).json();
  } catch {
    return;
  }
  const keep = new Set(list.assets.map((a) => new URL(a, self.location.origin).toString()));
  for (const req of await cache.keys()) if (new URL(req.url).pathname.startsWith("/_next/static/") && !keep.has(req.url)) await cache.delete(req);
  for (const url of keep) {
    if (await cache.match(url)) continue;
    try {
      const res = await fetch(url);
      if (res.ok) await cache.put(url, res);
    } catch {
      return; // offline or the deploy changed: try again next visit
    }
  }
}

// The first visit loads before the worker controls the page: the page sends the files it used, to keep for offline.
// In the editor it also asks for the whole build (export, panels and workers that load only when used).
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "cache-urls" || !Array.isArray(data.urls)) return;
  event.waitUntil(
    caches.open(ASSETS).then(async (cache) => {
      if (data.precache) await precacheBuild(cache);
      for (const u of data.urls.slice(0, 400)) {
        try {
          const url = new URL(u, self.location.origin);
          if (!isAsset(url) || (await cache.match(url.toString()))) continue;
          const res = await fetch(url.toString());
          if (res.ok) await cache.put(url.toString(), res);
        } catch {
          /* skip */
        }
      }
    }),
  );
});
