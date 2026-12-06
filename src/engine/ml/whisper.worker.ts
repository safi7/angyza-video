/**
 * Speech to text in the browser (Whisper via Transformers.js), off the main thread. Gets 16 kHz mono sound of the
 * timeline, cuts it into windows of up to 28 s at quiet moments, and sends back words with their times as each
 * window finishes. The model downloads once from a pinned revision and stays in the browser's cache. The sound
 * never leaves the device.
 */
import { env, pipeline, Tensor, type AutomaticSpeechRecognitionPipeline } from "@huggingface/transformers";
import { WHISPER_MODELS, type WhisperModelId } from "./models";

export type WhisperDevice = "webgpu" | "wasm";
export type WhisperRequest = { type: "run"; audio: Float32Array; language: string | null; model: WhisperModelId; device: WhisperDevice } | { type: "cancel" };
export type WhisperWord = { start: number; end: number; text: string };
export type WhisperMessage =
  | { type: "download"; loaded: number; total: number }
  | { type: "ready"; device: WhisperDevice; cached: boolean }
  | { type: "progress"; value: number; words: WhisperWord[] }
  | { type: "done"; language: string | null; detected: boolean }
  | { type: "error"; reason: "download" | "model" | "canceled"; detail?: string };

const RATE = 16_000;
const MAX_WINDOW = 28;
const MIN_WINDOW = 18;

env.allowLocalModels = false;
env.useBrowserCache = true;

let canceled = false;
let loaded: { key: string; asr: AutomaticSpeechRecognitionPipeline; device: WhisperDevice } | null = null;
const post = (m: WhisperMessage) => (self as unknown as { postMessage(m: WhisperMessage): void }).postMessage(m);

/** 8-bit weights everywhere: they download fastest and run on both WebGPU and plain WebAssembly. */
const DTYPE = { encoder_model: "q8", decoder_model_merged: "q8" } as const;

async function load(model: WhisperModelId, device: WhisperDevice) {
  const key = `${model}:${device}`;
  if (loaded?.key === key) return { asr: loaded.asr, device, cached: true };
  const m = WHISPER_MODELS[model];
  // Bytes per file, summed: the hub reports each file separately.
  const files = new Map<string, { loaded: number; total: number }>();
  let fetched = false;
  const progress = (p: { status: string; file?: string; loaded?: number; total?: number }) => {
    if (p.status === "progress" && p.file) {
      fetched = true;
      files.set(p.file, { loaded: p.loaded ?? 0, total: p.total ?? 0 });
      let l = 0;
      let t = 0;
      for (const f of files.values()) {
        l += f.loaded;
        t += f.total;
      }
      post({ type: "download", loaded: l, total: Math.max(t, m.mb * 1_000_000) });
    }
  };
  const make = (d: WhisperDevice) =>
    pipeline("automatic-speech-recognition", m.repo, { revision: m.revision, device: d, dtype: DTYPE, progress_callback: progress }) as Promise<AutomaticSpeechRecognitionPipeline>;
  let asr: AutomaticSpeechRecognitionPipeline;
  let used = device;
  try {
    asr = await make(device);
  } catch (e) {
    if (device !== "webgpu") throw e;
    // Some GPUs can't run every layer: fall back to WebAssembly (same files, already cached).
    used = "wasm";
    asr = await make("wasm");
  }
  await loaded?.asr.dispose().catch(() => undefined);
  loaded = { key: `${model}:${used}`, asr, device: used };
  return { asr, device: used, cached: !fetched };
}

/** Window ends: every 18-28 s, at the quietest 100 ms in that stretch, so words aren't cut in half. */
export function windows(audio: Float32Array): [number, number][] {
  const out: [number, number][] = [];
  const block = RATE / 10;
  let start = 0;
  while (start < audio.length) {
    if (audio.length - start <= MAX_WINDOW * RATE) {
      out.push([start, audio.length]);
      break;
    }
    let best = start + MAX_WINDOW * RATE;
    let quietest = Infinity;
    for (let b = start + MIN_WINDOW * RATE; b + block <= start + MAX_WINDOW * RATE; b += block) {
      let e = 0;
      for (let i = b; i < b + block; i++) e += audio[i]! * audio[i]!;
      if (e < quietest) {
        quietest = e;
        best = b + block / 2;
      }
    }
    out.push([start, best]);
    start = best;
  }
  return out;
}

type Detector = {
  processor: (audio: Float32Array) => Promise<{ input_features: unknown }>;
  model: ((inputs: Record<string, unknown>) => Promise<{ logits: { data: Float32Array | number[]; dims: number[] } }>) & {
    generation_config: { lang_to_id: Record<string, number> | null; decoder_start_token_id: number };
  };
};

/**
 * Which language is spoken. Transformers.js has no language detection (it silently assumes English, which turns
 * other languages into an English translation), so ask the model directly: one decoder step after
 * <|startoftranscript|>, then the most likely language token.
 */
async function detectLanguage(asr: AutomaticSpeechRecognitionPipeline, audio: Float32Array): Promise<string | null> {
  const d = asr as unknown as Detector;
  const langs = d.model.generation_config.lang_to_id;
  if (!langs) return null;
  const { input_features } = await d.processor(audio.subarray(0, Math.min(audio.length, 30 * RATE)));
  const start = new Tensor("int64", BigInt64Array.from([BigInt(d.model.generation_config.decoder_start_token_id)]), [1, 1]);
  const out = await d.model({ input_features, decoder_input_ids: start });
  const vocab = out.logits.dims.at(-1)!;
  const row = Array.from(out.logits.data).slice(-vocab);
  let best: string | null = null;
  let score = -Infinity;
  for (const [token, id] of Object.entries(langs)) {
    const v = Number(row[id]);
    if (v > score) {
      score = v;
      best = token.replace(/^<\|/, "").replace(/\|>$/, "");
    }
  }
  return best;
}

async function run(req: Extract<WhisperRequest, { type: "run" }>) {
  let model;
  try {
    model = await load(req.model, req.device);
  } catch (e) {
    const detail = String(e).slice(0, 200);
    return post({ type: "error", reason: /fetch|network|Failed to load|404|403/i.test(detail) ? "download" : "model", detail });
  }
  post({ type: "ready", device: model.device, cached: model.cached });
  const parts = windows(req.audio);
  let language = req.language;
  if (!language) {
    // Detect on the first window that has sound.
    const first = parts.find(([a, b]) => {
      let peak = 0;
      for (let i = a; i < b; i += 8) peak = Math.max(peak, Math.abs(req.audio[i]!));
      return peak > 0.01;
    });
    if (first) language = await detectLanguage(model.asr, req.audio.subarray(first[0], first[1])).catch(() => null);
  }
  const total = req.audio.length;
  for (const [a, b] of parts) {
    // Let queued messages ("cancel") run: the model work only awaits microtasks, which never let them in.
    await new Promise((r) => setTimeout(r, 0));
    if (canceled) return post({ type: "error", reason: "canceled" });
    const slice = req.audio.subarray(a, b);
    // Skip windows with no sound at all (Whisper invents text for silence).
    let peak = 0;
    for (let i = 0; i < slice.length; i += 8) peak = Math.max(peak, Math.abs(slice[i]!));
    const words: WhisperWord[] = [];
    if (peak > 0.01) {
      const out = await model.asr(slice, { language: language ?? undefined, task: "transcribe", return_timestamps: "word" });
      const result = Array.isArray(out) ? out[0] : out;
      const offset = a / RATE;
      for (const c of result?.chunks ?? []) {
        const [s, e] = c.timestamp;
        if (s == null || !c.text.trim()) continue;
        words.push({ start: offset + s, end: offset + (e ?? s + 0.3), text: c.text.trim() });
      }
    }
    post({ type: "progress", value: b / total, words });
  }
  post({ type: "done", language, detected: !req.language });
}

// addEventListener so nothing else in the worker can replace the handler.
self.addEventListener("message", async (e: MessageEvent<WhisperRequest>) => {
  if (e.data.type === "cancel") {
    canceled = true;
    return;
  }
  canceled = false;
  try {
    await run(e.data);
  } catch (err) {
    post({ type: "error", reason: "model", detail: String(err).slice(0, 200) });
  }
});
