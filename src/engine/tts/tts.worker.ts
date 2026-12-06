/**
 * Text to speech in the browser, off the main thread: English text → phonemes (g2p.ts, CMU dictionary) → Kokoro-82M
 * (Apache-2.0, 8-bit ONNX via Transformers.js) → 24 kHz mono sound. The model, the voices and the dictionary download
 * once from pinned revisions and stay in the browser cache. The text never leaves the device.
 */
import { env, StyleTextToSpeech2Model, Tensor } from "@huggingface/transformers";
import { TTS_MODEL, TTS_DICT_URL } from "../ml/models";
import { parseCmuDict, textToPhonemes, type Dict } from "./g2p";

export type TtsRequest = { type: "speak"; text: string; voice: string; speed: number } | { type: "cancel" };
export type TtsMessage =
  | { type: "download"; loaded: number; total: number }
  | { type: "progress"; value: number }
  | { type: "done"; audio: Float32Array; rate: number }
  | { type: "error"; reason: "download" | "model" | "canceled" | "empty"; detail?: string };

export const TTS_RATE = 24_000;

env.allowLocalModels = false;
env.useBrowserCache = true;

/** The model's 115 symbols and their ids (tokenizer.json of the pinned revision). */
const VOCAB: Record<string, number> = (() => {
  const pairs =
    ";1:2,3.4!5?6—9…10\"11(12)13“14”15 16̃17ʣ18ʥ19ʦ20ʨ21ᵝ22ꭧ23A24I25O31Q33S35T36W39Y41ᵊ42a43b44c45d46e47f48h50i51j52k53l54m55n56o57p58q59r60s61t62u63v64w65x66y67z68ɑ69ɐ70ɒ71æ72β75ɔ76ɕ77ç78ɖ80ð81ʤ82ə83ɚ85ɛ86ɜ87ɟ90ɡ92ɥ99ɨ101ɪ102ʝ103ɯ110ɰ111ŋ112ɳ113ɲ114ɴ115ø116ɸ118θ119œ120ɹ123ɾ125ɻ126ʁ128ɽ129ʂ130ʃ131ʈ132ʧ133ʊ135ʋ136ʌ138ɣ139ɤ140χ142ʎ143ʒ147ʔ148ˈ156ˌ157ː158ʰ162ʲ164↓169→171↗172↘173ᵻ177";
  const v: Record<string, number> = {};
  for (const m of pairs.matchAll(/(\D)(\d+)/gu)) v[m[1]!] = Number(m[2]);
  return v;
})();

let canceled = false;
let model: Promise<StyleTextToSpeech2Model> | null = null;
let dict: Promise<Dict> | null = null;
const voices = new Map<string, Promise<Float32Array>>();
const post = (m: TtsMessage, transfer: Transferable[] = []) => (self as unknown as { postMessage(m: TtsMessage, t: Transferable[]): void }).postMessage(m, transfer);

/** Bytes downloaded per file, summed for one progress bar. */
const files = new Map<string, { loaded: number; total: number }>();
function report(file: string, loaded: number, total: number) {
  files.set(file, { loaded, total });
  let l = 0;
  let t = 0;
  for (const f of files.values()) {
    l += f.loaded;
    t += f.total;
  }
  post({ type: "download", loaded: l, total: Math.max(t, TTS_MODEL.mb * 1_000_000) });
}

/** Fetch through the Cache API (first time from the network, with progress). */
async function cachedBytes(url: string): Promise<ArrayBuffer> {
  const cache = typeof caches !== "undefined" ? await caches.open("angcut-tts").catch(() => null) : null;
  const hit = await cache?.match(url);
  if (hit) return hit.arrayBuffer();
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
  const total = Number(res.headers.get("content-length")) || 0;
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.length;
    report(url, loaded, Math.max(total, loaded));
  }
  const buf = new Uint8Array(loaded);
  let o = 0;
  for (const p of parts) {
    buf.set(p, o);
    o += p.length;
  }
  await cache?.put(url, new Response(buf.slice().buffer, { headers: { "content-type": "application/octet-stream" } })).catch(() => undefined);
  return buf.buffer;
}

function loadModel() {
  model ??= StyleTextToSpeech2Model.from_pretrained(TTS_MODEL.repo, {
    revision: TTS_MODEL.revision,
    dtype: "q8",
    device: "wasm",
    progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
      if (p.status === "progress" && p.file) report(p.file, p.loaded ?? 0, p.total ?? 0);
    },
  }) as Promise<StyleTextToSpeech2Model>;
  model.catch(() => (model = null));
  return model;
}

function loadDict() {
  dict ??= cachedBytes(TTS_DICT_URL).then((b) => parseCmuDict(new TextDecoder().decode(b)));
  dict.catch(() => (dict = null));
  return dict;
}

function loadVoice(name: string) {
  let v = voices.get(name);
  if (!v) {
    v = cachedBytes(`https://huggingface.co/${TTS_MODEL.repo}/resolve/${TTS_MODEL.revision}/voices/${name}.bin`).then((b) => new Float32Array(b));
    v.catch(() => voices.delete(name));
    voices.set(name, v);
  }
  return v;
}

/** Phoneme string → token ids (unknown symbols dropped), padded with 0 at both ends. */
export function tokenize(ph: string): number[] {
  const ids = [0];
  for (const ch of ph) {
    const id = VOCAB[ch];
    if (id !== undefined) ids.push(id);
  }
  ids.push(0);
  return ids;
}

async function speak(text: string, voiceName: string, speed: number) {
  canceled = false;
  files.clear();
  let m: StyleTextToSpeech2Model;
  let d: Dict;
  let voice: Float32Array;
  try {
    [m, d, voice] = await Promise.all([loadModel(), loadDict(), loadVoice(voiceName)]);
  } catch (e) {
    return post({ type: "error", reason: "download", detail: String(e) });
  }
  const chunks = textToPhonemes(text, d);
  if (!chunks.length) return post({ type: "error", reason: "empty" });
  const pieces: Float32Array[] = [];
  const gap = new Float32Array(Math.round(TTS_RATE * 0.12));
  post({ type: "progress", value: 0 });
  for (let i = 0; i < chunks.length; i++) {
    if (canceled) return post({ type: "error", reason: "canceled" });
    const ids = tokenize(chunks[i]!).slice(0, 512);
    const n = Math.min(Math.max(ids.length - 2, 0), 509);
    const style = voice.slice(n * 256, n * 256 + 256);
    try {
      const out = (await m({
        input_ids: new Tensor("int64", BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
        style: new Tensor("float32", style, [1, 256]),
        speed: new Tensor("float32", new Float32Array([speed]), [1]),
      })) as { waveform: { data: Float32Array } };
      pieces.push(trim(out.waveform.data));
      if (i < chunks.length - 1) pieces.push(gap);
    } catch (e) {
      return post({ type: "error", reason: "model", detail: String(e) });
    }
    post({ type: "progress", value: (i + 1) / chunks.length });
  }
  const total = pieces.reduce((s, p) => s + p.length, 0);
  const audio = new Float32Array(total);
  let o = 0;
  for (const p of pieces) {
    audio.set(p, o);
    o += p.length;
  }
  post({ type: "done", audio, rate: TTS_RATE }, [audio.buffer]);
}

/** Cut near-silent sound off both ends, keeping 40 ms. */
function trim(a: Float32Array) {
  const keep = Math.round(TTS_RATE * 0.04);
  let s = 0;
  let e = a.length;
  while (s < e && Math.abs(a[s]!) < 0.003) s++;
  while (e > s && Math.abs(a[e - 1]!) < 0.003) e--;
  return a.slice(Math.max(0, s - keep), Math.min(a.length, e + keep));
}

self.onmessage = (e: MessageEvent<TtsRequest>) => {
  const r = e.data;
  if (r.type === "cancel") canceled = true;
  else void speak(r.text, r.voice, r.speed);
};
