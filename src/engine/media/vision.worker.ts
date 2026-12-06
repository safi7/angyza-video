/**
 * Vision smart tools, off the main thread, with MediaPipe (face detector and person segmenter; the runtime and the
 * tiny models are served from this site and cached by the browser):
 * - "faces": face boxes on frames sampled across a part of a video (face blur, reframe).
 * - "cutout": a copy of a part of a video with the background made transparent (VP9 with alpha in WebM), sound kept.
 * Only numbers or the finished file go back to the editor. Nothing leaves the device.
 */
import { FaceDetector, FilesetResolver, ImageSegmenter } from "@mediapipe/tasks-vision";

type WasmFileset = Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>;
import {
  ALL_FORMATS,
  AudioSampleSink,
  AudioSampleSource,
  BlobSource,
  BufferTarget,
  CanvasSink,
  CanvasSource,
  Input,
  Output,
  QUALITY_HIGH,
  WebMOutputFormat,
  canEncodeAudio,
  canEncodeVideo,
} from "mediabunny";
import { VISION_MODELS, VISION_WASM } from "../ml/models";

/** A face box in fractions (0..1) of the video frame (as displayed, rotation applied). */
export type FaceBox = { x: number; y: number; w: number; h: number; score: number };
export type VisionRequest =
  | { type: "faces"; file: File; start: number; end: number; fps: number }
  | { type: "cutout"; file: File; start: number; end: number }
  | { type: "cancel" };
export type VisionMessage =
  | { type: "progress"; value: number }
  | { type: "faces"; frames: { t: number; faces: FaceBox[] }[]; width: number; height: number }
  | { type: "cutout"; bytes: ArrayBuffer; mime: string; ext: string }
  | { type: "error"; reason: "no-video" | "model" | "codec" | "read" | "canceled"; detail?: string };

/*
 * MediaPipe loads its runtime with importScripts and only falls back to import() on a TypeError, but in a module
 * worker Chrome throws a NetworkError instead. Make importScripts throw the TypeError it expects, and give it an
 * import() the bundler leaves alone, so the ES module build of the runtime loads.
 */
const scope = self as unknown as { importScripts: unknown; import: (url: string) => Promise<unknown>; ModuleFactory?: unknown };
scope.importScripts = () => {
  throw new TypeError("module worker");
};
// MediaPipe deletes the global ModuleFactory once a task has started, and a second import() of the same module
// doesn't run it again: put the factory back from the module's export each time (face detector, then segmenter).
scope.import = async (url: string) => {
  const mod = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)) as { default?: unknown };
  if (mod.default) scope.ModuleFactory = mod.default;
  return mod;
};

let canceled = false;
/** MediaPipe's video mode wants timestamps that only ever go up, across every run. */
let clock = 0;
let fileset: Promise<WasmFileset> | null = null;
let faceDetector: Promise<FaceDetector> | null = null;
let segmenter: Promise<ImageSegmenter> | null = null;
const post = (m: VisionMessage, transfer: Transferable[] = []) => (self as unknown as { postMessage(m: VisionMessage, t: Transferable[]): void }).postMessage(m, transfer);
/** Site paths → full URLs (relative ones would resolve against the worker's own script URL). */
const abs = (p: string) => new URL(p, self.location.origin).href;
const tick = () => new Promise((r) => setTimeout(r, 0));

/** GPU first (much faster), CPU when the GPU can't be used in a worker. */
async function create<T>(make: (delegate: "GPU" | "CPU") => Promise<T>): Promise<T> {
  try {
    return await make("GPU");
  } catch {
    return make("CPU");
  }
}

function faces() {
  fileset ??= FilesetResolver.forVisionTasks(abs(VISION_WASM), true);
  faceDetector ??= fileset.then((fs) =>
    create((delegate) =>
      FaceDetector.createFromOptions(fs, {
        baseOptions: { modelAssetPath: abs(VISION_MODELS.face), delegate },
        canvas: new OffscreenCanvas(1, 1),
        runningMode: "VIDEO",
        minDetectionConfidence: 0.35,
      }),
    ),
  );
  faceDetector.catch(() => (faceDetector = null));
  return faceDetector;
}

function people() {
  fileset ??= FilesetResolver.forVisionTasks(abs(VISION_WASM), true);
  segmenter ??= fileset.then((fs) =>
    create((delegate) =>
      ImageSegmenter.createFromOptions(fs, {
        baseOptions: { modelAssetPath: abs(VISION_MODELS.person), delegate },
        canvas: new OffscreenCanvas(1, 1),
        runningMode: "VIDEO",
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      }),
    ),
  );
  segmenter.catch(() => (segmenter = null));
  return segmenter;
}

async function detectFaces(input: Input, start: number, end: number, fps: number) {
  const track = await input.getPrimaryVideoTrack();
  if (!track || !(await track.canDecode())) return post({ type: "error", reason: "no-video" });
  let detector: FaceDetector;
  try {
    detector = await faces();
  } catch (e) {
    return post({ type: "error", reason: "model", detail: String(e).slice(0, 200) });
  }
  const width = await track.getDisplayWidth();
  const height = await track.getDisplayHeight();
  // Detect on frames about 640 px wide: faces stay findable, decoding stays cheap.
  const w = Math.min(640, width);
  const h = Math.round((w * height) / width);
  const sink = new CanvasSink(track, { width: w, height: h, fit: "fill", poolSize: 1 });
  const times: number[] = [];
  for (let t = start; t < end; t += 1 / fps) times.push(t);
  const frames: { t: number; faces: FaceBox[] }[] = [];
  let i = 0;
  for await (const wc of sink.canvasesAtTimestamps(times)) {
    if (canceled) return post({ type: "error", reason: "canceled" });
    const t = times[i++]!;
    if (!wc) continue;
    const r = detector.detectForVideo(wc.canvas as OffscreenCanvas, (clock += 34));
    frames.push({
      t,
      faces: r.detections
        .filter((d) => d.boundingBox)
        .map((d) => {
          const b = d.boundingBox!;
          return { x: b.originX / w, y: b.originY / h, w: b.width / w, h: b.height / h, score: d.categories[0]?.score ?? 0 };
        }),
    });
    if (i % 5 === 0) {
      post({ type: "progress", value: i / times.length });
      await tick();
    }
  }
  post({ type: "faces", frames, width, height });
}

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, (x - 0.25) / 0.5));
  return t * t * (3 - 2 * t);
};

async function cutout(input: Input, start: number, end: number) {
  const track = await input.getPrimaryVideoTrack();
  if (!track || !(await track.canDecode())) return post({ type: "error", reason: "no-video" });
  let seg: ImageSegmenter;
  try {
    seg = await people();
  } catch (e) {
    return post({ type: "error", reason: "model", detail: String(e).slice(0, 200) });
  }
  const even = (n: number) => Math.max(2, 2 * Math.round(n / 2));
  const dw = await track.getDisplayWidth();
  const dh = await track.getDisplayHeight();
  // Up to 1080p: transparent VP9 is encoded in software and is slow above that.
  const k = Math.min(1, 1080 / Math.min(dw, dh));
  const width = even(dw * k);
  const height = even(dh * k);
  if (!(await canEncodeVideo("vp9", { width, height }))) return post({ type: "error", reason: "codec" });
  const stats = await track.computePacketStats(120).catch(() => null);
  const fps = Math.min(60, Math.max(1, stats?.averagePacketRate || 30));
  const target = new BufferTarget();
  const output = new Output({ format: new WebMOutputFormat(), target });
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d")!;
  const video = new CanvasSource(canvas, { codec: "vp9", bitrate: QUALITY_HIGH, alpha: "keep", keyFrameInterval: 1 });
  output.addVideoTrack(video, { frameRate: fps });
  const audioTrack = await input.getPrimaryAudioTrack();
  const audioOk = Boolean(audioTrack && (await audioTrack.canDecode()) && (await canEncodeAudio("opus")));
  const audio = audioOk ? new AudioSampleSource({ codec: "opus", bitrate: QUALITY_HIGH }) : null;
  if (audio) output.addAudioTrack(audio);
  await output.start();

  let maskCanvas: OffscreenCanvas | null = null;
  let maskCtx: OffscreenCanvasRenderingContext2D | null = null;
  let mask: ImageData | null = null;
  let prev: Float32Array | null = null;
  const sink = new CanvasSink(track, { width, height, fit: "fill", poolSize: 2 });
  let n = 0;
  for await (const wc of sink.canvases(start, end)) {
    if (canceled) return post({ type: "error", reason: "canceled" });
    const src = wc.canvas as OffscreenCanvas;
    const r = seg.segmentForVideo(src, (clock += 34));
    const m = r.confidenceMasks?.[0];
    ctx.globalCompositeOperation = "copy";
    ctx.drawImage(src, 0, 0);
    if (m) {
      const conf = m.getAsFloat32Array();
      if (!maskCanvas || maskCanvas.width !== m.width || maskCanvas.height !== m.height) {
        maskCanvas = new OffscreenCanvas(m.width, m.height);
        maskCtx = maskCanvas.getContext("2d")!;
        mask = maskCtx.createImageData(m.width, m.height);
        prev = null;
      }
      // Soft edges, and a little memory of the last frame so the edge doesn't flicker.
      const cur = new Float32Array(conf.length);
      for (let j = 0; j < conf.length; j++) {
        const v = prev ? 0.65 * conf[j]! + 0.35 * prev[j]! : conf[j]!;
        cur[j] = v;
        mask!.data[j * 4 + 3] = Math.round(smooth(v) * 255);
      }
      prev = cur;
      maskCtx!.putImageData(mask!, 0, 0);
      ctx.globalCompositeOperation = "destination-in";
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(maskCanvas!, 0, 0, width, height);
      ctx.globalCompositeOperation = "source-over";
    }
    r.close();
    await video.add(Math.max(0, wc.timestamp - start), wc.duration || 1 / fps);
    if (++n % 10 === 0) {
      post({ type: "progress", value: Math.min(audio ? 0.95 : 1, (wc.timestamp - start) / Math.max(0.001, end - start)) });
      await tick();
    }
  }
  if (audio && audioTrack) {
    for await (const sample of new AudioSampleSink(audioTrack).samples(start, end)) {
      try {
        if (canceled) return post({ type: "error", reason: "canceled" });
        if (sample.timestamp + sample.duration <= start) continue;
        let s = sample;
        if (sample.timestamp < start) s = sample.trim(Math.round((start - sample.timestamp) * sample.sampleRate));
        s.setTimestamp(Math.max(0, s.timestamp - start));
        await audio.add(s);
        if (s !== sample) s.close();
      } finally {
        sample.close();
      }
    }
  }
  await output.finalize();
  const bytes = target.buffer!;
  post({ type: "cutout", bytes, mime: "video/webm", ext: "webm" }, [bytes]);
}

self.addEventListener("message", async (e: MessageEvent<VisionRequest>) => {
  const req = e.data;
  if (req.type === "cancel") {
    canceled = true;
    return;
  }
  canceled = false;
  const input = new Input({ source: new BlobSource(req.file), formats: ALL_FORMATS });
  try {
    if (req.type === "faces") await detectFaces(input, req.start, req.end, req.fps);
    else await cutout(input, req.start, req.end);
  } catch (err) {
    post({ type: "error", reason: "read", detail: String(err).slice(0, 200) });
  } finally {
    input.dispose();
  }
});
