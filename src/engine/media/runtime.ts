/**
 * Live media for one editor session: open inputs, decoded images, video frame readers, thumbnails and
 * waveforms. Files come from the local store; nothing is fetched from a server.
 */
import { ALL_FORMATS, AudioBufferSink, BlobSource, CanvasSink, Input, VideoSampleSink, type VideoSample } from "mediabunny";
import type { LutData } from "../render/renderer";
import type { LutItem, MediaItem } from "../types";
import { parseCube } from "./lut";
import { loadBitmap } from "./probe";
import { getFile } from "./store";

type Opened = { file: File; input: Input | null; bitmap: ImageBitmap | null };

/** Sequential + random-access reader of video frames for one clip. Calls are serialised. */
export class VideoReader {
  private iter: AsyncGenerator<VideoSample, void, unknown> | null = null;
  private current: VideoSample | null = null;
  private next: VideoSample | null = null;
  private chain: Promise<unknown> = Promise.resolve();
  private disposed = false;

  constructor(private sink: VideoSampleSink) {}

  /**
   * The frame shown at `t` seconds. `sequential` (playback, export) walks forward with an iterator so each
   * frame decodes once; otherwise (scrubbing) it seeks.
   */
  frameAt(t: number, sequential: boolean): Promise<VideoSample | null> {
    const run = this.chain.then(() => this.read(t, sequential));
    this.chain = run.catch(() => null);
    return run;
  }

  private async read(t: number, sequential: boolean): Promise<VideoSample | null> {
    if (this.disposed) return null;
    const cur = this.current;
    // Same frame as last time.
    if (cur && t >= cur.timestamp && (this.next ? t < this.next.timestamp : t < cur.timestamp + Math.max(cur.duration, 0.001))) return cur;
    const jump = !cur || t < cur.timestamp || t > cur.timestamp + 1.5;
    if (!sequential || jump || !this.iter) {
      if (!sequential) {
        await this.reset();
        const s = await this.sink.getSample(t);
        if (this.disposed) {
          s?.close();
          return null;
        }
        this.current = s;
        return s;
      }
      await this.reset();
      this.iter = this.sink.samples(t);
      const first = await this.iter.next();
      this.current = first.done ? null : first.value;
      const second = await this.iter.next();
      this.next = second.done ? null : second.value;
    }
    while (this.next && this.next.timestamp <= t) {
      this.current?.close();
      this.current = this.next;
      const r = await this.iter!.next();
      this.next = r.done ? null : r.value;
    }
    return this.current;
  }

  private async reset() {
    this.current?.close();
    this.next?.close();
    this.current = null;
    this.next = null;
    if (this.iter) {
      const it = this.iter;
      this.iter = null;
      await it.return(undefined).catch(() => undefined);
    }
  }

  async dispose() {
    this.disposed = true;
    await this.chain.catch(() => null);
    await this.reset();
  }
}

export class MediaRuntime {
  private opened = new Map<string, Promise<Opened | null>>();
  private readers = new Map<string, VideoReader>();
  private thumbs = new Map<string, Promise<string[]>>();
  private waves = new Map<string, Promise<Float32Array | null>>();
  private items = new Map<string, MediaItem>();
  private lutCache = new Map<string, Promise<LutData | null>>();

  register(item: MediaItem, file?: File) {
    this.items.set(item.id, item);
    if (file && !this.opened.has(item.id)) this.opened.set(item.id, this.openFile(item, file));
  }

  private async openFile(item: MediaItem, file: File): Promise<Opened> {
    if (item.kind === "image") return { file, input: null, bitmap: await loadBitmap(file) };
    return { file, input: new Input({ source: new BlobSource(file), formats: ALL_FORMATS }), bitmap: null };
  }

  /** Open (from memory or the local store). Null when the file is missing on this device. */
  open(item: MediaItem): Promise<Opened | null> {
    this.items.set(item.id, item);
    let p = this.opened.get(item.id);
    if (!p) {
      p = (async () => {
        const file = await getFile(item.storeKey, item.name, item.mime);
        if (!file) return null;
        return this.openFile(item, file);
      })().catch(() => null);
      this.opened.set(item.id, p);
    }
    return p;
  }

  async isAvailable(item: MediaItem) {
    // A compound clip's contents have no file of their own.
    if (item.kind === "sequence") return true;
    return Boolean(await this.open(item));
  }

  async file(item: MediaItem) {
    return (await this.open(item))?.file ?? null;
  }

  async bitmap(item: MediaItem) {
    return (await this.open(item))?.bitmap ?? null;
  }

  async input(item: MediaItem) {
    return (await this.open(item))?.input ?? null;
  }

  /** One reader per key (clip id, or clip id + "/export"). */
  async reader(key: string, item: MediaItem): Promise<VideoReader | null> {
    const existing = this.readers.get(key);
    if (existing) return existing;
    const input = await this.input(item);
    const track = await input?.getPrimaryVideoTrack();
    if (!track) return null;
    if (this.readers.has(key)) return this.readers.get(key)!;
    const r = new VideoReader(new VideoSampleSink(track));
    this.readers.set(key, r);
    return r;
  }

  async releaseReader(key: string) {
    const r = this.readers.get(key);
    this.readers.delete(key);
    await r?.dispose();
  }

  /** Drop readers that are not in `keep` (clips scrolled out of use). */
  async releaseExcept(keep: Set<string>, prefix = "") {
    for (const key of [...this.readers.keys()]) if (key.startsWith(prefix) && !keep.has(key)) await this.releaseReader(key);
  }

  async audioSink(item: MediaItem) {
    const input = await this.input(item);
    const track = await input?.getPrimaryAudioTrack();
    if (!track || !(await track.canDecode())) return null;
    return new AudioBufferSink(track);
  }

  /** Small JPEG data URLs across the clip, for the filmstrip and the media panel. */
  thumbnails(item: MediaItem, count = 8): Promise<string[]> {
    const key = `${item.id}:${count}`;
    let p = this.thumbs.get(key);
    if (!p) {
      p = (async () => {
        if (item.kind === "audio") return [];
        const opened = await this.open(item);
        if (!opened) return [];
        const h = 72;
        const w = Math.max(16, Math.round((h * (item.width || 16)) / (item.height || 9)));
        const out = new OffscreenCanvas(w, h);
        const ctx = out.getContext("2d")!;
        const urls: string[] = [];
        const toUrl = async () => {
          const blob = await out.convertToBlob({ type: "image/jpeg", quality: 0.6 });
          return URL.createObjectURL(blob);
        };
        if (opened.bitmap) {
          ctx.drawImage(opened.bitmap, 0, 0, w, h);
          return [await toUrl()];
        }
        const track = await opened.input?.getPrimaryVideoTrack();
        if (!track) return [];
        const sink = new CanvasSink(track, { width: w, height: h, fit: "cover" });
        const dur = item.duration / 1_000_000;
        const times = Array.from({ length: count }, (_, i) => Math.min(dur - 0.05, (dur * (i + 0.5)) / count));
        for await (const wc of sink.canvasesAtTimestamps(times)) {
          if (!wc) continue;
          ctx.drawImage(wc.canvas, 0, 0, w, h);
          urls.push(await toUrl());
        }
        return urls;
      })().catch(() => []);
      this.thumbs.set(key, p);
    }
    return p;
  }

  /** Peak values (0..1), `perSecond` per source second, for drawing waveforms. */
  waveform(item: MediaItem, perSecond = 25): Promise<Float32Array | null> {
    let p = this.waves.get(item.id);
    if (!p) {
      p = (async () => {
        const sink = await this.audioSink(item);
        if (!sink) return null;
        const total = Math.ceil((item.duration / 1_000_000) * perSecond) + 1;
        const peaks = new Float32Array(total);
        for await (const { buffer, timestamp } of sink.buffers()) {
          const ch = buffer.getChannelData(0);
          const rate = buffer.sampleRate;
          const step = Math.max(1, Math.floor(rate / perSecond));
          for (let i = 0; i < ch.length; i += step) {
            let peak = 0;
            const end = Math.min(ch.length, i + step);
            for (let j = i; j < end; j += 4) peak = Math.max(peak, Math.abs(ch[j]!));
            const idx = Math.floor((timestamp + i / rate) * perSecond);
            if (idx >= 0 && idx < total) peaks[idx] = Math.max(peaks[idx]!, peak);
          }
        }
        return peaks;
      })().catch(() => null);
      this.waves.set(item.id, p);
    }
    return p;
  }

  /** Parsed LUT from the local store (null when missing or broken). */
  lut(item: LutItem): Promise<LutData | null> {
    let p = this.lutCache.get(item.id);
    if (!p) {
      p = (async () => {
        const file = await getFile(item.storeKey, item.name, "text/plain");
        if (!file) return null;
        const { size, data } = parseCube(await file.text());
        return { size, data };
      })().catch(() => null);
      this.lutCache.set(item.id, p);
    }
    return p;
  }

  /** One full-size frame of a video (or the image) as a PNG file, for freeze frames. */
  async grabFrame(item: MediaItem, seconds: number): Promise<File | null> {
    const opened = await this.open(item);
    if (!opened) return null;
    let canvas: OffscreenCanvas;
    if (opened.bitmap) {
      canvas = new OffscreenCanvas(opened.bitmap.width, opened.bitmap.height);
      canvas.getContext("2d")!.drawImage(opened.bitmap, 0, 0);
    } else {
      const track = await opened.input?.getPrimaryVideoTrack();
      if (!track) return null;
      const sink = new CanvasSink(track, { poolSize: 0 });
      const wrapped = await sink.getCanvas(Math.max(0, seconds));
      if (!wrapped) return null;
      canvas = new OffscreenCanvas(wrapped.canvas.width, wrapped.canvas.height);
      canvas.getContext("2d")!.drawImage(wrapped.canvas, 0, 0);
    }
    const blob = await canvas.convertToBlob({ type: "image/png" });
    return new File([blob], `${item.name.replace(/\.[^.]+$/, "")}-frame.png`, { type: "image/png" });
  }

  async forget(mediaId: string) {
    const p = this.opened.get(mediaId);
    this.opened.delete(mediaId);
    const o = await p;
    o?.input?.dispose();
    o?.bitmap?.close();
    for (const urls of [await this.thumbs.get(`${mediaId}:8`)]) urls?.forEach((u) => URL.revokeObjectURL(u));
  }

  async dispose() {
    for (const key of [...this.readers.keys()]) await this.releaseReader(key);
    for (const id of [...this.opened.keys()]) await this.forget(id);
  }
}
