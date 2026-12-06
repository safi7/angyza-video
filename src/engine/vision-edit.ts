/**
 * Edits made from what the vision tools see: follow faces over time, blur them with moving region-blur layers, and
 * reframe a landscape clip to 9:16 by keyframing its position so the subject stays in view. Pure functions, like
 * timeline.ts. Face boxes are fractions of the video frame; times are seconds of the source file.
 * Relative imports only: Node tests import this folder directly.
 */
import { localForSource } from "./speed.ts";
import { getMedia, newAdjustmentClip, placeOverlay, uid } from "./timeline.ts";
import type { Keyframe, MediaClip, Project, Us } from "./types.ts";

export type Box = { x: number; y: number; w: number; h: number };
export type FaceFrame = { t: number; faces: (Box & { score?: number })[] };
/** One face followed over time: its box at each sampled time where it was seen (the blur glides across gaps). */
export type FaceTrack = { t: number; box: Box }[];

const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/**
 * Link face boxes frame to frame: each box joins the open track whose last box is nearest (within 1.5 face widths)
 * and about the same size, else starts a new track. Tracks seen fewer than `minHits` times are dropped (false detections).
 */
export function trackFaces(frames: FaceFrame[], opts: { maxGap?: number; minHits?: number } = {}): FaceTrack[] {
  const maxGap = opts.maxGap ?? 1.5;
  const minHits = opts.minHits ?? 3;
  const tracks: FaceTrack[] = [];
  for (const f of [...frames].sort((a, b) => a.t - b.t)) {
    const taken = new Set<number>();
    const faces = [...f.faces].sort((a, b) => b.w * b.h - a.w * a.h);
    for (const face of faces) {
      const c = centre(face);
      let best = -1;
      let bestD = Infinity;
      tracks.forEach((tr, i) => {
        const last = tr[tr.length - 1]!;
        if (taken.has(i) || f.t - last.t > maxGap) return;
        const lc = centre(last.box);
        const d = Math.hypot(c.x - lc.x, c.y - lc.y) / Math.max(0.02, last.box.w);
        // A face doesn't double in size between samples: a much bigger or smaller box is something else.
        const grow = Math.max(face.w / Math.max(1e-3, last.box.w), last.box.w / Math.max(1e-3, face.w));
        if (d < 1.5 && grow < 1.8 && d < bestD) {
          bestD = d;
          best = i;
        }
      });
      const box = { x: face.x, y: face.y, w: face.w, h: face.h };
      if (best >= 0) {
        tracks[best]!.push({ t: f.t, box });
        taken.add(best);
      } else {
        tracks.push([{ t: f.t, box }]);
        taken.add(tracks.length - 1);
      }
    }
  }
  return tracks.filter((t) => t.length >= minHits);
}

/** Where a media clip sits on the canvas, in canvas fractions (centre and size), ignoring rotation. */
export function clipPlacement(p: Project, clip: MediaClip) {
  const media = getMedia(p, clip.mediaId);
  const W = p.settings.width;
  const H = p.settings.height;
  let w = media?.width || W;
  let h = media?.height || H;
  if (clip.rotate90 % 180 === 90) [w, h] = [h, w];
  const cw = w * Math.max(0.01, 1 - clip.crop.left - clip.crop.right);
  const ch = h * Math.max(0.01, 1 - clip.crop.top - clip.crop.bottom);
  let sx: number;
  let sy: number;
  if (clip.fit === "stretch") {
    sx = W / cw;
    sy = H / ch;
  } else {
    const k = clip.fit === "fill" ? Math.max(W / cw, H / ch) : Math.min(W / cw, H / ch);
    sx = k;
    sy = k;
  }
  const s = clip.transform.scale;
  return { x: clip.transform.x, y: clip.transform.y, w: (cw * sx * s) / W, h: (ch * sy * s) / H };
}

/** A point in the video frame (fractions) → canvas fractions, for the clip as placed now. */
export function frameToCanvas(p: Project, clip: MediaClip, u: number, v: number) {
  const pl = clipPlacement(p, clip);
  let cu = (u - clip.crop.left) / Math.max(0.01, 1 - clip.crop.left - clip.crop.right);
  let cv = (v - clip.crop.top) / Math.max(0.01, 1 - clip.crop.top - clip.crop.bottom);
  if (clip.flipH) cu = 1 - cu;
  if (clip.flipV) cv = 1 - cv;
  return { x: pl.x + (cu - 0.5) * pl.w, y: pl.y + (cv - 0.5) * pl.h, scaleX: pl.w, scaleY: pl.h };
}

/** Timeline time (µs) at which source second `s` plays in the clip. */
function timelineAt(clip: MediaClip, s: number): Us {
  return clip.start + Math.round(localForSource(clip, s * 1_000_000 - clip.in));
}

/**
 * One moving blur region per tracked face: an ellipse a bit larger than the face, keyframed (x, y, scale) to follow
 * it. Placed on top-most free tracks over the clip's time. Returns the new clip ids.
 */
export function addFaceBlurs(p: Project, clipId: string, tracks: FaceTrack[], opts: { effect: "blur" | "pixelate"; padding?: number } = { effect: "blur" }): string[] {
  const clip = p.clips.find((c) => c.id === clipId);
  if (!clip || clip.type !== "media") return [];
  const pad = opts.padding ?? 1.6;
  const end = clip.start + clip.duration;
  const created: string[] = [];
  for (const tr of tracks) {
    const pts = tr
      .map(({ t, box }) => {
        const c = frameToCanvas(p, clip, box.x + box.w / 2, box.y + box.h / 2);
        return { at: timelineAt(clip, t), x: c.x, y: c.y, w: box.w * c.scaleX * pad, h: box.h * c.scaleY * pad };
      })
      .filter((q) => q.at >= clip.start && q.at <= end);
    if (pts.length < 2) continue;
    // Hold the region a while before the first and after the last sighting: detections are sampled, and a face
    // turning away is often missed for a few frames.
    const start = Math.max(clip.start, pts[0]!.at - 300_000);
    const stop = Math.min(end, pts[pts.length - 1]!.at + 300_000);
    const maxW = Math.max(...pts.map((q) => q.w));
    const maxH = Math.max(...pts.map((q) => q.h));
    const adj = newAdjustmentClip("", start, "ellipse");
    adj.id = uid("c_");
    adj.duration = Math.max(100_000, stop - start);
    adj.region = { shape: "ellipse", w: maxW, h: maxH, feather: 0.25 };
    adj.effects.push({ id: uid("e_"), type: opts.effect, amount: opts.effect === "blur" ? 0.9 : 0.6 });
    const key = (path: string, pick: (q: (typeof pts)[number]) => number) =>
      (adj.keyframes[path] = thinKeys(pts.map((q) => ({ t: Math.max(0, q.at - start), v: pick(q), ease: "linear" as const })), path === "scale" ? 0.03 : 0.004));
    key("x", (q) => q.x);
    key("y", (q) => q.y);
    key("scale", (q) => Math.max(q.w / maxW, q.h / maxH));
    adj.transform = { ...adj.transform, x: pts[0]!.x, y: pts[0]!.y, scale: 1 };
    placeOverlay(p, adj);
    created.push(adj.id);
  }
  return created;
}

/** Drop keyframes the line through their neighbours already gives (within `tol`), so lanes stay readable. */
export function thinKeys(keys: Keyframe[], tol: number): Keyframe[] {
  if (keys.length <= 2) return keys;
  const out: Keyframe[] = [keys[0]!];
  for (let i = 1; i < keys.length - 1; i++) {
    const a = out[out.length - 1]!;
    const b = keys[i + 1]!;
    const k = keys[i]!;
    const f = (k.t - a.t) / Math.max(1, b.t - a.t);
    if (Math.abs(a.v + (b.v - a.v) * f - k.v) > tol) out.push(k);
  }
  out.push(keys[keys.length - 1]!);
  return out;
}

/**
 * Subject path for reframing: the main tracked face's centre (x, fractions of the frame) at each sampled time,
 * held through frames with no face and smoothed over about a second so the virtual camera moves calmly. Uses the
 * face tracks, so one-off false detections don't move the camera. Null when no face at all.
 */
export function subjectPath(frames: FaceFrame[], tracks: FaceTrack[] = trackFaces(frames)): { t: number; x: number }[] | null {
  if (!tracks.length) return null;
  // At each time, follow the face seen the longest (the main person), not a brief or false one.
  const at = new Map<number, Box>();
  const longest = new Map<number, number>();
  for (const tr of tracks) {
    for (const { t, box } of tr) {
      if ((longest.get(t) ?? 0) < tr.length) {
        longest.set(t, tr.length);
        at.set(t, box);
      }
    }
  }
  const times = [...new Set([...frames.map((f) => f.t), ...at.keys()])].sort((a, b) => a - b);
  const first = at.get(Math.min(...at.keys()))!;
  let last = first.x + first.w / 2;
  const raw = times.map((t) => {
    const b = at.get(t);
    if (b) last = b.x + b.w / 2;
    return { t, x: last };
  });
  // Centred moving average over ±0.5 s.
  return raw.map((r) => {
    const near = raw.filter((q) => Math.abs(q.t - r.t) <= 0.5);
    return { t: r.t, x: near.reduce((n, q) => n + q.x, 0) / near.length };
  });
}

/**
 * Keep the subject in view in a narrower canvas: the clip fills the canvas and its x position is keyframed so the
 * subject sits near the middle, never showing an edge of the frame. Returns the number of keyframes written.
 */
export function reframeToSubject(p: Project, clipId: string, path: { t: number; x: number }[]): number {
  const clip = p.clips.find((c) => c.id === clipId);
  if (!clip || clip.type !== "media") return 0;
  clip.fit = "fill";
  clip.transform.scale = 1;
  clip.transform.y = 0.5;
  delete clip.keyframes.x;
  delete clip.keyframes.scale;
  const pl = clipPlacement(p, clip);
  const room = Math.max(0, (pl.w - 1) / 2);
  const posFor = (u: number) => {
    let cu = (u - clip.crop.left) / Math.max(0.01, 1 - clip.crop.left - clip.crop.right);
    if (clip.flipH) cu = 1 - cu;
    return Math.min(0.5 + room, Math.max(0.5 - room, 0.5 - (cu - 0.5) * pl.w));
  };
  const keys = path
    .map((q) => ({ t: timelineAt(clip, q.t) - clip.start, v: posFor(q.x), ease: "in-out" as const }))
    .filter((k) => k.t >= 0 && k.t <= clip.duration);
  if (!keys.length) return 0;
  clip.transform.x = keys[0]!.v;
  const thin = thinKeys(keys, 0.01);
  if (thin.length > 1) clip.keyframes.x = thin;
  return thin.length;
}
