/**
 * Builds a reversed copy of part of a video, off the main thread. Frames are decoded in short segments from the end
 * backwards (so only one segment is in memory at a time), re-encoded in reverse order, and the sound is reversed too.
 * The result streams straight into the browser's private storage (OPFS) when it can, else comes back as bytes.
 * Nothing leaves the device.
 */
import {
  ALL_FORMATS,
  AudioSample,
  AudioSampleSink,
  AudioSampleSource,
  BlobSource,
  BufferTarget,
  CanvasSink,
  CanvasSource,
  Input,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  StreamTarget,
  WebMOutputFormat,
  canEncodeAudio,
  canEncodeVideo,
  type StreamTargetChunk,
} from "mediabunny";

export type ReverseRequest = { file: File; start: number; end: number; key: string };
export type ReverseMessage =
  | { type: "progress"; value: number }
  | { type: "done"; key: string; mime: string; ext: string; bytes?: ArrayBuffer }
  | { type: "error"; reason: "codec" | "memory" | "read" | "canceled" };

let canceled = false;

const post = (m: ReverseMessage, transfer: Transferable[] = []) => (self as unknown as { postMessage(m: ReverseMessage, t: Transferable[]): void }).postMessage(m, transfer);

async function opfsWritable(key: string): Promise<FileSystemWritableFileStream | null> {
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle("angcut-media", { create: true });
    const handle = await dir.getFileHandle(key, { create: true });
    return "createWritable" in handle ? await handle.createWritable() : null;
  } catch {
    return null;
  }
}

async function run({ file, start, end, key }: ReverseRequest) {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const video = await input.getPrimaryVideoTrack();
  if (!video || !(await video.canDecode())) throw new Error("read");
  const audio = await input.getPrimaryAudioTrack();
  const audioOk = Boolean(audio && (await audio.canDecode()));
  const width = await video.getDisplayWidth();
  const height = await video.getDisplayHeight();
  const stats = await video.computePacketStats(200).catch(() => null);
  const fps = Math.min(120, Math.max(1, stats?.averagePacketRate || 30));

  const mp4 = await canEncodeVideo("avc", { width, height });
  const codec = mp4 ? "avc" : (await canEncodeVideo("vp9", { width, height })) ? "vp9" : null;
  if (!codec) throw new Error("codec");
  const audioCodec = audioOk ? (mp4 ? ((await canEncodeAudio("aac")) ? "aac" : null) : (await canEncodeAudio("opus")) ? "opus" : null) : null;

  const writable = await opfsWritable(key);
  const target = writable ? new StreamTarget(writable as unknown as WritableStream<StreamTargetChunk>, { chunked: true }) : new BufferTarget();
  const output = new Output({ format: mp4 ? new Mp4OutputFormat({ fastStart: false }) : new WebMOutputFormat(), target });
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d")!;
  const videoSource = new CanvasSource(canvas, { codec, bitrate: QUALITY_HIGH, keyFrameInterval: 1 });
  output.addVideoTrack(videoSource, { frameRate: fps });
  const audioSource = audioCodec ? new AudioSampleSource({ codec: audioCodec, bitrate: 192_000 }) : null;
  if (audioSource) output.addAudioTrack(audioSource);
  await output.start();

  const total = end - start;
  // About 250 MB of decoded frames per segment at most.
  const perFrame = width * height * 4;
  const framesPerSegment = Math.max(4, Math.min(30, Math.floor((250 * 1024 * 1024) / perFrame)));
  const segment = framesPerSegment / fps;
  const sink = new CanvasSink(video, { poolSize: 0 });

  try {
    let done = 0;
    for (let segEnd = end; segEnd > start + 1e-4; segEnd -= segment) {
      if (canceled) throw new Error("canceled");
      const segStart = Math.max(start, segEnd - segment);
      const frames: { canvas: OffscreenCanvas | HTMLCanvasElement; timestamp: number; duration: number }[] = [];
      for await (const wc of sink.canvases(segStart, segEnd)) {
        if (wc.timestamp >= segEnd - 1e-6) break;
        if (wc.timestamp + wc.duration <= segStart + 1e-6) continue;
        frames.push({ canvas: wc.canvas, timestamp: wc.timestamp, duration: wc.duration || 1 / fps });
      }
      for (let i = frames.length - 1; i >= 0; i--) {
        const f = frames[i]!;
        const fEnd = Math.min(end, f.timestamp + f.duration);
        const ts = Math.max(0, end - fEnd);
        ctx.drawImage(f.canvas as CanvasImageSource, 0, 0, width, height);
        await videoSource.add(ts, Math.max(1 / fps / 4, Math.min(f.duration, fEnd - Math.max(start, f.timestamp))));
      }
      frames.length = 0;
      done += segEnd - segStart;
      post({ type: "progress", value: Math.min(0.95, (done / total) * (audioSource ? 0.85 : 0.95)) });
    }

    if (audioSource && audio) {
      // Sound: read the range, reverse every channel, write it in 1 s pieces.
      const asink = new AudioSampleSink(audio);
      const chunks: { data: Float32Array[]; rate: number }[] = [];
      let rate = 48_000;
      let channels = 2;
      for await (const s of asink.samples(start, end)) {
        if (canceled) throw new Error("canceled");
        rate = s.sampleRate;
        channels = s.numberOfChannels;
        const from = Math.max(0, Math.round((start - s.timestamp) * rate));
        const to = Math.min(s.numberOfFrames, Math.round((end - s.timestamp) * rate));
        if (to > from) {
          const data: Float32Array[] = [];
          for (let c = 0; c < channels; c++) {
            const buf = new Float32Array(s.numberOfFrames);
            s.copyTo(buf, { planeIndex: c, format: "f32-planar" });
            data.push(buf.subarray(from, to));
          }
          chunks.push({ data, rate });
        }
        s.close();
      }
      const length = chunks.reduce((n, c) => n + c.data[0]!.length, 0);
      const planes = Array.from({ length: channels }, () => new Float32Array(length));
      let pos = length;
      for (const c of chunks) {
        const n = c.data[0]!.length;
        pos -= n;
        for (let ch = 0; ch < channels; ch++) {
          const src = c.data[ch] ?? c.data[0]!;
          const dst = planes[ch]!;
          for (let i = 0; i < n; i++) dst[pos + (n - 1 - i)] = src[i]!;
        }
      }
      for (let off = 0; off < length; off += rate) {
        const n = Math.min(rate, length - off);
        const data = new Float32Array(n * channels);
        for (let ch = 0; ch < channels; ch++) data.set(planes[ch]!.subarray(off, off + n), ch * n);
        const sample = new AudioSample({ data, format: "f32-planar", numberOfChannels: channels, sampleRate: rate, timestamp: off / rate });
        await audioSource.add(sample);
        sample.close();
      }
    }
    await output.finalize();
    const mime = mp4 ? "video/mp4" : "video/webm";
    const ext = mp4 ? "mp4" : "webm";
    if (target instanceof BufferTarget) {
      const bytes = target.buffer!;
      post({ type: "done", key, mime, ext, bytes }, [bytes]);
    } else post({ type: "done", key, mime, ext });
  } catch (e) {
    await output.cancel().catch(() => undefined);
    throw e;
  } finally {
    input.dispose();
  }
}

self.onmessage = (e: MessageEvent<ReverseRequest | { type: "cancel" }>) => {
  if ("type" in e.data && e.data.type === "cancel") {
    canceled = true;
    return;
  }
  canceled = false;
  run(e.data as ReverseRequest).catch((err: unknown) => {
    const msg = err instanceof Error ? err.message : "";
    post({ type: "error", reason: msg === "canceled" ? "canceled" : msg === "codec" ? "codec" : err instanceof RangeError ? "memory" : "read" });
  });
};
