/**
 * Motion tracking: follow a box the person drew on one frame through the frames after it, then attach a text, a
 * sticker or a blur that moves with it. Pure functions (no DOM), used by the analysis worker and the editor.
 * Box positions are fractions of the video frame (as displayed); times are seconds of the source file.
 */
import type { Gray } from "./stabilize.ts";
import { frameToCanvas, thinKeys, type Box } from "./vision-edit.ts";
import { localForSource } from "./speed.ts";
import { newAdjustmentClip, newElementClip, newTextClip, placeOverlay, uid } from "./timeline.ts";
import type { MediaClip, Project, Us } from "./types.ts";

export type TrackPoint = { t: number; box: Box; ok: boolean };
export type AttachKind = "text" | "sticker" | "blur";

/** Up to 24 x 24 sample points of a template, mean removed. */
type Template = { dx: Float32Array; dy: Float32Array; v: Float32Array; std: number };

function sample(g: Gray, x: number, y: number) {
  const xi = Math.max(0, Math.min(g.w - 1, Math.round(x)));
  const yi = Math.max(0, Math.min(g.h - 1, Math.round(y)));
  return g.data[yi * g.w + xi]!;
}

function makeTemplate(g: Gray, cx: number, cy: number, w: number, h: number): Template {
  const nx = Math.max(4, Math.min(24, Math.round(w)));
  const ny = Math.max(4, Math.min(24, Math.round(h)));
  const n = nx * ny;
  const dx = new Float32Array(n);
  const dy = new Float32Array(n);
  const v = new Float32Array(n);
  let k = 0;
  let sum = 0;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      dx[k] = ((i + 0.5) / nx - 0.5) * w;
      dy[k] = ((j + 0.5) / ny - 0.5) * h;
      v[k] = sample(g, cx + dx[k]!, cy + dy[k]!);
      sum += v[k]!;
      k++;
    }
  }
  const mean = sum / n;
  let s2 = 0;
  for (let i = 0; i < n; i++) {
    v[i] = v[i]! - mean;
    s2 += v[i]! * v[i]!;
  }
  return { dx, dy, v, std: Math.sqrt(s2 / n) };
}

/** Mean-removed difference between the template and the frame around (cx, cy) at scale s, over the template's std. */
function cost(g: Gray, t: Template, cx: number, cy: number, s: number, best = Infinity) {
  const n = t.v.length;
  let sum = 0;
  const vals = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    vals[i] = sample(g, cx + t.dx[i]! * s, cy + t.dy[i]! * s);
    sum += vals[i]!;
  }
  const mean = sum / n;
  const limit = best * n * Math.max(1, t.std);
  let d = 0;
  for (let i = 0; i < n; i++) {
    d += Math.abs(vals[i]! - mean - t.v[i]!);
    if (d > limit) return Infinity;
  }
  return d / n / Math.max(1, t.std);
}

/**
 * Follow a box from the first frame through the next ones. `box` is in pixels of the frames (centre and size).
 * Returns a function to push each following frame; it answers with the box there and whether it is still followed.
 */
export function createBoxTracker(first: Gray, box: { cx: number; cy: number; w: number; h: number }) {
  const base = makeTemplate(first, box.cx, box.cy, box.w, box.h);
  let tpl = base;
  let cx = box.cx;
  let cy = box.cy;
  let vx = 0;
  let vy = 0;
  let scale = 1;
  let bad = 0;
  let lost = base.std < 3;
  const radius = Math.max(8, 0.6 * Math.max(box.w, box.h));
  return {
    push(g: Gray): { cx: number; cy: number; w: number; h: number; ok: boolean } {
      if (lost) return { cx, cy, w: box.w * scale, h: box.h * scale, ok: false };
      const px = cx + vx;
      const py = cy + vy;
      let best = Infinity;
      let bx = px;
      let by = py;
      const r = radius * Math.max(0.6, scale);
      for (let y = -r; y <= r; y += 2) for (let x = -r; x <= r; x += 2) {
        const c = cost(g, tpl, px + x, py + y, scale, best);
        if (c < best) {
          best = c;
          bx = px + x;
          by = py + y;
        }
      }
      // Refine to the pixel, then the size, then sub-pixel.
      const around = (ox: number, oy: number, s: number) => cost(g, tpl, ox, oy, s);
      for (let step = 0; step < 6; step++) {
        let mx = 0;
        let my = 0;
        for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
          if (!x && !y) continue;
          const c = around(bx + x, by + y, scale);
          if (c < best) {
            best = c;
            mx = x;
            my = y;
          }
        }
        if (!mx && !my) break;
        bx += mx;
        by += my;
      }
      for (const k of [0.95, 1.05]) {
        const s = Math.max(0.3, Math.min(3, scale * k));
        const c = around(bx, by, s);
        if (c < best * 0.98) {
          best = c;
          scale = s;
        }
      }
      const par = (l: number, c: number, rr: number) => {
        const d = l - 2 * c + rr;
        return Number.isFinite(d) && d > 0 ? Math.max(-0.5, Math.min(0.5, (l - rr) / (2 * d))) : 0;
      };
      bx += par(around(bx - 1, by, scale), best, around(bx + 1, by, scale));
      by += par(around(bx, by - 1, scale), best, around(bx, by + 1, scale));
      if (best > 0.7) bad++;
      else bad = 0;
      if (bad >= 6) {
        lost = true;
        return { cx, cy, w: box.w * scale, h: box.h * scale, ok: false };
      }
      vx = (bx - cx) * 0.7;
      vy = (by - cy) * 0.7;
      cx = bx;
      cy = by;
      // Let the look of the thing change slowly (it turns, the light changes), anchored to how it first looked.
      if (best < 0.45) {
        const cur = makeTemplate(g, cx, cy, box.w * scale, box.h * scale);
        const n = Math.min(cur.v.length, base.v.length);
        const v = new Float32Array(n);
        for (let i = 0; i < n; i++) v[i] = 0.7 * tpl.v[i]! + 0.15 * cur.v[i]! + 0.15 * base.v[i]!;
        tpl = { dx: base.dx, dy: base.dy, v, std: 0.7 * tpl.std + 0.15 * cur.std + 0.15 * base.std };
      }
      return { cx, cy, w: box.w * scale, h: box.h * scale, ok: best <= 0.7 };
    },
  };
}

/** Timeline time (µs) at which source second `s` plays in the clip. */
function timelineAt(clip: MediaClip, s: number): Us {
  return clip.start + Math.round(localForSource(clip, s * 1_000_000 - clip.in));
}

/** Light smoothing of the followed centre (removes the pixel jitter of the search), ±2 samples. */
function smoothPoints(points: TrackPoint[]) {
  return points.map((p, i) => {
    let x = 0;
    let y = 0;
    let n = 0;
    for (let j = Math.max(0, i - 2); j <= Math.min(points.length - 1, i + 2); j++) {
      const b = points[j]!.box;
      x += b.x + b.w / 2;
      y += b.y + b.h / 2;
      n++;
    }
    return { ...p, cx: x / n, cy: y / n };
  });
}

/**
 * Add a text, a sticker or a blur that follows the tracked box over the part of the clip where it was followed.
 * Returns the new clip's id, or null when there are fewer than two followed points inside the clip.
 */
export function attachToTrack(p: Project, clipId: string, points: TrackPoint[], kind: AttachKind, opts: { text?: string; char?: string; effect?: "blur" | "pixelate" } = {}): string | null {
  const clip = p.clips.find((c): c is MediaClip => c.id === clipId && c.type === "media");
  if (!clip) return null;
  const end = clip.start + clip.duration;
  const pts = smoothPoints(points.filter((q) => q.ok))
    .map((q) => {
      const c = frameToCanvas(p, clip, q.cx, q.cy);
      return { at: timelineAt(clip, q.t), x: c.x, y: c.y, w: q.box.w * c.scaleX, h: q.box.h * c.scaleY };
    })
    .filter((q) => q.at >= clip.start && q.at <= end);
  if (pts.length < 2) return null;
  const start = pts[0]!.at;
  const stop = pts[pts.length - 1]!.at;
  const maxW = Math.max(...pts.map((q) => q.w));
  const maxH = Math.max(...pts.map((q) => q.h));
  const ratio = p.settings.width / p.settings.height;
  let made;
  // Text sits just above the box; a sticker and a blur cover it.
  const yOf = (q: (typeof pts)[number]) => (kind === "text" ? Math.max(0.04, q.y - q.h / 2 - 0.04) : q.y);
  if (kind === "text") {
    made = newTextClip("", start, opts.text ?? "Text", { size: 64 }, yOf(pts[0]!));
  } else if (kind === "sticker") {
    made = newElementClip("", start, { kind: "emoji", char: opts.char ?? "⭐" });
    made.size = Math.max(0.04, Math.min(0.8, Math.max(maxH, maxW / ratio)));
  } else {
    made = newAdjustmentClip("", start, "ellipse");
    made.region = { shape: "ellipse", w: maxW * 1.25, h: maxH * 1.25, feather: 0.25 };
    made.effects.push({ id: uid("e_"), type: opts.effect ?? "blur", amount: (opts.effect ?? "blur") === "blur" ? 0.9 : 0.6 });
  }
  made.id = uid("c_");
  made.duration = Math.max(100_000, stop - start);
  const key = (path: string, pick: (q: (typeof pts)[number]) => number, tol: number) =>
    (made.keyframes[path] = thinKeys(pts.map((q) => ({ t: Math.max(0, q.at - start), v: pick(q), ease: "linear" as const })), tol));
  key("x", (q) => q.x, 0.002);
  key("y", yOf, 0.002);
  if (kind !== "text") key("scale", (q) => Math.max(q.w / maxW, q.h / maxH), 0.02);
  made.transform = { ...made.transform, x: pts[0]!.x, y: yOf(pts[0]!), scale: 1 };
  placeOverlay(p, made);
  return made.id;
}
