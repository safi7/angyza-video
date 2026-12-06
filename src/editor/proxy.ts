"use client";

/**
 * Smooth editing for big videos: a light 720p copy (proxy) of each video above 1080p or with a very high bitrate is
 * made in the background, one at a time, and the preview plays from it. Export always reads the original file.
 * The copies are hidden media items (`derived.kind = "proxy"`) kept in the browser's private storage.
 */
import type { ProxyMessage, ProxyRequest } from "@/engine/media/proxy.worker";
import { probeFile } from "@/engine/media/probe";
import { putFile } from "@/engine/media/store";
import { uid } from "@/engine/timeline";
import type { MediaItem } from "@/engine/types";
import { durationBucket, speedBucket, trackVideo } from "@/lib/analytics";
import { getPlayer } from "./player-ref";
import { getRuntime } from "./session";
import { useEditor } from "./store";

const PROXY_SHORT_SIDE = 720;

/** Videos worth a light copy: bigger than 1080p, or above about 25 Mbit/s. */
export function needsProxy(m: MediaItem) {
  if (m.kind !== "video" || m.derived || !m.hasVideo) return false;
  const mbps = m.duration > 0 ? (m.size * 8) / (m.duration / 1_000_000) / 1_000_000 : 0;
  return Math.min(m.width, m.height) > 1080 || mbps > 25;
}

const proxyOf = (mediaId: string) => useEditor.getState().project?.media.find((m) => m.derived?.kind === "proxy" && m.derived.from === mediaId);

let worker: Worker | null = null;
let running = false;
const queue: string[] = [];

export function setProxies(on: boolean) {
  useEditor.setState({ proxies: on });
  localStorage.setItem("angcut:proxies", on ? "on" : "off");
  getPlayer()?.setProxies(on);
  trackVideo("video_tool_used", { tool: on ? "proxies_on" : "proxies_off" });
  if (on) void ensureProxies();
  else cancelProxies();
}

export function cancelProxies() {
  queue.length = 0;
  worker?.postMessage({ type: "cancel" } satisfies ProxyRequest);
}

/** Queue light copies for every big video in the project that has none yet (no-op when proxies are off). */
export async function ensureProxies() {
  const s = useEditor.getState();
  getPlayer()?.setProxies(s.proxies);
  if (!s.proxies || !s.project) return;
  for (const m of s.project.media) {
    if (!needsProxy(m) || queue.includes(m.id)) continue;
    const existing = proxyOf(m.id);
    if (existing && (await getRuntime().isAvailable(existing))) continue;
    queue.push(m.id);
  }
  if (!running) void next();
}

async function next() {
  const id = queue.shift();
  if (!id) {
    running = false;
    useEditor.setState({ proxyJob: null });
    return;
  }
  running = true;
  const media = useEditor.getState().project?.media.find((m) => m.id === id);
  const file = media ? await getRuntime().file(media) : null;
  if (!media || !file) return next();
  useEditor.setState({ proxyJob: { mediaId: id, progress: 0, queued: queue.length } });
  worker ??= new Worker(new URL("../engine/media/proxy.worker.ts", import.meta.url), { type: "module" });
  const w = worker;
  const started = performance.now();
  const result = await new Promise<ProxyMessage>((resolve) => {
    w.onmessage = (e: MessageEvent<ProxyMessage>) => {
      if (e.data.type === "progress") useEditor.setState({ proxyJob: { mediaId: id, progress: e.data.value, queued: queue.length } });
      else resolve(e.data);
    };
    w.onerror = () => {
      worker = null;
      resolve({ type: "error", reason: "read" });
    };
    w.postMessage({ type: "run", file, short: PROXY_SHORT_SIDE } satisfies ProxyRequest);
  });
  if (result.type === "done") {
    const name = `${media.name.replace(/\.[^.]+$/, "")}-proxy.${result.ext}`;
    const out = new File([result.bytes], name, { type: result.mime });
    const key = uid("proxy_");
    await putFile(key, out);
    try {
      const probed = (await probeFile(out)).item;
      const item: MediaItem = { ...probed, id: uid("m_"), name, storeKey: key, derived: { from: media.id, kind: "proxy", in: 0, out: media.duration } };
      getRuntime().register(item, out);
      // Only if the original is still in the project.
      useEditor.getState().update((d) => {
        if (!d.media.some((m) => m.id === media.id)) return;
        d.media = d.media.filter((m) => !(m.derived?.kind === "proxy" && m.derived.from === media.id));
        d.media.push(item);
      }, { history: false });
      getPlayer()?.refresh();
      trackVideo("video_smart_tool", { tool: "proxy", status: "done", duration_bucket: durationBucket(media.duration), speed_ratio_bucket: speedBucket(media.duration / 1000 / Math.max(1, performance.now() - started)) });
    } catch {
      /* the copy couldn't be read: keep using the original */
    }
  } else if (result.type === "error" && result.reason !== "canceled") {
    if (result.detail) console.warn("AngCut proxy:", result.detail);
    trackVideo("video_smart_tool", { tool: "proxy", status: "failed", reason: result.reason });
  }
  return next();
}
