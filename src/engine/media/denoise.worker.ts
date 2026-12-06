/**
 * Makes a cleaned-up copy of a file's sound with RNNoise (a small neural network built for speech, compiled to
 * WebAssembly), off the main thread. Same length and timing as the original, so a clip can switch to it without
 * moving. "Light" mixes some of the original back in for a more natural voice. The finished file goes back as bytes;
 * the editor keeps it in the browser's private storage. Nothing leaves the device.
 */
import { DenoiseState, Rnnoise } from "@shiguredo/rnnoise-wasm";
import { ALL_FORMATS, AudioSample, AudioSampleSink, AudioSampleSource, BlobSource, BufferTarget, Input, Mp4OutputFormat, Output, QUALITY_HIGH, WebMOutputFormat, canEncodeAudio } from "mediabunny";
import type { DenoiseStrength } from "../types";

export type DenoiseRequest = { type: "run"; file: File; strength: DenoiseStrength } | { type: "cancel" };
export type DenoiseMessage =
  | { type: "progress"; value: number }
  | { type: "done"; bytes: ArrayBuffer; mime: string; ext: string }
  | { type: "error"; reason: "no-audio" | "codec" | "read" | "canceled"; detail?: string };

const RATE = 48_000;
/** Share of the cleaned signal: "light" keeps 35 % of the original. */
const WET: Record<DenoiseStrength, number> = { light: 0.65, strong: 1 };
const BLOCK = 4800;

let canceled = false;
let rnnoise: Promise<Rnnoise> | null = null;
const post = (m: DenoiseMessage, transfer: Transferable[] = []) => (self as unknown as { postMessage(m: DenoiseMessage, t: Transferable[]): void }).postMessage(m, transfer);

/** Streaming linear resampler for one channel. */
class Resampler {
  private pos = 0;
  private last = 0;
  constructor(private ratio: number) {}
  /** `ratio` = input rate / output rate. */
  push(input: Float32Array, out: number[]) {
    if (this.ratio === 1) {
      for (let i = 0; i < input.length; i++) out.push(input[i]!);
      return;
    }
    // pos is in input samples, relative to the start of `input`; index -1 is the last sample of the previous chunk.
    while (this.pos < input.length - 1) {
      const i = Math.floor(this.pos);
      const f = this.pos - i;
      const a = i < 0 ? this.last : input[i]!;
      const b = input[i + 1]!;
      out.push(a + (b - a) * f);
      this.pos += this.ratio;
    }
    this.pos -= input.length;
    this.last = input[input.length - 1] ?? this.last;
  }
}

async function run(file: File, strength: DenoiseStrength) {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track || !(await track.canDecode())) return post({ type: "error", reason: "no-audio" });
    const channels = Math.min(2, track.numberOfChannels);
    const duration = await track.computeDuration();
    const mp4 = await canEncodeAudio("aac", { numberOfChannels: channels, sampleRate: RATE });
    const opus = !mp4 && (await canEncodeAudio("opus", { numberOfChannels: channels, sampleRate: RATE }));
    if (!mp4 && !opus) return post({ type: "error", reason: "codec" });
    const target = new BufferTarget();
    const output = new Output({ format: mp4 ? new Mp4OutputFormat({ fastStart: "in-memory" }) : new WebMOutputFormat(), target });
    const source = new AudioSampleSource({ codec: mp4 ? "aac" : "opus", bitrate: QUALITY_HIGH });
    output.addAudioTrack(source);
    await output.start();

    rnnoise ??= Rnnoise.load();
    const rn = await rnnoise;
    const size = rn.frameSize;
    const states: DenoiseState[] = Array.from({ length: channels }, () => rn.createDenoiseState());
    const wet = WET[strength];
    let resamplers: Resampler[] | null = null;
    const pending: number[][] = Array.from({ length: channels }, () => []);
    const ready: Float32Array[] = Array.from({ length: channels }, () => new Float32Array(BLOCK));
    let readyLen = 0;
    let written = 0;
    const frame = new Float32Array(size);

    const flush = async (n: number) => {
      if (!n) return;
      const data = new Float32Array(n * channels);
      for (let c = 0; c < channels; c++) data.set(ready[c]!.subarray(0, n), c * n);
      const sample = new AudioSample({ data, format: "f32-planar", numberOfChannels: channels, sampleRate: RATE, timestamp: written / RATE });
      await source.add(sample);
      sample.close();
      written += n;
      readyLen = 0;
    };

    /** Run RNNoise over every full frame waiting in `pending`. */
    const process = async () => {
      while (pending[0]!.length >= size) {
        for (let c = 0; c < channels; c++) {
          const src = pending[c]!.splice(0, size);
          for (let i = 0; i < size; i++) frame[i] = src[i]! * 32768;
          states[c]!.processFrame(frame);
          const out = ready[c]!;
          for (let i = 0; i < size; i++) out[readyLen + i] = (wet * frame[i]!) / 32768 + (1 - wet) * src[i]!;
        }
        readyLen += size;
        if (readyLen + size > BLOCK) await flush(readyLen);
      }
    };

    let plane = new Float32Array(0);
    for await (const sample of new AudioSampleSink(track).samples()) {
      try {
        if (canceled) return post({ type: "error", reason: "canceled" });
        resamplers ??= Array.from({ length: channels }, () => new Resampler(sample.sampleRate / RATE));
        if (plane.length < sample.numberOfFrames) plane = new Float32Array(sample.numberOfFrames);
        for (let c = 0; c < channels; c++) {
          const ci = Math.min(c, sample.numberOfChannels - 1);
          const view = plane.subarray(0, sample.numberOfFrames);
          sample.copyTo(view, { planeIndex: ci, format: "f32-planar" });
          resamplers[c]!.push(view, pending[c]!);
        }
        await process();
        post({ type: "progress", value: Math.min(1, (sample.timestamp + sample.duration) / Math.max(0.001, duration)) });
      } finally {
        sample.close();
      }
    }
    // Pad the last partial frame with silence, then cut the file back to the original length.
    const tail = pending[0]!.length;
    if (tail) {
      for (const p of pending) while (p.length < size) p.push(0);
      await process();
    }
    await flush(Math.min(readyLen, Math.max(0, Math.round(duration * RATE) - written)));
    for (const s of states) s.destroy();
    await output.finalize();
    const bytes = target.buffer!;
    post({ type: "done", bytes, mime: mp4 ? "audio/mp4" : "audio/webm", ext: mp4 ? "m4a" : "webm" }, [bytes]);
  } catch (err) {
    post({ type: "error", reason: "read", detail: String(err).slice(0, 200) });
  } finally {
    input.dispose();
  }
}

self.addEventListener("message", (e: MessageEvent<DenoiseRequest>) => {
  if (e.data.type === "cancel") {
    canceled = true;
    return;
  }
  canceled = false;
  void run(e.data.file, e.data.strength);
});
