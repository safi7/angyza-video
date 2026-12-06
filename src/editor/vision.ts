"use client";

/**
 * Vision smart tools in the editor: remove the background of a clip, blur faces, and reframe a clip to 9:16 so the
 * person stays in view. Runs MediaPipe in a worker (vision.worker.ts); the small models download once.
 */
import type { VisionMessage, VisionRequest } from "@/engine/media/vision.worker";
import { probeFile } from "@/engine/media/probe";
import { putFile } from "@/engine/media/store";
import { sizeFor } from "@/engine/presets";
import { sourceOffset } from "@/engine/speed";
import { getMedia, uid } from "@/engine/timeline";
import type { MediaClip, MediaItem, Project } from "@/engine/types";
import { addFaceBlurs, reframeToSubject, subjectPath, trackFaces, type FaceFrame } from "@/engine/vision-edit";
import { durationBucket, speedBucket, trackVideo } from "@/lib/analytics";
import { getRuntime } from "./session";
import { useEditor } from "./store";

export type VisionError = "no-video" | "model" | "codec" | "read" | "canceled" | "missing";

let worker: Worker | null = null;
let queue: Promise<unknown> = Promise.resolve();
const faceCache = new Map<string, Promise<FaceFrame[] | VisionError>>();
/** Set after a model has loaded once this session (then the download note is no longer needed). */
let modelsReady = false;
export const visionModelsReady = () => modelsReady;

function clipOf(id: string): { p: Project; clip: MediaClip; media: MediaItem } | null {
  const p = useEditor.getState().project;
  const clip = p?.clips.find((c) => c.id === id);
  if (!p || clip?.type !== "media") return null;
  const media = getMedia(p, clip.mediaId);
  return media ? { p, clip, media } : null;
}

function call<T>(req: Exclude<VisionRequest, { type: "cancel" }>, label: string, pick: (m: VisionMessage) => T | undefined): Promise<T | VisionError> {
  const job = queue.then(async (): Promise<T | VisionError> => {
    worker ??= new Worker(new URL("../engine/media/vision.worker.ts", import.meta.url), { type: "module" });
    const w = worker;
    useEditor.setState({ busy: { label, progress: 0 } });
    try {
      return await new Promise<T | VisionError>((resolve) => {
        w.onmessage = (e: MessageEvent<VisionMessage>) => {
          const m = e.data;
          if (m.type === "progress") {
            modelsReady = true;
            useEditor.setState({ busy: { label, progress: m.value } });
          } else if (m.type === "error") {
            if (m.detail) console.warn("AngCut vision:", m.detail);
            resolve(m.reason);
          } else {
            modelsReady = true;
            const v = pick(m);
            resolve(v === undefined ? "read" : v);
          }
        };
        w.onerror = (e) => {
          console.warn("AngCut vision worker:", e.message);
          worker = null;
          resolve("read");
        };
        w.postMessage(req);
      });
    } finally {
      useEditor.setState({ busy: null });
    }
  });
  queue = job.catch(() => undefined);
  return job;
}

export function cancelVision() {
  worker?.postMessage({ type: "cancel" } satisfies VisionRequest);
}

/** The part of the file a clip shows, in seconds. */
function range(clip: MediaClip, media: MediaItem) {
  const from = clip.in;
  const to = Math.min(media.duration, clip.in + sourceOffset(clip, clip.duration));
  return { from, to, start: from / 1_000_000, end: to / 1_000_000 };
}

/** Face boxes 8 times a second across the part of the file the clip shows (cached for the session). */
async function facesFor(clip: MediaClip, media: MediaItem, label: string) {
  const r = range(clip, media);
  const key = `${media.id}:${Math.round(r.from / 100_000)}:${Math.round(r.to / 100_000)}`;
  let hit = faceCache.get(key);
  if (!hit) {
    const file = await getRuntime().file(media);
    if (!file) return "missing" as const;
    hit = call({ type: "faces", file, start: r.start, end: r.end, fps: 8 }, label, (m) => (m.type === "faces" ? m.frames : undefined));
    faceCache.set(key, hit);
    void hit.then((v) => typeof v === "string" && faceCache.delete(key));
  }
  return hit;
}

/** Blur (or pixelate) every face in a clip with moving blur layers above it. Returns how many faces were covered. */
export async function blurFaces(clipId: string, effect: "blur" | "pixelate", label: string): Promise<number | VisionError> {
  const c = clipOf(clipId);
  if (!c || c.media.kind !== "video") return "missing";
  const frames = await facesFor(c.clip, c.media, label);
  if (typeof frames === "string") {
    trackVideo("video_smart_tool", { tool: "face_blur", status: "failed", reason: frames });
    return frames;
  }
  const tracks = trackFaces(frames);
  let n = 0;
  if (tracks.length) {
    useEditor.getState().update((d) => {
      n = addFaceBlurs(d as Project, clipId, tracks, { effect }).length;
    });
  }
  trackVideo("video_smart_tool", { tool: "face_blur", status: "done", preset: effect, count: n });
  return n;
}

/**
 * Make the canvas 9:16 (if it isn't tall already) and keep the main face of this clip in view by moving the clip
 * sideways. Returns false when no face was found (the canvas is not changed then).
 */
export async function reframeVertical(clipId: string, label: string): Promise<boolean | VisionError> {
  const c = clipOf(clipId);
  if (!c || c.media.kind !== "video") return "missing";
  const frames = await facesFor(c.clip, c.media, label);
  if (typeof frames === "string") {
    trackVideo("video_smart_tool", { tool: "reframe", status: "failed", reason: frames });
    return frames;
  }
  const path = subjectPath(frames);
  if (!path) {
    trackVideo("video_smart_tool", { tool: "reframe", status: "done", count: 0 });
    return false;
  }
  let keys = 0;
  useEditor.getState().update((d) => {
    const s = d.settings;
    if (s.width >= s.height) {
      const size = sizeFor(9, 16, Math.min(s.width, s.height));
      s.width = size.width;
      s.height = size.height;
      s.ratioId = "9:16";
    }
    keys = reframeToSubject(d as Project, clipId, path);
  });
  useEditor.setState({ canvasChosen: true });
  trackVideo("video_smart_tool", { tool: "reframe", status: "done", count: keys });
  return true;
}

/**
 * Remove the background behind people in a clip, or bring it back. The first time for a part of a file, a copy with a
 * transparent background is made in a worker (VP9 with alpha, slow: about real time at 720p) and kept in the
 * browser's private storage; after that switching is instant.
 */
export async function toggleCutout(clipId: string, label: string): Promise<"on" | "off" | VisionError> {
  const c = clipOf(clipId);
  if (!c) return "missing";
  const { p, clip, media } = c;
  if (clip.cutout) {
    const back = clip.cutout;
    useEditor.getState().update((d) => {
      const x = d.clips.find((k) => k.id === clipId);
      if (x?.type !== "media") return;
      x.mediaId = back.mediaId;
      x.in = back.in;
      x.cutout = null;
    });
    trackVideo("video_smart_tool", { tool: "background_removal", status: "off" });
    return "off";
  }
  if (media.kind !== "video" || clip.reversed) return "no-video";
  const r = range(clip, media);
  let derived = p.media.find((m) => m.derived?.kind === "cutout" && m.derived.from === media.id && Math.abs(m.derived.in - r.from) < 2000 && Math.abs(m.derived.out - r.to) < 2000);
  if (!derived || !(await getRuntime().isAvailable(derived))) {
    const file = await getRuntime().file(media);
    if (!file) return "missing";
    const started = performance.now();
    const result = await call({ type: "cutout", file, start: r.start, end: r.end }, label, (m) => (m.type === "cutout" ? m : undefined));
    if (typeof result === "string") {
      trackVideo("video_smart_tool", { tool: "background_removal", status: "failed", reason: result });
      return result;
    }
    const name = `${media.name.replace(/\.[^.]+$/, "")}-cutout.${result.ext}`;
    const out = new File([result.bytes], name, { type: result.mime });
    const key = uid("cut_");
    await putFile(key, out);
    let probed: MediaItem;
    try {
      probed = (await probeFile(out)).item;
    } catch {
      return "read";
    }
    derived = { ...probed, id: uid("m_"), name, storeKey: key, derived: { from: media.id, kind: "cutout", in: r.from, out: r.to } };
    getRuntime().register(derived, out);
    const item = derived;
    useEditor.getState().update((d) => void d.media.push(item));
    trackVideo("video_smart_tool", {
      tool: "background_removal",
      status: "done",
      duration_bucket: durationBucket(r.to - r.from),
      speed_ratio_bucket: speedBucket((r.to - r.from) / 1000 / Math.max(1, performance.now() - started)),
    });
  }
  const target = derived;
  useEditor.getState().update((d) => {
    const x = d.clips.find((k) => k.id === clipId);
    if (x?.type !== "media") return;
    x.cutout = { mediaId: x.mediaId, in: x.in };
    x.mediaId = target.id;
    x.in = 0;
  });
  return "on";
}
