/**
 * Export: renders every frame with the same compositor as the preview, mixes the audio offline and writes the file
 * with Mediabunny (WebCodecs). Formats: MP4 (H.264/AAC), WebM (VP9/Opus, optionally see-through), GIF, MP3, WAV, M4A,
 * OGG, PNG/JPG frame, PNG sequence (ZIP).
 * Runs in the page; the editor shows progress and can cancel.
 */
import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  Mp3OutputFormat,
  Mp4OutputFormat,
  OggOutputFormat,
  Output,
  QUALITY_HIGH,
  QUALITY_LOW,
  QUALITY_MEDIUM,
  WavOutputFormat,
  WebMOutputFormat,
  canEncodeAudio,
  canEncodeVideo,
  type AudioCodec,
  type VideoCodec,
} from "mediabunny";
import { OfflineMixer } from "../audio/mix";
import { audibleClips } from "../audio/envelope";
import { layersAt } from "../evaluate";
import type { MediaRuntime } from "../media/runtime";
import { FrameProvider } from "../player";
import { Renderer } from "../render/renderer";
import { ZipWriter } from "./zip";
import type { Project, Us } from "../types";

export type VideoFormat = "mp4" | "webm";
export type AudioFormat = "mp3" | "wav" | "m4a" | "ogg";
export type Quality = "small" | "balanced" | "high";

export type VideoCodecChoice = "auto" | "avc" | "hevc" | "vp9" | "av1";

export type ExportSettings =
  | {
      kind: "video";
      format: VideoFormat;
      codec?: VideoCodecChoice;
      width: number;
      height: number;
      fps: number;
      quality: Quality;
      targetMB?: number;
      from: Us;
      to: Us;
      /** Draw caption tracks into the picture (default true). */
      burnCaptions?: boolean;
      /** WebM only: no background, see-through where nothing is drawn (VP9 with alpha). */
      transparent?: boolean;
    }
  | { kind: "gif"; width: number; fps: number; from: Us; to: Us }
  | { kind: "audio"; format: AudioFormat; from: Us; to: Us }
  | { kind: "frame"; format: "png" | "jpg"; width: number; height: number; at: Us }
  /** Every frame of a range as numbered PNGs in one ZIP (see-through where nothing is drawn when `transparent`). */
  | { kind: "frames"; width: number; height: number; fps: number; from: Us; to: Us; transparent: boolean };

export type ExportResult = { blob: Blob; extension: string; engine: "webcodecs" | "js" };

export class ExportCanceled extends Error {
  constructor() {
    super("canceled");
  }
}

export class ExportError extends Error {
  constructor(public reason: "codec" | "media-missing" | "memory" | "unknown") {
    super(reason);
  }
}

const AUDIO_KBPS = 160;

let encodersRegistered = false;
async function registerFallbackEncoders() {
  if (encodersRegistered) return;
  encodersRegistered = true;
  if (!(await canEncodeAudio("mp3"))) (await import("@mediabunny/mp3-encoder")).registerMp3Encoder();
  if (!(await canEncodeAudio("aac"))) (await import("@mediabunny/aac-encoder")).registerAacEncoder();
}

/** Bitrate for a target file size (MB) and duration, leaving room for sound. */
export function bitrateForTarget(targetMB: number, seconds: number, withAudio: boolean) {
  const totalBits = targetMB * 8 * 1024 * 1024 * 0.95;
  const audioBits = withAudio ? AUDIO_KBPS * 1000 * seconds : 0;
  return Math.max(150_000, Math.floor((totalBits - audioBits) / Math.max(0.1, seconds)));
}

/** Rough size estimate in bytes (shown before export). */
export function estimateBytes(s: ExportSettings, hasAudio: boolean) {
  if (s.kind === "frame") return s.width * s.height * (s.format === "png" ? 1.5 : 0.25);
  if (s.kind === "frames") return s.width * s.height * 1.5 * Math.max(1, Math.round(((s.to - s.from) / 1_000_000) * s.fps));
  const seconds = (s.to - s.from) / 1_000_000;
  if (s.kind === "audio") {
    const kbps = s.format === "wav" ? 1536 : AUDIO_KBPS;
    return (kbps * 1000 * seconds) / 8;
  }
  if (s.kind === "gif") {
    const h = s.width * 0.5625;
    return s.width * h * s.fps * seconds * 0.12;
  }
  if (s.targetMB) return s.targetMB * 1024 * 1024;
  const bpp = s.quality === "small" ? 0.05 : s.quality === "balanced" ? 0.09 : 0.16;
  const videoBits = s.width * s.height * s.fps * bpp * seconds;
  const audioBits = hasAudio ? AUDIO_KBPS * 1000 * seconds : 0;
  return (videoBits + audioBits) / 8;
}

/** Codecs each container can hold, best-supported first. */
export const CONTAINER_CODECS: Record<VideoFormat, VideoCodec[]> = { mp4: ["avc", "hevc", "av1"], webm: ["vp9", "av1", "vp8"] };

async function pickVideoCodec(format: VideoFormat, width: number, height: number, wanted: VideoCodecChoice = "auto"): Promise<VideoCodec | null> {
  const list = CONTAINER_CODECS[format];
  if (wanted !== "auto" && list.includes(wanted) && (await canEncodeVideo(wanted, { width, height }))) return wanted;
  for (const c of list) if (await canEncodeVideo(c, { width, height })) return c;
  return null;
}

/** Which optional codecs this browser can encode at a size (HEVC, AV1). */
export async function encodableCodecs(width: number, height: number) {
  const out: VideoCodecChoice[] = [];
  for (const c of ["avc", "hevc", "vp9", "av1"] as const) if (await canEncodeVideo(c, { width, height }).catch(() => false)) out.push(c);
  return out;
}

/** The project without its caption tracks drawn (captions exported as a separate file instead). */
function withoutCaptions(p: Project): Project {
  return { ...p, tracks: p.tracks.map((t) => (t.kind === "caption" ? { ...t, hidden: true } : t)) };
}

async function pickAudioCodec(format: VideoFormat | AudioFormat): Promise<AudioCodec | null> {
  const map: Record<string, AudioCodec[]> = { mp4: ["aac"], m4a: ["aac"], webm: ["opus"], ogg: ["opus"], mp3: ["mp3"], wav: ["pcm-s16"] };
  for (const c of map[format] ?? []) if (await canEncodeAudio(c, { numberOfChannels: 2, sampleRate: 48_000 })) return c;
  return null;
}

type Progress = (fraction: number) => void;

/** Give the main thread back for a moment (scheduler.yield where available). */
function yieldToPage(): Promise<void> {
  const sched = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (sched?.yield) return sched.yield();
  return new Promise((r) => setTimeout(r, 0));
}

export class Exporter {
  private canceled = false;
  private output: Output | null = null;
  private runtime: MediaRuntime;

  constructor(runtime: MediaRuntime) {
    this.runtime = runtime;
  }

  cancel() {
    this.canceled = true;
    void this.output?.cancel();
  }

  private check() {
    if (this.canceled) throw new ExportCanceled();
  }

  async run(p: Project, s: ExportSettings, onProgress: Progress): Promise<ExportResult> {
    await registerFallbackEncoders();
    try {
      if (s.kind === "frame") return await this.frame(p, s);
      if (s.kind === "frames") return await this.frames(p, s, onProgress);
      if (s.kind === "gif") return await this.gif(p, s, onProgress);
      if (s.kind === "audio") return await this.audioOnly(p, s, onProgress);
      return await this.video(p, s, onProgress);
    } finally {
      await this.runtime.releaseExcept(new Set(), "export:");
    }
  }

  private makeRenderer(w: number, h: number, alpha = false) {
    const canvas = new OffscreenCanvas(w, h);
    const r = new Renderer(canvas, { preserve: true, alpha });
    r.resize(w, h);
    return r;
  }

  private async frame(p: Project, s: Extract<ExportSettings, { kind: "frame" }>): Promise<ExportResult> {
    const r = this.makeRenderer(s.width, s.height);
    try {
      const frames = new FrameProvider(this.runtime, "export:");
      const layers = layersAt(p, s.at);
      await frames.prepare(p, layers, false);
      r.render(p, layers, frames.lookup, s.at / 1_000_000);
      const blob = await (r.canvas as OffscreenCanvas).convertToBlob({ type: s.format === "png" ? "image/png" : "image/jpeg", quality: 0.92 });
      return { blob, extension: s.format, engine: "webcodecs" };
    } finally {
      r.dispose();
    }
  }

  private async frames(p: Project, s: Extract<ExportSettings, { kind: "frames" }>, onProgress: Progress): Promise<ExportResult> {
    const r = this.makeRenderer(s.width, s.height, s.transparent);
    const zip = new ZipWriter();
    const frames = new FrameProvider(this.runtime, "export:");
    try {
      const total = Math.max(1, Math.round(((s.to - s.from) / 1_000_000) * s.fps));
      const digits = Math.max(4, String(total).length);
      for (let i = 0; i < total; i++) {
        this.check();
        const t = s.from + Math.round((i * 1_000_000) / s.fps);
        const layers = layersAt(p, t);
        await frames.prepare(p, layers, true);
        r.render(p, layers, frames.lookup, t / 1_000_000, { transparent: s.transparent });
        const blob = await (r.canvas as OffscreenCanvas).convertToBlob({ type: "image/png" });
        zip.add(`frame_${String(i + 1).padStart(digits, "0")}.png`, new Uint8Array(await blob.arrayBuffer()));
        onProgress((i + 1) / total);
        if (i % 2 === 1) await yieldToPage();
      }
      return { blob: zip.finish(), extension: "zip", engine: "webcodecs" };
    } finally {
      r.dispose();
    }
  }

  private async video(p: Project, s: Extract<ExportSettings, { kind: "video" }>, onProgress: Progress): Promise<ExportResult> {
    const transparent = Boolean(s.transparent && s.format === "webm");
    const codec = transparent ? ((await canEncodeVideo("vp9", { width: s.width, height: s.height })) ? "vp9" : null) : await pickVideoCodec(s.format, s.width, s.height, s.codec);
    if (!codec) throw new ExportError("codec");
    if (s.burnCaptions === false) p = withoutCaptions(p);
    const hasAudio = audibleClips(p).length > 0;
    const audioCodec = hasAudio ? await pickAudioCodec(s.format) : null;
    const seconds = (s.to - s.from) / 1_000_000;
    const target = new BufferTarget();
    const output = new Output({
      format: s.format === "mp4" ? new Mp4OutputFormat({ fastStart: "in-memory" }) : new WebMOutputFormat(),
      target,
    });
    this.output = output;
    const r = this.makeRenderer(s.width, s.height, transparent);
    const quality = s.quality === "small" ? QUALITY_LOW : s.quality === "balanced" ? QUALITY_MEDIUM : QUALITY_HIGH;
    const videoSource = new CanvasSource(r.canvas as OffscreenCanvas, {
      codec,
      quality: s.targetMB ? undefined : quality,
      bitrate: s.targetMB ? bitrateForTarget(s.targetMB, seconds, Boolean(audioCodec)) : undefined,
      keyFrameInterval: 2,
      alpha: transparent ? "keep" : "discard",
    });
    output.addVideoTrack(videoSource, { frameRate: s.fps });
    let audioSource: AudioBufferSource | null = null;
    if (audioCodec) {
      audioSource = new AudioBufferSource({ codec: audioCodec, bitrate: AUDIO_KBPS * 1000 });
      output.addAudioTrack(audioSource);
    }
    const mixer = audioCodec ? new OfflineMixer(this.runtime, p) : null;
    const frames = new FrameProvider(this.runtime, "export:");
    try {
      await output.start();
      if (mixer) await mixer.open(s.from);
      const total = Math.max(1, Math.round(seconds * s.fps));
      const ctx = new OfflineAudioContext(2, 1, 48_000);
      let audioDone = 0; // seconds of audio written
      for (let i = 0; i < total; i++) {
        this.check();
        const t = s.from + Math.round((i * 1_000_000) / s.fps);
        const layers = layersAt(p, t);
        await frames.prepare(p, layers, true);
        r.render(p, layers, frames.lookup, t / 1_000_000, { transparent });
        await videoSource.add(i / s.fps, 1 / s.fps);
        // Keep audio about 1 second ahead of video, in 1 second blocks.
        if (mixer && audioSource) {
          while (audioDone < Math.min(seconds, (i + 1) / s.fps + 1)) {
            this.check();
            const len = Math.min(1, seconds - audioDone);
            const n = Math.max(1, Math.round(len * mixer.rate));
            const [l, rr] = await mixer.block(s.from + audioDone * 1_000_000, n);
            const buf = ctx.createBuffer(2, n, mixer.rate);
            buf.copyToChannel(l, 0);
            buf.copyToChannel(rr, 1);
            await audioSource.add(buf);
            audioDone += len;
          }
        }
        if (i % 3 === 0) onProgress(i / total);
        // Let the page handle input and paint, so editing continues during a background export.
        if (i % 2 === 1) await yieldToPage();
      }
      this.check();
      await output.finalize();
      onProgress(1);
      const mime = s.format === "mp4" ? "video/mp4" : "video/webm";
      return { blob: new Blob([target.buffer!], { type: mime }), extension: s.format, engine: "webcodecs" };
    } catch (e) {
      if (this.canceled) throw new ExportCanceled();
      if (output.state !== "finalized") await output.cancel().catch(() => undefined);
      throw e instanceof ExportCanceled ? e : e instanceof RangeError ? new ExportError("memory") : e;
    } finally {
      await mixer?.close();
      r.dispose();
    }
  }

  private async audioOnly(p: Project, s: Extract<ExportSettings, { kind: "audio" }>, onProgress: Progress): Promise<ExportResult> {
    const codec = await pickAudioCodec(s.format);
    if (!codec) throw new ExportError("codec");
    const seconds = (s.to - s.from) / 1_000_000;
    const target = new BufferTarget();
    const format =
      s.format === "mp3" ? new Mp3OutputFormat() : s.format === "wav" ? new WavOutputFormat() : s.format === "ogg" ? new OggOutputFormat() : new Mp4OutputFormat({ fastStart: "in-memory" });
    const output = new Output({ format, target });
    this.output = output;
    const source = new AudioBufferSource(codec.startsWith("pcm") ? { codec } : { codec, bitrate: (s.format === "mp3" ? 192 : AUDIO_KBPS) * 1000 });
    output.addAudioTrack(source);
    const mixer = new OfflineMixer(this.runtime, p);
    try {
      await output.start();
      await mixer.open(s.from);
      const ctx = new OfflineAudioContext(2, 1, 48_000);
      let done = 0;
      while (done < seconds) {
        this.check();
        const len = Math.min(1, seconds - done);
        const n = Math.max(1, Math.round(len * mixer.rate));
        const [l, r] = await mixer.block(s.from + done * 1_000_000, n);
        const buf = ctx.createBuffer(2, n, mixer.rate);
        buf.copyToChannel(l, 0);
        buf.copyToChannel(r, 1);
        await source.add(buf);
        done += len;
        onProgress(done / seconds);
        await yieldToPage();
      }
      await output.finalize();
      const mime = { mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", m4a: "audio/mp4" }[s.format];
      return { blob: new Blob([target.buffer!], { type: mime }), extension: s.format, engine: "webcodecs" };
    } catch (e) {
      if (this.canceled) throw new ExportCanceled();
      await output.cancel().catch(() => undefined);
      throw e;
    } finally {
      await mixer.close();
    }
  }

  private async gif(p: Project, s: Extract<ExportSettings, { kind: "gif" }>, onProgress: Progress): Promise<ExportResult> {
    const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
    const width = Math.max(16, Math.round(s.width / 2) * 2);
    const height = Math.max(16, Math.round((width * p.settings.height) / p.settings.width / 2) * 2);
    const r = this.makeRenderer(width, height);
    const read = new OffscreenCanvas(width, height);
    const rctx = read.getContext("2d", { willReadFrequently: true })!;
    const frames = new FrameProvider(this.runtime, "export:");
    const gif = GIFEncoder();
    try {
      const seconds = (s.to - s.from) / 1_000_000;
      const total = Math.max(1, Math.round(seconds * s.fps));
      const delay = Math.round(1000 / s.fps);
      for (let i = 0; i < total; i++) {
        this.check();
        const t = s.from + Math.round((i * 1_000_000) / s.fps);
        const layers = layersAt(p, t);
        await frames.prepare(p, layers, true);
        r.render(p, layers, frames.lookup, t / 1_000_000);
        rctx.drawImage(r.canvas as OffscreenCanvas, 0, 0);
        const { data } = rctx.getImageData(0, 0, width, height);
        const palette = quantize(data, 256);
        const index = applyPalette(data, palette);
        gif.writeFrame(index, width, height, { palette, delay });
        if (i % 2 === 0) onProgress(i / total);
        // Let the page breathe.
        if (i % 2 === 0) await yieldToPage();
      }
      gif.finish();
      onProgress(1);
      return { blob: new Blob([gif.bytes()], { type: "image/gif" }), extension: "gif", engine: "js" };
    } finally {
      r.dispose();
    }
  }
}
