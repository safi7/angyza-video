/**
 * Video stabilization, pure maths (no DOM): used by the analysis worker and the editor, tested in `tests/`.
 *
 * 1. `estimateMotion`: how the picture moved between two small grey frames. Patches on a grid are matched by block
 *    search (coarse to fine, sub-pixel), and a similarity (shift, small rotation) is fitted to the patch vectors with
 *    outliers dropped, so a person walking through the frame doesn't count as camera shake.
 * 2. The moves add up to the camera path; `planStabilization` smooths it (Gaussian, strength = how many seconds of
 *    shake to even out), and the difference becomes a per-frame correction with one zoom that hides the moving edges.
 * 3. The renderer samples the frame through that correction (`stabAt`), so preview and export match, the clip keeps
 *    its place on the canvas, and edits (trim, split, speed) still line up because samples are in source time.
 */
import type { Stabilization, StabilizeStrength } from "./types";

export type Gray = { data: Uint8ClampedArray | Float32Array; w: number; h: number };
/** Content motion from one frame to the next, about the frame centre: shift in px, rotation in radians. */
export type Motion = { tx: number; ty: number; rot: number };
/** Raw camera path from the analysis: content position per frame (fractions of the frame) and rotation. */
export type CameraPath = { times: number[]; x: number[]; y: number[]; rot: number[]; aspect: number; cuts?: number[] };

export const STRENGTH: Record<StabilizeStrength, { sigma: number; maxZoom: number }> = {
  light: { sigma: 0.3, maxZoom: 1.06 },
  medium: { sigma: 0.7, maxZoom: 1.1 },
  strong: { sigma: 1.6, maxZoom: 1.16 },
};

/** RGBA pixels → grey (0..255) as floats. */
export function toGray(rgba: Uint8ClampedArray, w: number, h: number): Gray {
  const out = new Float32Array(w * h);
  for (let i = 0, j = 0; i < out.length; i++, j += 4) out[i] = 0.299 * rgba[j]! + 0.587 * rgba[j + 1]! + 0.114 * rgba[j + 2]!;
  return { data: out, w, h };
}

/** Half-size copy (2x2 box filter). */
export function half(g: Gray): Gray {
  const w = g.w >> 1;
  const h = g.h >> 1;
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const r0 = 2 * y * g.w;
    const r1 = r0 + g.w;
    for (let x = 0; x < w; x++) {
      const i = 2 * x;
      out[y * w + x] = (g.data[r0 + i]! + g.data[r0 + i + 1]! + g.data[r1 + i]! + g.data[r1 + i + 1]!) / 4;
    }
  }
  return { data: out, w, h };
}

function sad(a: Gray, b: Gray, ax: number, ay: number, bx: number, by: number, r: number, best: number) {
  let s = 0;
  for (let y = -r; y <= r; y++) {
    const ia = (ay + y) * a.w + ax;
    const ib = (by + y) * b.w + bx;
    for (let x = -r; x <= r; x++) s += Math.abs(a.data[ia + x]! - b.data[ib + x]!);
    if (s >= best) return s;
  }
  return s;
}

function patchStd(g: Gray, cx: number, cy: number, r: number) {
  let s = 0;
  let s2 = 0;
  let n = 0;
  for (let y = -r; y <= r; y += 2) for (let x = -r; x <= r; x += 2) {
    const v = g.data[(cy + y) * g.w + cx + x]!;
    s += v;
    s2 += v * v;
    n++;
  }
  const m = s / n;
  return Math.sqrt(Math.max(0, s2 / n - m * m));
}

/** Best match of a patch around a guess; returns the vector and the cost curve around it for sub-pixel refinement. */
function search(a: Gray, b: Gray, px: number, py: number, r: number, gx: number, gy: number, range: number) {
  let best = Infinity;
  let bx = gx;
  let by = gy;
  const cost = new Map<string, number>();
  for (let dy = gy - range; dy <= gy + range; dy++) {
    for (let dx = gx - range; dx <= gx + range; dx++) {
      const qx = px + dx;
      const qy = py + dy;
      if (qx - r < 0 || qy - r < 0 || qx + r >= b.w || qy + r >= b.h) continue;
      const c = sad(a, b, px, py, qx, qy, r, best);
      cost.set(`${dx},${dy}`, c);
      if (c < best) {
        best = c;
        bx = dx;
        by = dy;
      }
    }
  }
  return { dx: bx, dy: by, best, cost };
}

const parabola = (l: number | undefined, c: number, r: number | undefined) => {
  if (l === undefined || r === undefined) return 0;
  const d = l - 2 * c + r;
  return d > 0 ? Math.max(-0.5, Math.min(0.5, (l - r) / (2 * d))) : 0;
};

/** Least squares similarity v = [a -b; b a]·p + t over patch points, about the centre. */
function fit(pts: { x: number; y: number; vx: number; vy: number }[]) {
  let sxx = 0, sx = 0, sy = 0, n = 0, svx = 0, svy = 0, sxvx = 0, syvy = 0, sxvy = 0, syvx = 0;
  for (const p of pts) {
    sxx += p.x * p.x + p.y * p.y;
    sx += p.x;
    sy += p.y;
    svx += p.vx;
    svy += p.vy;
    sxvx += p.x * p.vx;
    syvy += p.y * p.vy;
    sxvy += p.x * p.vy;
    syvx += p.y * p.vx;
    n++;
  }
  // Normal equations for [a, b, tx, ty]; centred points make the cross terms small, solve the 4x4 directly.
  const A = [
    [sxx, 0, sx, sy],
    [0, sxx, -sy, sx],
    [sx, -sy, n, 0],
    [sy, sx, 0, n],
  ];
  const B = [sxvx + syvy, sxvy - syvx, svx, svy];
  const s = solve4(A, B);
  return s ? { a: s[0]!, b: s[1]!, tx: s[2]!, ty: s[3]! } : null;
}

function solve4(A: number[][], B: number[]) {
  const m = A.map((r, i) => [...r, B[i]!]);
  for (let c = 0; c < 4; c++) {
    let p = c;
    for (let r = c + 1; r < 4; r++) if (Math.abs(m[r]![c]!) > Math.abs(m[p]![c]!)) p = r;
    if (Math.abs(m[p]![c]!) < 1e-9) return null;
    [m[c], m[p]] = [m[p]!, m[c]!];
    for (let r = 0; r < 4; r++) {
      if (r === c) continue;
      const f = m[r]![c]! / m[c]![c]!;
      for (let k = c; k < 5; k++) m[r]![k]! -= f * m[c]![k]!;
    }
  }
  return m.map((r, i) => r[4]! / r[i]!);
}

/**
 * Content motion from `prev` to `cur` (same size). Null when there is too little texture to tell (a blank wall, a
 * fade to black); the caller treats that as no camera move.
 */
export function estimateMotion(prev: Gray, cur: Gray, pyr?: { prev: Gray; cur: Gray }): Motion | null {
  const p1 = pyr?.prev ?? half(prev);
  const c1 = pyr?.cur ?? half(cur);
  const cols = 8;
  const rows = 6;
  const r1 = 5;
  const r0 = 7;
  const range1 = Math.max(4, Math.round(Math.min(p1.w, p1.h) * 0.08));
  const margin1 = r1 + range1 + 1;
  const pts: { x: number; y: number; vx: number; vy: number }[] = [];
  // How well each patch matched: mean difference per pixel against the patch's own contrast (0 = perfect).
  const misfit: number[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x1 = Math.round(margin1 + ((p1.w - 2 * margin1) * (i + 0.5)) / cols);
      const y1 = Math.round(margin1 + ((p1.h - 2 * margin1) * (j + 0.5)) / rows);
      const std = patchStd(p1, x1, y1, r1);
      if (std < 4) continue;
      const coarse = search(p1, c1, x1, y1, r1, 0, 0, range1);
      if (!Number.isFinite(coarse.best)) continue;
      const x0 = x1 * 2;
      const y0 = y1 * 2;
      if (x0 - r0 - 2 < 0 || y0 - r0 - 2 < 0 || x0 + r0 + 2 >= prev.w || y0 + r0 + 2 >= prev.h) continue;
      const fine = search(prev, cur, x0, y0, r0, coarse.dx * 2, coarse.dy * 2, 2);
      if (!Number.isFinite(fine.best)) continue;
      const c = fine.cost;
      const sx = parabola(c.get(`${fine.dx - 1},${fine.dy}`), fine.best, c.get(`${fine.dx + 1},${fine.dy}`));
      const sy = parabola(c.get(`${fine.dx},${fine.dy - 1}`), fine.best, c.get(`${fine.dx},${fine.dy + 1}`));
      pts.push({ x: x0 - prev.w / 2, y: y0 - prev.h / 2, vx: fine.dx + sx, vy: fine.dy + sy });
      misfit.push(fine.best / ((2 * r0 + 1) * (2 * r0 + 1)) / std);
    }
  }
  if (pts.length < 6) return null;
  // A cut or a frame that has little to do with the reference: most patches match badly.
  if ([...misfit].sort((a, b) => a - b)[misfit.length >> 1]! > 0.45) return null;
  let use = pts;
  let f = fit(use);
  for (let it = 0; it < 3 && f; it++) {
    const g = f;
    const res = use.map((p) => Math.hypot(p.vx - (g.a * p.x - g.b * p.y + g.tx), p.vy - (g.b * p.x + g.a * p.y + g.ty)));
    const med = [...res].sort((a, b) => a - b)[res.length >> 1]!;
    const keep = use.filter((_, k) => res[k]! <= Math.max(0.75, 2.5 * med));
    if (keep.length < 6 || keep.length === use.length) break;
    use = keep;
    f = fit(use);
  }
  // Too few patches agree on one move: not a camera move we can trust.
  if (!f || use.length < Math.max(6, pts.length * 0.35)) return null;
  // Rotation needs matches spread over the frame. When they bunch up (a person against a plain wall), their own
  // turning would read as camera roll: keep the shift only.
  const spread = Math.sqrt(use.reduce((a, p) => a + p.x * p.x + p.y * p.y, 0) / use.length);
  if (spread < 0.28 * Math.min(prev.w, prev.h)) {
    const mx = use.reduce((a, p) => a + p.vx, 0) / use.length;
    const my = use.reduce((a, p) => a + p.vy, 0) / use.length;
    return { tx: mx, ty: my, rot: 0 };
  }
  return { tx: f.tx, ty: f.ty, rot: Math.atan2(f.b, 1 + f.a) };
}

/**
 * Camera path from frames pushed in order. Each frame is measured against a reference frame (renewed every
 * `keyEvery` frames, or sooner when the view has moved far or can't be matched), not just the frame before: small
 * measuring errors then don't add up frame after frame into a wobble of their own.
 */
export function createTracker(w: number, h: number, keyEvery = 15) {
  const times: number[] = [];
  const x: number[] = [];
  const y: number[] = [];
  const rot: number[] = [];
  const cuts: number[] = [];
  let key: { g: Gray; half: Gray; x: number; y: number; rot: number; i: number } | null = null;
  let prev: { g: Gray; half: Gray } | null = null;
  const far = Math.min(w, h) * 0.06;
  return {
    push(t: number, g: Gray) {
      const gh = half(g);
      const i = times.length;
      let px = 0;
      let py = 0;
      let pr = 0;
      let renew = !key;
      if (key && prev) {
        const m = estimateMotion(key.g, g, { prev: key.half, cur: gh });
        if (m) {
          px = key.x + m.tx;
          py = key.y + m.ty;
          pr = key.rot + m.rot;
          if (Math.hypot(m.tx, m.ty) > far || i - key.i >= keyEvery) renew = true;
        } else {
          // Can't match the reference (a fast move): step from the frame before and start a new reference. If that
          // fails too it is a cut: a new shot starts here and is smoothed on its own.
          const near = estimateMotion(prev.g, g, { prev: prev.half, cur: gh });
          if (!near) cuts.push(i);
          const step = near ?? { tx: 0, ty: 0, rot: 0 };
          px = x[i - 1]! + step.tx;
          py = y[i - 1]! + step.ty;
          pr = rot[i - 1]! + step.rot;
          renew = true;
        }
      }
      times.push(t);
      x.push(px);
      y.push(py);
      rot.push(pr);
      if (renew) key = { g, half: gh, x: px, y: py, rot: pr, i };
      prev = { g, half: gh };
    },
    path(): CameraPath {
      return { times, x: x.map((v) => v / w), y: y.map((v) => v / h), rot, aspect: w / h, cuts };
    },
  };
}

/** Running sum of per-frame motions (px at analysis size) → camera path in frame fractions. */
export function cameraPath(times: number[], motions: (Motion | null)[], w: number, h: number): CameraPath {
  const x = [0];
  const y = [0];
  const rot = [0];
  for (let i = 1; i < times.length; i++) {
    const m = motions[i] ?? { tx: 0, ty: 0, rot: 0 };
    x.push(x[i - 1]! + m.tx / w);
    y.push(y[i - 1]! + m.ty / h);
    rot.push(rot[i - 1]! + m.rot);
  }
  return { times, x, y, rot, aspect: w / h };
}

/** Gaussian smoothing with the ends reflected about the end value (keeps a steady pan steady at the ends). */
export function gaussian(v: number[], sigma: number) {
  if (sigma <= 0 || v.length < 3) return [...v];
  const r = Math.ceil(sigma * 3);
  const k: number[] = [];
  let ks = 0;
  for (let i = -r; i <= r; i++) {
    const w = Math.exp(-(i * i) / (2 * sigma * sigma));
    k.push(w);
    ks += w;
  }
  const n = v.length;
  const at = (i: number) => (i < 0 ? 2 * v[0]! - v[Math.min(n - 1, -i)]! : i >= n ? 2 * v[n - 1]! - v[Math.max(0, 2 * (n - 1) - i)]! : v[i]!);
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = -r; j <= r; j++) s += k[j + r]! * at(i + j);
    out[i] = s / ks;
  }
  return out;
}

/** Zoom needed so the corrected frame still covers the output (no empty edges). Infinity when it can't. */
export function zoomFor(tx: number, ty: number, rot: number, aspect: number) {
  const c = Math.abs(Math.cos(rot));
  const s = Math.abs(Math.sin(rot));
  const hx = aspect / 2;
  const hy = 0.5;
  // Rotated corner extents (aspect units, frame height = 1).
  const ex = c * hx + s * hy;
  const ey = s * hx + c * hy;
  const roomX = hx - Math.abs(tx) * aspect;
  const roomY = hy - Math.abs(ty);
  if (roomX <= 0 || roomY <= 0) return Infinity;
  return Math.max(1, ex / roomX, ey / roomY);
}

const MAX_ROLL = 0.026;

/** Largest share (0..1) of a correction that fits under the zoom limit. */
function fitShare(cx: number, cy: number, cr: number, aspect: number, maxZoom: number) {
  if (zoomFor(cx, cy, cr, aspect) <= maxZoom) return 1;
  let lo = 0;
  let hi = 1;
  for (let it = 0; it < 18; it++) {
    const m = (lo + hi) / 2;
    if (zoomFor(cx * m, cy * m, cr * m, aspect) <= maxZoom) lo = m;
    else hi = m;
  }
  return lo;
}

/**
 * Corrections for one shot. The smooth path is the Gaussian of the camera path; where following it would need more
 * zoom than allowed (a quick real move the smoothing lags behind), the smooth path is pulled towards the real one and
 * smoothed again, a few rounds, so the shake is still taken out during the move instead of giving up there.
 */
function correctSegment(x: number[], y: number[], r: number[], sig: number, fps: number, aspect: number, maxZoom: number) {
  const n = x.length;
  if (n < 3) return { cx: x.map(() => 0), cy: y.map(() => 0), cr: r.map(() => 0) };
  let sx = gaussian(x, sig);
  let sy = gaussian(y, sig);
  let sr = gaussian(r, sig);
  for (let round = 0; round < 6; round++) {
    let over = false;
    for (let i = 0; i < n; i++) {
      const m = fitShare(x[i]! - sx[i]!, y[i]! - sy[i]!, r[i]! - sr[i]!, aspect, maxZoom * 0.97);
      if (m >= 1) continue;
      over = true;
      sx[i] = x[i]! - (x[i]! - sx[i]!) * m;
      sy[i] = y[i]! - (y[i]! - sy[i]!) * m;
      sr[i] = r[i]! - (r[i]! - sr[i]!) * m;
    }
    if (!over) break;
    const s2 = Math.max(1, sig / 4);
    sx = gaussian(sx, s2);
    sy = gaussian(sy, s2);
    sr = gaussian(sr, s2);
  }
  const cx = x.map((v, i) => v - sx[i]!);
  const cy = y.map((v, i) => v - sy[i]!);
  // Roll is the least certain part of the measurement: never turn the picture more than about 1.5°.
  const cr = r.map((v, i) => Math.max(-MAX_ROLL, Math.min(MAX_ROLL, v - sr[i]!)));
  // Whatever still doesn't fit gets a partial correction, then a very light smoothing to hide the steps.
  for (let i = 0; i < n; i++) {
    const m = fitShare(cx[i]!, cy[i]!, cr[i]!, aspect, maxZoom);
    cx[i] = cx[i]! * m;
    cy[i] = cy[i]! * m;
    cr[i] = cr[i]! * m;
  }
  const light = Math.max(0, fps * 0.03);
  return { cx: gaussian(cx, light), cy: gaussian(cy, light), cr: gaussian(cr, light) };
}

/**
 * From a camera path to the clip's stabilization: per-frame corrections resampled at a fixed rate, limited so the
 * zoom stays under the strength's maximum (frames that would need more get a partial correction).
 */
export function planStabilization(path: CameraPath, strength: StabilizeStrength, mediaId: string): Stabilization {
  const { sigma, maxZoom } = STRENGTH[strength];
  const n = path.times.length;
  const span = n > 1 ? path.times[n - 1]! - path.times[0]! : 0;
  const fps = n > 1 && span > 0 ? (n - 1) / span : 30;
  const rate = Math.max(10, Math.min(60, Math.round(fps)));
  const sig = sigma * fps;
  const cx: number[] = [];
  const cy: number[] = [];
  const cr: number[] = [];
  // Each shot (between cuts) is smoothed on its own.
  const bounds = [0, ...(path.cuts ?? []).filter((c) => c > 0 && c < n), n];
  for (let b = 0; b + 1 < bounds.length; b++) {
    const a = bounds[b]!;
    const e = bounds[b + 1]!;
    const seg = correctSegment(path.x.slice(a, e), path.y.slice(a, e), path.rot.slice(a, e), sig, fps, path.aspect, maxZoom);
    cx.push(...seg.cx);
    cy.push(...seg.cy);
    cr.push(...seg.cr);
  }
  let zoom = 1;
  for (let i = 0; i < n; i++) zoom = Math.max(zoom, zoomFor(cx[i]!, cy[i]!, cr[i]!, path.aspect));
  zoom = Math.min(maxZoom * 1.02, zoom) * 1.004;
  // Resample to a fixed rate from the first frame.
  const from = path.times[0] ?? 0;
  const count = Math.max(1, Math.round(span * rate) + 1);
  const tx: number[] = [];
  const ty: number[] = [];
  const rot: number[] = [];
  let j = 0;
  for (let k = 0; k < count; k++) {
    const t = from + k / rate;
    while (j < n - 2 && path.times[j + 1]! < t) j++;
    const t0 = path.times[j] ?? from;
    const t1 = path.times[Math.min(n - 1, j + 1)] ?? t0;
    const u = t1 > t0 ? Math.max(0, Math.min(1, (t - t0) / (t1 - t0))) : 0;
    const lerp = (a: number[]) => a[j]! + (a[Math.min(n - 1, j + 1)]! - a[j]!) * u;
    tx.push(round(lerp(cx)));
    ty.push(round(lerp(cy)));
    rot.push(round(lerp(cr)));
  }
  return { mediaId, strength, from: Math.round(from * 1_000_000), rate, zoom: round(zoom), tx, ty, rot };
}

const round = (v: number) => Math.round(v * 1e5) / 1e5;

/** The correction at a source time (µs), or null outside the analysed part. */
export function stabAt(s: Stabilization, sourceUs: number) {
  const f = ((sourceUs - s.from) / 1_000_000) * s.rate;
  const last = s.tx.length - 1;
  if (last < 0) return null;
  const i = Math.max(0, Math.min(last, Math.floor(f)));
  const j = Math.min(last, i + 1);
  const u = Math.max(0, Math.min(1, f - i));
  const l = (a: number[]) => a[i]! + (a[j]! - a[i]!) * u;
  return { tx: l(s.tx), ty: l(s.ty), rot: l(s.rot), zoom: s.zoom };
}
