/**
 * Motion analysis off the main thread, on every frame of a part of a video decoded at a small size:
 * - "run": how the picture moves from frame to frame (engine/stabilize.ts), for stabilization.
 * - "track": follow a box drawn on the first frame (engine/motion-track.ts), for motion tracking.
 * No model, nothing downloaded; only numbers go back, nothing leaves the device.
 */
import { ALL_FORMATS, BlobSource, CanvasSink, Input } from "mediabunny";
import { createBoxTracker, type TrackPoint } from "../motion-track";
import { createTracker, toGray, type CameraPath } from "../stabilize";
import type { Box } from "../vision-edit";

export type StabilizeRequest =
  | { type: "run"; file: File; start: number; end: number }
  | { type: "track"; file: File; start: number; end: number; box: Box }
  | { type: "cancel" };
export type StabilizeMessage =
  | { type: "progress"; value: number }
  | { type: "path"; path: CameraPath }
  | { type: "track"; points: TrackPoint[] }
  | { type: "error"; reason: "no-video" | "read" | "canceled"; detail?: string };

let canceled = false;
const post = (m: StabilizeMessage) => (self as unknown as { postMessage(m: StabilizeMessage): void }).postMessage(m);
const tick = () => new Promise((r) => setTimeout(r, 0));

async function analyse(file: File, start: number, end: number) {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const track = await input.getPrimaryVideoTrack();
  if (!track || !(await track.canDecode())) return post({ type: "error", reason: "no-video" });
  const dw = await track.getDisplayWidth();
  const dh = await track.getDisplayHeight();
  // About 240 px on the short side: enough detail to measure a shake, cheap to decode and search.
  const k = Math.min(1, 360 / Math.min(dw, dh), 640 / Math.max(dw, dh));
  const w = Math.max(32, 2 * Math.round((dw * k) / 2));
  const h = Math.max(32, 2 * Math.round((dh * k) / 2));
  const sink = new CanvasSink(track, { width: w, height: h, fit: "fill", poolSize: 2 });
  const tracker = createTracker(w, h);
  let n = 0;
  const span = Math.max(0.001, end - start);
  for await (const wc of sink.canvases(start, end)) {
    if (canceled) return post({ type: "error", reason: "canceled" });
    const ctx = (wc.canvas as OffscreenCanvas).getContext("2d", { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D;
    tracker.push(wc.timestamp, toGray(ctx.getImageData(0, 0, w, h).data, w, h));
    if (++n % 10 === 0) {
      post({ type: "progress", value: Math.min(1, (wc.timestamp - start) / span) });
      await tick();
    }
  }
  if (n < 3) return post({ type: "error", reason: "read" });
  post({ type: "path", path: tracker.path() });
}

/** Follow `box` (fractions of the frame, on the frame shown at `start`) until `end` or until it is lost. */
async function follow(file: File, start: number, end: number, box: Box) {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const track = await input.getPrimaryVideoTrack();
  if (!track || !(await track.canDecode())) return post({ type: "error", reason: "no-video" });
  const dw = await track.getDisplayWidth();
  const dh = await track.getDisplayHeight();
  const k = Math.min(1, 480 / Math.min(dw, dh), 854 / Math.max(dw, dh));
  const w = Math.max(32, 2 * Math.round((dw * k) / 2));
  const h = Math.max(32, 2 * Math.round((dh * k) / 2));
  const sink = new CanvasSink(track, { width: w, height: h, fit: "fill", poolSize: 2 });
  const points: TrackPoint[] = [];
  let tracker: ReturnType<typeof createBoxTracker> | null = null;
  let misses = 0;
  const span = Math.max(0.001, end - start);
  for await (const wc of sink.canvases(start, end)) {
    if (canceled) return post({ type: "error", reason: "canceled" });
    const ctx = (wc.canvas as OffscreenCanvas).getContext("2d", { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D;
    const g = toGray(ctx.getImageData(0, 0, w, h).data, w, h);
    if (!tracker) {
      tracker = createBoxTracker(g, { cx: (box.x + box.w / 2) * w, cy: (box.y + box.h / 2) * h, w: box.w * w, h: box.h * h });
      points.push({ t: wc.timestamp, box, ok: true });
      continue;
    }
    const r = tracker.push(g);
    points.push({ t: wc.timestamp, box: { x: (r.cx - r.w / 2) / w, y: (r.cy - r.h / 2) / h, w: r.w / w, h: r.h / h }, ok: r.ok });
    misses = r.ok ? 0 : misses + 1;
    if (misses > 15) break;
    if (points.length % 10 === 0) {
      post({ type: "progress", value: Math.min(1, (wc.timestamp - start) / span) });
      await tick();
    }
  }
  if (points.length < 2) return post({ type: "error", reason: "read" });
  post({ type: "track", points });
}

self.onmessage = (e: MessageEvent<StabilizeRequest>) => {
  const m = e.data;
  if (m.type === "cancel") {
    canceled = true;
    return;
  }
  canceled = false;
  const job = m.type === "track" ? follow(m.file, m.start, m.end, m.box) : analyse(m.file, m.start, m.end);
  job.catch((err) => post({ type: "error", reason: "read", detail: String(err).slice(0, 200) }));
};
