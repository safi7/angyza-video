"use client";

/**
 * Text to speech: the typed text is spoken by a voice model in a worker (engine/tts), saved as a WAV file and added as
 * an audio clip at the playhead, like a recorded voice over. Nothing is uploaded.
 */
import { encodeWav } from "@/engine/audio/wav";
import { TTS_MODEL, type TtsVoiceId } from "@/engine/ml/models";
import type { TtsMessage, TtsRequest } from "@/engine/tts/tts.worker";
import { durationBucket, trackVideo } from "@/lib/analytics";
import { importFiles } from "./session";
import { useEditor } from "./store";

export type VoiceError = "download" | "model" | "canceled" | "empty";
export type VoiceState = { phase: "downloading"; loaded: number; total: number } | { phase: "speaking"; progress: number };

let worker: Worker | null = null;

export function cancelVoice() {
  worker?.postMessage({ type: "cancel" } satisfies TtsRequest);
}

/** True when the voice model is already in the browser cache. */
export async function isVoiceCached(): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  try {
    const cache = await caches.open("transformers-cache");
    return Boolean(await cache.match(`https://huggingface.co/${TTS_MODEL.repo}/resolve/${TTS_MODEL.revision}/onnx/model_quantized.onnx`));
  } catch {
    return false;
  }
}

/** Mono WAV, peak-normalised to -1 dBFS so every voice clip starts at the same loudness. */
export function wavFile(audio: Float32Array, rate: number, name: string): File {
  let peak = 0;
  for (let i = 0; i < audio.length; i++) peak = Math.max(peak, Math.abs(audio[i]!));
  const gain = peak > 0 ? 0.89 / peak : 1;
  const out = new Float32Array(audio.length);
  for (let i = 0; i < audio.length; i++) out[i] = audio[i]! * gain;
  return new File([encodeWav([out], rate)], name, { type: "audio/wav" });
}

/** Speak `text` and add it at the playhead. Returns the seconds of speech, or an error. */
export async function speakToTimeline(text: string, voice: TtsVoiceId, speed: number, fileName: string, onState: (s: VoiceState) => void): Promise<number | VoiceError> {
  const clean = text.trim();
  if (!clean) return "empty";
  worker ??= new Worker(new URL("../engine/tts/tts.worker.ts", import.meta.url), { type: "module" });
  const w = worker;
  const result = await new Promise<{ audio: Float32Array; rate: number } | VoiceError>((resolve) => {
    w.onmessage = (e: MessageEvent<TtsMessage>) => {
      const m = e.data;
      if (m.type === "download") onState({ phase: "downloading", loaded: m.loaded, total: m.total });
      else if (m.type === "progress") onState({ phase: "speaking", progress: m.value });
      else if (m.type === "error") {
        if (m.detail) console.warn("AngCut voice:", m.detail);
        resolve(m.reason);
      } else resolve({ audio: m.audio, rate: m.rate });
    };
    w.onerror = (e) => {
      console.warn("AngCut voice worker:", e.message);
      worker = null;
      resolve("model");
    };
    w.postMessage({ type: "speak", text: clean, voice, speed } satisfies TtsRequest);
  });
  if (typeof result === "string") {
    if (result !== "canceled") trackVideo("video_smart_tool", { tool: "text_to_speech", status: "failed", reason: result });
    return result;
  }
  const seconds = result.audio.length / result.rate;
  const at = useEditor.getState().time;
  const failed = await importFiles([wavFile(result.audio, result.rate, fileName)], { at: { start: at } });
  if (failed.length) return "model";
  trackVideo("video_smart_tool", { tool: "text_to_speech", status: "done", preset: voice, duration_bucket: durationBucket(seconds * 1_000_000) });
  return seconds;
}
