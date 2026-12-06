"use client";

/**
 * Stabilize a shaky clip: the camera path is measured in a worker (stabilize.worker.ts, no download), smoothed here
 * with the chosen strength and stored on the clip; the renderer applies it in preview and export. The measured path
 * is kept for the session, so changing the strength is instant.
 */
import type { StabilizeMessage, StabilizeRequest } from "@/engine/media/stabilize.worker";
import { sourceOffset } from "@/engine/speed";
import { planStabilization, type CameraPath } from "@/engine/stabilize";
import { getMedia } from "@/engine/timeline";
import type { MediaClip, Project, StabilizeStrength } from "@/engine/types";
import { durationBucket, trackVideo } from "@/lib/analytics";
import { getRuntime } from "./session";
import { useEditor } from "./store";

export type StabilizeError = "no-video" | "read" | "canceled" | "missing" | "reversed";

let worker: Worker | null = null;
const paths = new Map<string, Promise<CameraPath | StabilizeError>>();

export function cancelStabilize() {
  worker?.postMessage({ type: "cancel" } satisfies StabilizeRequest);
}

/** Run one job on the motion worker (stabilize or track), showing progress in the busy bar. */
export function motionJob<T>(req: Exclude<StabilizeRequest, { type: "cancel" }>, label: string, pick: (m: StabilizeMessage) => T | undefined): Promise<T | StabilizeError> {
  worker ??= new Worker(new URL("../engine/media/stabilize.worker.ts", import.meta.url), { type: "module" });
  const w = worker;
  useEditor.setState({ busy: { label, progress: 0 } });
  return new Promise<T | StabilizeError>((resolve) => {
    w.onmessage = (e: MessageEvent<StabilizeMessage>) => {
      const m = e.data;
      if (m.type === "progress") useEditor.setState({ busy: { label, progress: m.value } });
      else if (m.type === "error") {
        if (m.detail) console.warn("AngCut motion:", m.detail);
        resolve(m.reason);
      } else resolve(pick(m) ?? "read");
    };
    w.onerror = (e) => {
      console.warn("AngCut motion worker:", e.message);
      worker = null;
      resolve("read");
    };
    w.postMessage(req);
  }).finally(() => useEditor.setState({ busy: null }));
}

const measure = (file: File, start: number, end: number, label: string) =>
  motionJob({ type: "run", file, start, end }, label, (m) => (m.type === "path" ? m.path : undefined));

/** Measure (or reuse) the shake of the part of the file a clip shows, smooth it and put it on the clip. */
export async function stabilizeClip(clipId: string, strength: StabilizeStrength, label: string): Promise<"done" | StabilizeError> {
  const p = useEditor.getState().project;
  const clip = p?.clips.find((c): c is MediaClip => c.id === clipId && c.type === "media");
  const media = p && clip ? getMedia(p, clip.mediaId) : undefined;
  if (!clip || !media) return "missing";
  if (media.kind !== "video") return "no-video";
  if (clip.reversed || clip.cutout) return "reversed";
  // Half a second either side, so a later trim or a small slip still has data.
  const from = Math.max(0, clip.in - 500_000);
  const to = Math.min(media.duration, clip.in + sourceOffset(clip, clip.duration) + 500_000);
  const key = `${media.id}:${Math.round(from / 100_000)}:${Math.round(to / 100_000)}`;
  let job = paths.get(key);
  if (!job) {
    const file = await getRuntime().file(media);
    if (!file) return "missing";
    job = measure(file, from / 1_000_000, to / 1_000_000, label);
    paths.set(key, job);
    void job.then((v) => typeof v === "string" && paths.delete(key));
  }
  const path = await job;
  if (typeof path === "string") {
    trackVideo("video_smart_tool", { tool: "stabilize", status: "failed", reason: path });
    return path;
  }
  const plan = planStabilization(path, strength, media.id);
  useEditor.getState().update((d) => {
    const c = (d as Project).clips.find((x) => x.id === clipId);
    if (c?.type === "media") c.stabilize = plan;
  });
  trackVideo("video_smart_tool", { tool: "stabilize", status: "done", preset: strength, duration_bucket: durationBucket(clip.duration) });
  return "done";
}

export function removeStabilization(clipId: string) {
  useEditor.getState().update((d) => {
    const c = (d as Project).clips.find((x) => x.id === clipId);
    if (c?.type === "media") c.stabilize = null;
  });
}
