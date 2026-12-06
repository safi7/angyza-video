"use client";

/**
 * Smart tools without models: find pauses, beats and scene changes in a clip, show them on the timeline, then apply
 * them (remove pauses, add beat markers, cut to the beat, split at scenes). The file is read in a worker; results are
 * cached per file for this session, so trying another setting is instant.
 */
import { findBeats, findSceneCuts, findSilences, SCENE_SENSITIVITY, SILENCE_PRESETS, type AudioAnalysis, type SceneSensitivity, type SilencePreset } from "@/engine/analysis";
import type { AnalysisMessage, AnalysisRequest } from "@/engine/media/analysis.worker";
import type { DenoiseMessage, DenoiseRequest } from "@/engine/media/denoise.worker";
import { probeFile } from "@/engine/media/probe";
import { putFile } from "@/engine/media/store";
import { audibleClips } from "@/engine/audio/envelope";
import { cutToBeat, duckingKeys, mergeSpans, removeSpans, sourceSpansOnTimeline, sourceTimesOnTimeline, splitAtTimes, subtractSpans, type UsSpan } from "@/engine/smart-edit";
import { sourceOffset } from "@/engine/speed";
import { addMarker, getMedia, mainTrack, uid } from "@/engine/timeline";
import type { DenoiseStrength, MediaClip, MediaItem, Project, Us } from "@/engine/types";
import { durationBucket, speedBucket, trackVideo } from "@/lib/analytics";
import { getRuntime } from "./session";
import { useEditor } from "./store";

export type SmartError = "no-audio" | "no-video" | "read" | "canceled" | "missing";

const audioCache = new Map<string, Promise<AudioAnalysis | SmartError>>();
const sceneCache = new Map<string, Promise<{ t: number; d: number }[] | SmartError>>();
let worker: Worker | null = null;
let queue: Promise<unknown> = Promise.resolve();

function run<T>(req: Omit<AnalysisRequest, "file">, media: MediaItem, label: string, pick: (m: AnalysisMessage) => T | undefined): Promise<T | SmartError> {
  // One job at a time on one worker.
  const job = queue.then(async (): Promise<T | SmartError> => {
    const file = await getRuntime().file(media);
    if (!file) return "missing";
    worker ??= new Worker(new URL("../engine/media/analysis.worker.ts", import.meta.url), { type: "module" });
    const w = worker;
    useEditor.setState({ busy: { label, progress: 0 } });
    try {
      return await new Promise<T | SmartError>((resolve) => {
        w.onmessage = (e: MessageEvent<AnalysisMessage>) => {
          const m = e.data;
          if (m.type === "progress") useEditor.setState({ busy: { label, progress: m.value } });
          else if (m.type === "error") {
            if (m.detail) console.warn("AngCut analysis:", m.detail);
            resolve(m.reason);
          }
          else {
            const v = pick(m);
            resolve(v === undefined ? "read" : v);
          }
        };
        w.onerror = () => {
          worker = null;
          resolve("read");
        };
        w.postMessage({ ...req, file } satisfies AnalysisRequest);
      });
    } finally {
      useEditor.setState({ busy: null });
    }
  });
  queue = job.catch(() => undefined);
  return job;
}

export function cancelSmart() {
  worker?.postMessage({ type: "cancel" });
}

function clipOf(id: string): { p: Project; clip: MediaClip; media: MediaItem } | null {
  const p = useEditor.getState().project;
  const clip = p?.clips.find((c) => c.id === id);
  if (!p || clip?.type !== "media") return null;
  const media = getMedia(p, clip.mediaId);
  return media ? { p, clip, media } : null;
}

/** Whole-file sound analysis (cached). */
function soundOf(media: MediaItem, label: string) {
  let hit = audioCache.get(media.id);
  if (!hit) {
    hit = run({ kind: "audio", start: 0, end: media.duration / 1_000_000 }, media, label, (m) => (m.type === "audio" ? m.result : undefined));
    audioCache.set(media.id, hit);
    // Don't keep failures: the user may relink the file and try again.
    void hit.then((r) => typeof r === "string" && audioCache.delete(media.id));
  }
  return hit;
}

/** The part of the file a clip shows, in source µs. */
function sourceRange(clip: MediaClip): UsSpan {
  return { start: clip.in, end: clip.in + sourceOffset(clip, clip.duration) };
}

// Pauses -----------------------------------------------------------------------------------------------

export type PauseResult = { spans: UsSpan[]; total: Us };

/** Pauses in the clip, as timeline spans. Shown on the timeline until applied or cleared. */
export async function findPauses(clipId: string, preset: SilencePreset, label: string): Promise<PauseResult | SmartError> {
  const c = clipOf(clipId);
  if (!c) return "missing";
  const a = await soundOf(c.media, label);
  if (typeof a === "string") return a;
  const fresh = clipOf(clipId);
  if (!fresh) return "missing";
  const range = sourceRange(fresh.clip);
  const silences = findSilences(a, SILENCE_PRESETS[preset])
    .map((s) => ({ start: Math.round(s.start * 1_000_000), end: Math.round(s.end * 1_000_000) }))
    .filter((s) => s.end > range.start && s.start < range.end);
  const spans = sourceSpansOnTimeline(fresh.clip, silences);
  // Keep the clip: if everything is quiet, there's nothing sensible to remove.
  const total = spans.reduce((n, s) => n + s.end - s.start, 0);
  const result = total >= fresh.clip.duration - 100_000 ? { spans: [], total: 0 } : { spans, total };
  useEditor.setState({ smartPreview: { clipId, kind: "pauses", spans: result.spans, lines: [] } });
  trackVideo("video_smart_tool", { tool: "silence_removal", status: "found", preset, count: result.spans.length, duration_bucket: durationBucket(fresh.clip.duration) });
  return result;
}

export function removePauses(clipId: string, spans: UsSpan[]) {
  let removed = 0;
  useEditor.getState().update((d) => {
    removed = removeSpans(d as Project, clipId, spans);
  });
  clearPreview();
  if (removed) trackVideo("video_smart_tool", { tool: "silence_removal", status: "done", count: spans.length });
  return removed;
}

// Beats ------------------------------------------------------------------------------------------------

export type BeatResult = { bpm: number; times: Us[] };

export async function findClipBeats(clipId: string, label: string): Promise<BeatResult | SmartError | "no-beat"> {
  const c = clipOf(clipId);
  if (!c) return "missing";
  const a = await soundOf(c.media, label);
  if (typeof a === "string") return a;
  const fresh = clipOf(clipId);
  if (!fresh) return "missing";
  const beats = findBeats(a);
  if (!beats) {
    trackVideo("video_smart_tool", { tool: "beats", status: "no_beat" });
    return "no-beat";
  }
  const times = sourceTimesOnTimeline(fresh.clip, beats.beats);
  useEditor.setState({ smartPreview: { clipId, kind: "beats", spans: [], lines: times } });
  trackVideo("video_smart_tool", { tool: "beats", status: "found", count: times.length });
  return { bpm: beats.bpm, times };
}

/** Every `every`-th beat (1 = all). */
export function thin(times: Us[], every: number) {
  return times.filter((_, i) => i % Math.max(1, every) === 0);
}

export function addBeatMarkers(times: Us[], every: number) {
  const picked = thin(times, every).slice(0, 1000);
  useEditor.getState().update((d) => {
    for (const t of picked) addMarker(d as Project, t, "", "orange");
  });
  clearPreview();
  trackVideo("video_smart_tool", { tool: "beats", status: "markers", count: picked.length });
  return picked.length;
}

/** Cut the main track's clips to the beat. Returns how many clips changed. */
export function cutMainToBeat(times: Us[], every: number) {
  let n = 0;
  useEditor.getState().update((d) => {
    n = cutToBeat(d as Project, mainTrack(d as Project).id, times, every);
  });
  clearPreview();
  if (n) trackVideo("video_smart_tool", { tool: "cut_to_beat", status: "done", count: n, preset: String(every) });
  return n;
}

// Scenes -----------------------------------------------------------------------------------------------

export async function findScenes(clipId: string, sensitivity: SceneSensitivity, label: string): Promise<Us[] | SmartError> {
  const c = clipOf(clipId);
  if (!c) return "missing";
  let hit = sceneCache.get(c.media.id);
  if (!hit) {
    hit = run({ kind: "scenes", start: 0, end: c.media.duration / 1_000_000 }, c.media, label, (m) => (m.type === "scenes" ? m.frames : undefined));
    sceneCache.set(c.media.id, hit);
    void hit.then((r) => typeof r === "string" && sceneCache.delete(c.media.id));
  }
  const frames = await hit;
  if (typeof frames === "string") return frames;
  const fresh = clipOf(clipId);
  if (!fresh) return "missing";
  const cuts = findSceneCuts(frames, { minDiff: SCENE_SENSITIVITY[sensitivity] });
  const end = fresh.clip.start + fresh.clip.duration;
  // Cuts too near the clip's edges would leave tiny pieces.
  const times = sourceTimesOnTimeline(fresh.clip, cuts).filter((t) => t - fresh.clip.start >= 100_000 && end - t >= 100_000);
  useEditor.setState({ smartPreview: { clipId, kind: "scenes", spans: [], lines: times } });
  trackVideo("video_smart_tool", { tool: "scene_detection", status: "found", preset: sensitivity, count: times.length });
  return times;
}

export function splitAtScenes(clipId: string, times: Us[]) {
  let created: string[] = [];
  useEditor.getState().update((d) => {
    created = splitAtTimes(d as Project, clipId, times);
  });
  clearPreview();
  if (created.length) {
    useEditor.getState().select([clipId, ...created]);
    trackVideo("video_smart_tool", { tool: "scene_detection", status: "done", count: created.length });
  }
  return created.length;
}

// Noise reduction ---------------------------------------------------------------------------------------

let denoiseWorker: Worker | null = null;

export function cancelDenoise() {
  denoiseWorker?.postMessage({ type: "cancel" } satisfies DenoiseRequest);
}

/**
 * Turn noise reduction on (light / strong) or off for a clip. The first time for a file and strength, a cleaned copy
 * of its sound is made in a worker and kept in the browser's private storage; after that switching is instant.
 */
export async function setNoiseReduction(clipId: string, strength: DenoiseStrength | null, label: string): Promise<"on" | "off" | SmartError | "codec"> {
  const c = clipOf(clipId);
  if (!c) return "missing";
  if (!strength) {
    useEditor.getState().update((d) => {
      const x = d.clips.find((k) => k.id === clipId);
      if (x?.type === "media") x.audioFx.denoise = null;
    });
    trackVideo("video_smart_tool", { tool: "noise_reduction", status: "off" });
    return "off";
  }
  const { p, media } = c;
  let clean = p.media.find((m) => m.derived?.kind === "denoise" && m.derived.from === media.id && m.derived.strength === strength);
  if (!clean || !(await getRuntime().isAvailable(clean))) {
    const file = await getRuntime().file(media);
    if (!file) return "missing";
    denoiseWorker ??= new Worker(new URL("../engine/media/denoise.worker.ts", import.meta.url), { type: "module" });
    const w = denoiseWorker;
    const started = performance.now();
    useEditor.setState({ busy: { label, progress: 0 } });
    let result: DenoiseMessage;
    try {
      result = await new Promise<DenoiseMessage>((resolve) => {
        w.onmessage = (e: MessageEvent<DenoiseMessage>) => {
          if (e.data.type === "progress") useEditor.setState({ busy: { label, progress: e.data.value } });
          else resolve(e.data);
        };
        w.onerror = () => {
          denoiseWorker = null;
          resolve({ type: "error", reason: "read" });
        };
        w.postMessage({ type: "run", file, strength } satisfies DenoiseRequest);
      });
    } finally {
      useEditor.setState({ busy: null });
    }
    if (result.type !== "done") {
      if (result.type === "error" && result.detail) console.warn("AngCut noise reduction:", result.detail);
      trackVideo("video_smart_tool", { tool: "noise_reduction", status: "failed", reason: result.type === "error" ? result.reason : "unknown" });
      return result.type === "error" ? (result.reason === "codec" ? "codec" : result.reason) : "read";
    }
    const name = `${media.name.replace(/\.[^.]+$/, "")}-clean.${result.ext}`;
    const out = new File([result.bytes], name, { type: result.mime });
    const key = uid("clean_");
    await putFile(key, out);
    let probed: MediaItem;
    try {
      probed = (await probeFile(out)).item;
    } catch {
      return "read";
    }
    clean = { ...probed, id: uid("m_"), name, storeKey: key, derived: { from: media.id, kind: "denoise", in: 0, out: media.duration, strength } };
    getRuntime().register(clean, out);
    const item = clean;
    useEditor.getState().update((d) => void d.media.push(item));
    trackVideo("video_smart_tool", { tool: "noise_reduction", status: "done", preset: strength, duration_bucket: durationBucket(media.duration), speed_ratio_bucket: speedBucket(media.duration / 1000 / Math.max(1, performance.now() - started)) });
  }
  const target = clean;
  useEditor.getState().update((d) => {
    const x = d.clips.find((k) => k.id === clipId);
    if (x?.type === "media") x.audioFx.denoise = { mediaId: target.id, strength };
  });
  return "on";
}

// Auto ducking ------------------------------------------------------------------------------------------

export const DUCK_LEVELS = { light: 0.5, medium: 0.25, strong: 0.12 } as const;
export type DuckLevel = keyof typeof DUCK_LEVELS;

/**
 * Lower a clip (usually music) while people speak in the other clips: finds the speech (everything that isn't a
 * pause) and writes volume keyframes. Returns the number of dips, or 0 when there's no speech under the clip.
 */
export async function duckUnderSpeech(clipId: string, level: DuckLevel, label: string): Promise<number | SmartError> {
  const c = clipOf(clipId);
  if (!c) return "missing";
  const voices = audibleClips(c.p).filter((x) => x.id !== clipId && x.mediaId !== c.clip.mediaId && x.start < c.clip.start + c.clip.duration && x.start + x.duration > c.clip.start);
  const speech: UsSpan[] = [];
  for (const v of voices) {
    const media = getMedia(c.p, v.mediaId);
    if (!media) continue;
    const a = await soundOf(media, label);
    if (typeof a === "string") continue;
    const range = sourceRange(v);
    const quiet = findSilences(a, { minPause: 0.4, padding: 0.05 })
      .map((s) => ({ start: Math.round(s.start * 1_000_000), end: Math.round(s.end * 1_000_000) }))
      .filter((s) => s.end > range.start && s.start < range.end);
    const pauses = sourceSpansOnTimeline(v, quiet);
    speech.push(...subtractSpans([{ start: v.start, end: v.start + v.duration }], pauses, 150_000));
  }
  const fresh = clipOf(clipId);
  if (!fresh) return "missing";
  const keys = duckingKeys(fresh.clip, mergeSpans(speech), DUCK_LEVELS[level]);
  const dips = keys.filter((k, i) => i > 0 && k.v < keys[i - 1]!.v).length + (keys[0] && keys[0].v < fresh.clip.volume ? 1 : 0);
  if (!keys.length) return 0;
  useEditor.getState().update((d) => {
    const x = d.clips.find((k) => k.id === clipId);
    if (x) x.keyframes.volume = keys;
  });
  trackVideo("video_smart_tool", { tool: "auto_ducking", status: "done", preset: level, count: dips });
  return dips;
}

export function clearPreview() {
  useEditor.setState({ smartPreview: null });
}
