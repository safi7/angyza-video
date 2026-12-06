/**
 * Reads a file for the smart tools, off the main thread: the sound as loudness + onset frames (pauses, beats), or
 * small frames of the picture and how much each differs from the one before (scene changes). Only numbers go back
 * to the editor. Nothing leaves the device.
 */
import { ALL_FORMATS, AudioSampleSink, BlobSource, CanvasSink, Input } from "mediabunny";
import { AudioFeatures, frameDifference, type AudioAnalysis } from "../analysis";

export type AnalysisRequest = { kind: "audio" | "scenes"; file: File; start: number; end: number };
export type AnalysisMessage =
  | { type: "progress"; value: number }
  | { type: "audio"; result: AudioAnalysis }
  | { type: "scenes"; frames: { t: number; d: number }[] }
  | { type: "error"; reason: "no-audio" | "no-video" | "read" | "canceled"; detail?: string };

let canceled = false;
const post = (m: AnalysisMessage, transfer: Transferable[] = []) => (self as unknown as { postMessage(m: AnalysisMessage, t: Transferable[]): void }).postMessage(m, transfer);

async function audio(input: Input, start: number, end: number) {
  const track = await input.getPrimaryAudioTrack();
  if (!track || !(await track.canDecode())) return post({ type: "error", reason: "no-audio" });
  // AudioBuffer doesn't exist in workers: read raw samples and mix them down to mono here.
  const sink = new AudioSampleSink(track);
  let features: AudioFeatures | null = null;
  let mono = new Float32Array(0);
  let plane = new Float32Array(0);
  for await (const sample of sink.samples(start, end)) {
    try {
      if (canceled) return post({ type: "error", reason: "canceled" });
      const frames = sample.numberOfFrames;
      const channels = sample.numberOfChannels;
      const rate = sample.sampleRate;
      features ??= new AudioFeatures(rate, Math.max(start, sample.timestamp));
      if (mono.length < frames) {
        mono = new Float32Array(frames);
        plane = new Float32Array(frames);
      }
      const out = mono.subarray(0, frames);
      out.fill(0);
      for (let c = 0; c < channels; c++) {
        sample.copyTo(plane, { planeIndex: c, format: "f32-planar" });
        for (let i = 0; i < frames; i++) out[i] = out[i]! + plane[i]! / channels;
      }
      // Skip the part of the first sample before `start`.
      const skip = sample.timestamp < start ? Math.min(frames, Math.round((start - sample.timestamp) * rate)) : 0;
      features.push(out.subarray(skip));
      post({ type: "progress", value: Math.min(1, (sample.timestamp + sample.duration - start) / Math.max(0.001, end - start)) });
    } finally {
      sample.close();
    }
  }
  if (!features) return post({ type: "error", reason: "no-audio" });
  const result = features.result();
  post({ type: "audio", result }, [result.db.buffer, result.flux.buffer]);
}

async function scenes(input: Input, start: number, end: number) {
  const track = await input.getPrimaryVideoTrack();
  if (!track || !(await track.canDecode())) return post({ type: "error", reason: "no-video" });
  // 64 x 36 is plenty to see a cut and keeps decoding cheap.
  const sink = new CanvasSink(track, { width: 64, height: 36, fit: "fill", poolSize: 2 });
  const frames: { t: number; d: number }[] = [];
  let prev: Uint8ClampedArray | null = null;
  for await (const wc of sink.canvases(start, end)) {
    if (canceled) return post({ type: "error", reason: "canceled" });
    const ctx = (wc.canvas as OffscreenCanvas).getContext("2d", { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D;
    const data = ctx.getImageData(0, 0, 64, 36).data;
    frames.push({ t: wc.timestamp, d: prev ? frameDifference(prev, data) : 0 });
    prev = new Uint8ClampedArray(data);
    if (frames.length % 15 === 0) post({ type: "progress", value: Math.min(1, (wc.timestamp - start) / Math.max(0.001, end - start)) });
  }
  if (!frames.length) return post({ type: "error", reason: "no-video" });
  post({ type: "scenes", frames });
}

self.onmessage = async (e: MessageEvent<AnalysisRequest | { type: "cancel" }>) => {
  if ("type" in e.data && e.data.type === "cancel") {
    canceled = true;
    return;
  }
  const req = e.data as AnalysisRequest;
  canceled = false;
  const input = new Input({ source: new BlobSource(req.file), formats: ALL_FORMATS });
  try {
    if (req.kind === "audio") await audio(input, req.start, req.end);
    else await scenes(input, req.start, req.end);
  } catch (err) {
    post({ type: "error", reason: "read", detail: String(err).slice(0, 200) });
  } finally {
    input.dispose();
  }
};
