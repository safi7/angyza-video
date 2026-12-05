/**
 * Clip speed: a constant speed, or a speed curve (speed ramp). The curve is piecewise linear over the clip
 * (u = 0..1 of its timeline length). `clip.speed` always holds the mean speed, so `in + duration * speed` is the
 * source end either way. Pure, unit-tested. Relative imports only.
 */
import type { MediaClip, SpeedPoint, Us } from "./types.ts";

export const MIN_SPEED = 0.1;
export const MAX_SPEED = 16;

const clampSpeed = (v: number) => Math.min(MAX_SPEED, Math.max(MIN_SPEED, v));

/** Sorted, clamped curve that starts at u = 0 and ends at u = 1. */
export function normaliseCurve(points: SpeedPoint[]): SpeedPoint[] {
  const pts = points
    .map((p) => ({ u: Math.min(1, Math.max(0, p.u)), v: clampSpeed(p.v) }))
    .sort((a, b) => a.u - b.u);
  if (!pts.length) return [{ u: 0, v: 1 }, { u: 1, v: 1 }];
  if (pts[0]!.u > 0) pts.unshift({ u: 0, v: pts[0]!.v });
  if (pts[pts.length - 1]!.u < 1) pts.push({ u: 1, v: pts[pts.length - 1]!.v });
  return pts;
}

export function speedAtU(points: SpeedPoint[], u: number): number {
  if (u <= points[0]!.u) return points[0]!.v;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    if (u <= b.u) {
      const span = b.u - a.u;
      return span > 0 ? a.v + ((b.v - a.v) * (u - a.u)) / span : b.v;
    }
  }
  return points[points.length - 1]!.v;
}

/** ∫₀ᵘ v(x) dx: how much source (in clip lengths) has played by position u. */
export function curveIntegral(points: SpeedPoint[], u: number): number {
  let area = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    if (u <= a.u) break;
    const end = Math.min(u, b.u);
    const span = b.u - a.u;
    if (span <= 0) continue;
    const vEnd = a.v + ((b.v - a.v) * (end - a.u)) / span;
    area += ((a.v + vEnd) / 2) * (end - a.u);
  }
  return area;
}

export function curveMean(points: SpeedPoint[]) {
  return curveIntegral(points, 1);
}

/** Speed at clip-local time. */
export function speedAt(c: MediaClip, local: Us): number {
  if (!c.speedCurve || c.duration <= 0) return c.speed;
  return speedAtU(c.speedCurve, local / c.duration);
}

/** Source offset from `c.in` (µs) at clip-local time. */
export function sourceOffset(c: MediaClip, local: Us): Us {
  if (!c.speedCurve || c.duration <= 0) return local * c.speed;
  const u = local / c.duration;
  if (u <= 0) return local * c.speedCurve[0]!.v;
  if (u >= 1) return c.duration * curveMean(c.speedCurve) + (local - c.duration) * c.speedCurve[c.speedCurve.length - 1]!.v;
  return c.duration * curveIntegral(c.speedCurve, u);
}

/** Source time (µs) shown at timeline time `t`. */
export function sourceAt(c: MediaClip, t: Us): Us {
  return c.in + sourceOffset(c, t - c.start);
}

/** Inverse of sourceOffset: clip-local time at which source offset `s` plays. */
export function localForSource(c: MediaClip, s: Us): Us {
  if (!c.speedCurve || c.duration <= 0) return s / c.speed;
  const total = c.duration * curveMean(c.speedCurve);
  if (s <= 0) return s / c.speedCurve[0]!.v;
  if (s >= total) return c.duration + (s - total) / c.speedCurve[c.speedCurve.length - 1]!.v;
  let lo = 0;
  let hi = c.duration;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (sourceOffset(c, mid) < s) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Part of a curve between u0 and u1, stretched back to 0..1. */
export function sliceCurve(points: SpeedPoint[], u0: number, u1: number): SpeedPoint[] {
  const span = Math.max(1e-6, u1 - u0);
  const inside = points.filter((p) => p.u > u0 && p.u < u1).map((p) => ({ u: (p.u - u0) / span, v: p.v }));
  return normaliseCurve([{ u: 0, v: speedAtU(points, u0) }, ...inside, { u: 1, v: speedAtU(points, u1) }]);
}

/**
 * Put a speed curve on a clip and keep its source range: the clip length changes to source length / mean speed.
 * `null` returns to a constant speed (the curve's mean).
 */
export function applySpeedCurve(c: MediaClip, curve: SpeedPoint[] | null) {
  const source = c.duration * c.speed;
  if (!curve) {
    c.speedCurve = null;
    return;
  }
  const pts = normaliseCurve(curve);
  const mean = curveMean(pts);
  c.speedCurve = pts;
  c.speed = mean;
  c.duration = Math.max(100_000, Math.round(source / mean));
}
