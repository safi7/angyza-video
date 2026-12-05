/**
 * Keyframes: any numeric property of a clip can change over time. Keys are stored per property path
 * (KEY_PATHS) in clip-local time. `resolveClip` returns a copy of the clip with every animated value set for one
 * moment, so the renderer and the audio engine read plain numbers. Pure, unit-tested. Relative imports only.
 */
import type { Clip, Easing, Keyframe, KeyframeMap, Us } from "./types.ts";

// Easing ------------------------------------------------------------------------------------------

function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-6) break;
      const d = slopeX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    // Bisection fallback for flat slopes.
    if (t < 0 || t > 1 || Math.abs(sampleX(t) - x) > 1e-4) {
      let lo = 0;
      let hi = 1;
      t = x;
      for (let i = 0; i < 30; i++) {
        const v = sampleX(t);
        if (Math.abs(v - x) < 1e-6) break;
        if (v < x) lo = t;
        else hi = t;
        t = (lo + hi) / 2;
      }
    }
    return sampleY(t);
  };
}

const bezierCache = new Map<string, (x: number) => number>();

function bounceOut(x: number) {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}

/** Map linear progress 0..1 through an easing. */
export function ease(e: Easing, x: number): number {
  const p = Math.min(1, Math.max(0, x));
  if (typeof e === "object") {
    const key = e.bezier.join(",");
    let f = bezierCache.get(key);
    if (!f) {
      f = cubicBezier(...e.bezier);
      bezierCache.set(key, f);
    }
    return f(p);
  }
  switch (e) {
    case "linear":
      return p;
    case "in":
      return p * p * p;
    case "out":
      return 1 - (1 - p) ** 3;
    case "in-out":
      return p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
    case "hold":
      return p >= 1 ? 1 : 0;
    case "back": {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2;
    }
    case "bounce":
      return bounceOut(p);
    case "elastic": {
      if (p === 0 || p === 1) return p;
      const c4 = (2 * Math.PI) / 3;
      return 2 ** (-10 * p) * Math.sin((p * 10 - 0.75) * c4) + 1;
    }
    default:
      return p;
  }
}

/** Value of a keyframe list at clip-local time `t`. Holds the first / last value outside the keys. */
export function valueAt(keys: Keyframe[], t: Us): number {
  if (!keys.length) return 0;
  if (t <= keys[0]!.t) return keys[0]!.v;
  const last = keys[keys.length - 1]!;
  if (t >= last.t) return last.v;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i]!;
    const b = keys[i + 1]!;
    if (t >= a.t && t < b.t) {
      if (a.ease === "hold") return a.v;
      const span = b.t - a.t;
      const e = span > 0 ? ease(a.ease, (t - a.t) / span) : 1;
      return a.v + (b.v - a.v) * e;
    }
  }
  return last.v;
}

// Property paths ----------------------------------------------------------------------------------

type Accessor = { get(c: Clip): number | undefined; set(c: Clip, v: number): void };

const ADJUST_KEYS = ["brightness", "contrast", "saturation", "exposure", "temperature", "tint", "hue", "vignette"] as const;

const ACCESSORS: Record<string, Accessor> = {
  x: { get: (c) => c.transform.x, set: (c, v) => void (c.transform.x = v) },
  y: { get: (c) => c.transform.y, set: (c, v) => void (c.transform.y = v) },
  scale: { get: (c) => c.transform.scale, set: (c, v) => void (c.transform.scale = Math.max(0.001, v)) },
  rotation: { get: (c) => c.transform.rotation, set: (c, v) => void (c.transform.rotation = v) },
  opacity: { get: (c) => c.transform.opacity, set: (c, v) => void (c.transform.opacity = Math.min(1, Math.max(0, v))) },
  volume: { get: (c) => (c.type === "media" ? c.volume : undefined), set: (c, v) => void (c.type === "media" && (c.volume = Math.max(0, v))) },
  pan: { get: (c) => (c.type === "media" ? c.audioFx.pan : undefined), set: (c, v) => void (c.type === "media" && (c.audioFx.pan = Math.min(1, Math.max(-1, v)))) },
  filterAmount: {
    get: (c) => (c.type === "media" || c.type === "adjustment" ? c.filterAmount : undefined),
    set: (c, v) => void ((c.type === "media" || c.type === "adjustment") && (c.filterAmount = Math.min(1, Math.max(0, v)))),
  },
  "text.size": { get: (c) => (c.type === "text" ? c.style.size : undefined), set: (c, v) => void (c.type === "text" && (c.style.size = Math.max(1, v))) },
  "text.letterSpacing": { get: (c) => (c.type === "text" ? c.style.letterSpacing : undefined), set: (c, v) => void (c.type === "text" && (c.style.letterSpacing = v)) },
  "text.curve": { get: (c) => (c.type === "text" ? c.style.curve : undefined), set: (c, v) => void (c.type === "text" && (c.style.curve = Math.min(1, Math.max(-1, v)))) },
  "shape.width": { get: (c) => (c.type === "shape" ? c.width : undefined), set: (c, v) => void (c.type === "shape" && (c.width = Math.max(0.001, v))) },
  "shape.height": { get: (c) => (c.type === "shape" ? c.height : undefined), set: (c, v) => void (c.type === "shape" && (c.height = Math.max(0.001, v))) },
  "element.size": { get: (c) => (c.type === "element" ? c.size : undefined), set: (c, v) => void (c.type === "element" && (c.size = Math.max(0.001, v))) },
  "chroma.similarity": { get: (c) => (c.type === "media" ? c.chroma?.similarity : undefined), set: (c, v) => void (c.type === "media" && c.chroma && (c.chroma.similarity = v)) },
  "region.w": { get: (c) => (c.type === "adjustment" ? c.region.w : undefined), set: (c, v) => void (c.type === "adjustment" && (c.region.w = Math.max(0.01, v))) },
  "region.h": { get: (c) => (c.type === "adjustment" ? c.region.h : undefined), set: (c, v) => void (c.type === "adjustment" && (c.region.h = Math.max(0.01, v))) },
};
for (const side of ["left", "top", "right", "bottom"] as const) {
  ACCESSORS[`crop.${side}`] = {
    get: (c) => (c.type === "media" ? c.crop[side] : undefined),
    set: (c, v) => void (c.type === "media" && (c.crop[side] = Math.min(0.95, Math.max(0, v)))),
  };
}
for (const k of ["x", "y", "w", "h", "rotation", "feather"] as const) {
  ACCESSORS[`mask.${k}`] = { get: (c) => c.mask?.[k], set: (c, v) => void (c.mask && (c.mask[k] = v)) };
}
for (const k of ADJUST_KEYS) {
  ACCESSORS[`adjust.${k}`] = {
    get: (c) => (c.type === "media" || c.type === "adjustment" ? c.adjust[k] : undefined),
    set: (c, v) => void ((c.type === "media" || c.type === "adjustment") && (c.adjust[k] = v)),
  };
}

/** Accessor for a path, including effect amounts `fx:<effect id>`. */
function accessor(path: string): Accessor | undefined {
  if (path.startsWith("fx:")) {
    const id = path.slice(3);
    return {
      get: (c) => c.effects.find((e) => e.id === id)?.amount,
      set: (c, v) => {
        const e = c.effects.find((x) => x.id === id);
        if (e) e.amount = Math.min(1, Math.max(0, v));
      },
    };
  }
  return ACCESSORS[path];
}

/** Every keyframable path. Effect amounts are `fx:<id>` and depend on the clip. */
export const KEY_PATHS = Object.keys(ACCESSORS);

/** Paths that apply to this clip (the property exists). */
export function pathsFor(c: Clip): string[] {
  const out = KEY_PATHS.filter((p) => ACCESSORS[p]!.get(c) !== undefined);
  for (const e of c.effects) out.push(`fx:${e.id}`);
  return out;
}

/** Current (un-animated) value of a path. */
export function baseValue(c: Clip, path: string): number | undefined {
  return accessor(path)?.get(c);
}

export function hasKeyframes(c: Clip) {
  for (const k in c.keyframes) if (c.keyframes[k]!.length) return true;
  return false;
}

/** A copy of the nested objects keyframes can write to, so the original stays untouched. */
function cloneForWrite(c: Clip): Clip {
  const out = { ...c, transform: { ...c.transform }, effects: c.effects.map((e) => ({ ...e })), mask: c.mask ? { ...c.mask } : null } as Clip;
  if (out.type === "media" && c.type === "media") {
    out.crop = { ...c.crop };
    out.adjust = { ...c.adjust };
    out.audioFx = { ...c.audioFx };
    out.chroma = c.chroma ? { ...c.chroma } : null;
  } else if (out.type === "text" && c.type === "text") out.style = { ...c.style };
  else if (out.type === "adjustment" && c.type === "adjustment") {
    out.adjust = { ...c.adjust };
    out.region = { ...c.region };
  }
  return out;
}

/** The clip with every keyframed value applied at clip-local time `local`. Returns the same object when nothing is animated. */
export function resolveClip<T extends Clip>(c: T, local: Us): T {
  if (!hasKeyframes(c)) return c;
  const out = cloneForWrite(c) as T;
  for (const path in c.keyframes) {
    const keys = c.keyframes[path]!;
    if (!keys.length) continue;
    accessor(path)?.set(out, valueAt(keys, local));
  }
  return out;
}

/** Value of one path at clip-local time (animated when it has keys). */
export function valueOf(c: Clip, path: string, local: Us): number | undefined {
  const keys = c.keyframes[path];
  if (keys?.length) return valueAt(keys, local);
  return baseValue(c, path);
}

// Editing -----------------------------------------------------------------------------------------

/** Two keys closer than this (µs) are the same key. */
export const KEY_TOLERANCE: Us = 5_000;

/** Add or replace the key at `t` (clip-local). Keeps the list sorted. Mutates the clip (Immer draft). */
export function setKeyframe(c: Clip, path: string, t: Us, v: number, easing?: Easing) {
  const map: KeyframeMap = c.keyframes;
  const list = (map[path] ??= []);
  const time = Math.max(0, Math.min(c.duration, Math.round(t)));
  const hit = list.find((k) => Math.abs(k.t - time) <= KEY_TOLERANCE);
  if (hit) {
    hit.v = v;
    if (easing) hit.ease = easing;
  } else {
    list.push({ t: time, v, ease: easing ?? "in-out" });
    list.sort((a, b) => a.t - b.t);
  }
}

export function removeKeyframe(c: Clip, path: string, t: Us) {
  const list = c.keyframes[path];
  if (!list) return;
  const next = list.filter((k) => Math.abs(k.t - t) > KEY_TOLERANCE);
  if (next.length) c.keyframes[path] = next;
  else delete c.keyframes[path];
}

/** Move one key in time. */
export function moveKeyframe(c: Clip, path: string, from: Us, to: Us) {
  const list = c.keyframes[path];
  const k = list?.find((x) => Math.abs(x.t - from) <= KEY_TOLERANCE);
  if (!list || !k) return;
  k.t = Math.max(0, Math.min(c.duration, Math.round(to)));
  list.sort((a, b) => a.t - b.t);
}

export function setEasing(c: Clip, path: string, t: Us, e: Easing) {
  const k = c.keyframes[path]?.find((x) => Math.abs(x.t - t) <= KEY_TOLERANCE);
  if (k) k.ease = e;
}

/** Set the fixed (un-animated) value of a path. */
export function setValue(c: Clip, path: string, v: number) {
  accessor(path)?.set(c, v);
}

/** Set the easing of every key at clip-local time `t`. */
export function setEasingAt(c: Clip, t: Us, e: Easing) {
  for (const p in c.keyframes) for (const k of c.keyframes[p]!) if (Math.abs(k.t - t) <= KEY_TOLERANCE) k.ease = e;
}

/** Easing of the first key found at `t`, if any. */
export function easingAt(c: Clip, t: Us): Easing | null {
  for (const p in c.keyframes) for (const k of c.keyframes[p]!) if (Math.abs(k.t - t) <= KEY_TOLERANCE) return k.ease;
  return null;
}

/** Move every key at `from` to `to` (dragging a diamond on the timeline). */
export function moveKeysAt(c: Clip, from: Us, to: Us) {
  for (const p in c.keyframes) moveKeyframe(c, p, from, to);
}

/** Turn animation off for a path: the value at `local` becomes the fixed value. */
export function clearKeyframes(c: Clip, path: string, local: Us) {
  const v = valueOf(c, path, local);
  delete c.keyframes[path];
  if (v !== undefined) accessor(path)?.set(c, v);
}

export function isKeyAt(c: Clip, path: string, local: Us) {
  return Boolean(c.keyframes[path]?.some((k) => Math.abs(k.t - local) <= KEY_TOLERANCE));
}

/** Every key time of a clip (clip-local), sorted, without duplicates. */
export function keyTimes(c: Clip): Us[] {
  const set = new Set<number>();
  for (const p in c.keyframes) for (const k of c.keyframes[p]!) set.add(k.t);
  return [...set].sort((a, b) => a - b);
}

/** Shift every key by `delta` (µs) and drop keys outside [0, duration], keeping the value at the edges. */
export function shiftKeyframes(c: Clip, delta: Us) {
  if (!delta) return;
  for (const p of Object.keys(c.keyframes)) {
    const old = c.keyframes[p]!;
    if (!old.length) continue;
    const startV = valueAt(old, -delta);
    const endV = valueAt(old, c.duration - delta);
    let list = old.map((k) => ({ ...k, t: k.t + delta }));
    const inside = list.filter((k) => k.t >= 0 && k.t <= c.duration);
    // Keep the curve's shape at the cut edges.
    if (list.some((k) => k.t < 0) && !inside.some((k) => k.t === 0)) inside.unshift({ t: 0, v: startV, ease: old[0]!.ease });
    if (list.some((k) => k.t > c.duration) && !inside.some((k) => k.t === c.duration)) inside.push({ t: c.duration, v: endV, ease: "linear" });
    list = inside.sort((a, b) => a.t - b.t);
    if (list.length) c.keyframes[p] = list;
    else delete c.keyframes[p];
  }
}

/** For a split: keys for the left part (ending at `at`) and the right part (starting at 0). */
export function splitKeyframes(map: KeyframeMap, at: Us, rightDuration: Us): { left: KeyframeMap; right: KeyframeMap } {
  const left: KeyframeMap = {};
  const right: KeyframeMap = {};
  for (const p in map) {
    const keys = map[p]!;
    if (!keys.length) continue;
    const v = valueAt(keys, at);
    const before = keys.filter((k) => k.t < at - KEY_TOLERANCE).map((k) => ({ ...k }));
    const after = keys.filter((k) => k.t > at + KEY_TOLERANCE).map((k) => ({ ...k, t: k.t - at }));
    const easeAt = [...keys].reverse().find((k) => k.t <= at)?.ease ?? "linear";
    left[p] = [...before, { t: at, v, ease: "linear" }];
    right[p] = [{ t: 0, v, ease: easeAt }, ...after.filter((k) => k.t <= rightDuration)];
  }
  return { left, right };
}
