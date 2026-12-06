"use client";

/**
 * Auto captions: mix the timeline's sound (as you hear it, after cuts, speed and volume) at 16 kHz, send it to the
 * Whisper worker, then turn the words into caption lines with word timings. Captions land on the timeline in the
 * right place because the sound is the timeline's own mix. Nothing is uploaded.
 */
import { OfflineMixer } from "@/engine/audio/mix";
import { silenceThreshold } from "@/engine/analysis";
import { importCues, wordsToCues } from "@/engine/captions";
import { WHISPER_MODELS, type CaptionLanguage, type WhisperModelId } from "@/engine/ml/models";
import type { WhisperDevice, WhisperMessage, WhisperRequest, WhisperWord } from "@/engine/ml/whisper.worker";
import { projectDuration } from "@/engine/timeline";
import type { Project } from "@/engine/types";
import { durationBucket, speedBucket, trackVideo } from "@/lib/analytics";
import { getRuntime } from "./session";
import { useEditor } from "./store";

const RATE = 16_000;

export type CaptionJobState =
  | { phase: "mixing"; progress: number }
  | { phase: "downloading"; loaded: number; total: number }
  | { phase: "loading" }
  | { phase: "listening"; progress: number; words: number };

export type CaptionJobResult = { lines: number; device: WhisperDevice; detected: string | null } | { error: "no-audio" | "download" | "model" | "canceled" | "empty" };

let worker: Worker | null = null;
let canceled = false;

export function cancelAutoCaptions() {
  canceled = true;
  worker?.postMessage({ type: "cancel" } satisfies WhisperRequest);
}

/**
 * WebAssembly, not WebGPU. With these 8-bit models WebAssembly was faster on every test (5 minutes of speech on an
 * M-series Mac: base 56 s vs 72 s, small 166 s vs 187 s) and runs on every browser. The worker can still use WebGPU.
 */
async function pickDevice(): Promise<WhisperDevice> {
  return "wasm";
}

/** True when the model's files are already in the browser cache (no download needed). */
export async function isModelCached(model: WhisperModelId): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  const m = WHISPER_MODELS[model];
  try {
    const cache = await caches.open("transformers-cache");
    const url = `https://huggingface.co/${m.repo}/resolve/${m.revision}/onnx/decoder_model_merged_quantized.onnx`;
    return Boolean(await cache.match(url));
  } catch {
    return false;
  }
}

/** Loudness per 10 ms (dBFS) of 16 kHz mono sound. */
function levels(audio: Float32Array) {
  const hop = RATE / 100;
  const out = new Float32Array(Math.ceil(audio.length / hop));
  for (let k = 0; k < out.length; k++) {
    let e = 0;
    const end = Math.min(audio.length, (k + 1) * hop);
    for (let i = k * hop; i < end; i++) e += audio[i]! * audio[i]!;
    out[k] = 10 * Math.log10(e / hop + 1e-12);
  }
  return out;
}

/**
 * Whisper's word times can start early when a pause before the word was cut short. Move each start to where the
 * sound actually begins inside the word (and each end back to where it stops), so highlights match the voice.
 */
export function snapToSound(words: WhisperWord[], db: Float32Array): WhisperWord[] {
  const threshold = silenceThreshold(db);
  const loud = (k: number) => (db[k] ?? -120) > threshold;
  return words.map((w) => {
    let a = Math.floor(w.start * 100);
    let b = Math.ceil(w.end * 100);
    const a0 = a;
    while (a < b - 5 && !loud(a)) a++;
    while (b > a + 5 && !loud(b - 1)) b--;
    if (a === a0 && b === Math.ceil(w.end * 100)) return w;
    return { ...w, start: a / 100, end: Math.max(a / 100 + 0.05, b / 100) };
  });
}

/** The timeline's sound as 16 kHz mono. Null when nothing on the timeline makes a sound. */
async function mixForSpeech(p: Project, onProgress: (f: number) => void): Promise<Float32Array | null> {
  const mixer = new OfflineMixer(getRuntime(), p, RATE);
  try {
    if (!(await mixer.open(0))) return null;
    const duration = projectDuration(p);
    const total = Math.ceil((duration / 1_000_000) * RATE);
    const out = new Float32Array(total);
    for (let i = 0; i < total; i += RATE) {
      if (canceled) return null;
      const n = Math.min(RATE, total - i);
      const [l, r] = await mixer.block(Math.round((i / RATE) * 1_000_000), n);
      for (let j = 0; j < n; j++) out[i + j] = (l[j]! + r[j]!) / 2;
      onProgress(i / total);
    }
    return out;
  } finally {
    await mixer.close();
  }
}

/**
 * Make captions for the whole timeline. Replaces the lines on the caption track (one undo step).
 * `onState` reports mixing, model download (bytes), loading and listening progress.
 */
export async function autoCaptions(opts: { language: CaptionLanguage; model: WhisperModelId }, onState: (s: CaptionJobState) => void): Promise<CaptionJobResult> {
  const p = useEditor.getState().project;
  if (!p) return { error: "no-audio" };
  canceled = false;
  const started = performance.now();
  const audio = await mixForSpeech(p, (f) => onState({ phase: "mixing", progress: f }));
  if (canceled) return { error: "canceled" };
  if (!audio) return { error: "no-audio" };
  const db = levels(audio);
  const device = await pickDevice();
  // Transformers.js reports progress while reading its cache too: only a missing model is a real download.
  const cached = await isModelCached(opts.model);
  worker ??= new Worker(new URL("../engine/ml/whisper.worker.ts", import.meta.url), { type: "module" });
  const w = worker;
  const language = opts.language === "auto" ? null : opts.language;
  const words: WhisperWord[] = [];
  let usedDevice = device;
  let downloaded = false;
  let detected: string | null = null;
  trackVideo("video_captions", { method: "auto", status: "started", language: opts.language, engine: device, duration_bucket: durationBucket(projectDuration(p)) });
  const outcome = await new Promise<"done" | Extract<CaptionJobResult, { error: string }>["error"]>((resolve) => {
    w.onmessage = (e: MessageEvent<WhisperMessage>) => {
      const m = e.data;
      if (m.type === "download") {
        if (cached) return;
        if (!downloaded) trackVideo("video_model_download", { model: `whisper_${opts.model}`, status: "started" });
        downloaded = true;
        onState({ phase: "downloading", loaded: m.loaded, total: m.total });
      } else if (m.type === "ready") {
        usedDevice = m.device;
        if (downloaded) trackVideo("video_model_download", { model: `whisper_${opts.model}`, status: "done" });
        onState({ phase: "listening", progress: 0, words: 0 });
      } else if (m.type === "progress") {
        words.push(...m.words);
        onState({ phase: "listening", progress: m.value, words: words.length });
      } else if (m.type === "done") {
        if (m.detected) detected = m.language;
        resolve("done");
      }
      else {
        if (m.detail) console.warn("AngCut captions:", m.detail);
        if (m.reason === "download") trackVideo("video_model_download", { model: `whisper_${opts.model}`, status: "failed" });
        resolve(m.reason);
      }
    };
    w.onerror = (e) => {
      console.warn("AngCut captions worker:", e.message);
      worker = null;
      resolve("model");
    };
    onState({ phase: "loading" });
    w.postMessage({ type: "run", audio, language, model: opts.model, device } satisfies WhisperRequest, [audio.buffer]);
  });
  if (outcome !== "done") {
    trackVideo("video_captions", { method: "auto", status: outcome === "canceled" ? "canceled" : "failed", reason: outcome });
    return { error: outcome };
  }
  const cues = wordsToCues(snapToSound(words, db).map((x) => ({ start: Math.round(x.start * 1_000_000), end: Math.round(x.end * 1_000_000), text: x.text })));
  if (!cues.length) {
    trackVideo("video_captions", { method: "auto", status: "empty", language: opts.language });
    return { error: "empty" };
  }
  useEditor.getState().update((d) => void importCues(d as Project, cues, true));
  const seconds = (performance.now() - started) / 1000;
  trackVideo("video_captions", {
    method: "auto",
    status: "done",
    count: cues.length,
    language: detected ? `auto_${detected}` : opts.language,
    engine: usedDevice,
    speed_ratio_bucket: speedBucket(projectDuration(p) / 1_000_000 / Math.max(0.1, seconds)),
  });
  return { lines: cues.length, device: usedDevice, detected };
}
