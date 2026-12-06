/**
 * What to draw at time t: a bottom-to-top list of layers with keyframes and animation applied. Pure, unit-tested.
 * Preview and export both render from this list, so they always match.
 */
import { innerProject } from "./compound.ts";
import { ease, resolveClip } from "./keyframes.ts";
import { sourceAt } from "./speed.ts";
import { activeRange, clipEnd, getMedia, previousTouching } from "./timeline.ts";
import type { Clip, MediaClip, Project, Track, Transition, Us } from "./types.ts";

export type ClipState = {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
};

export type ClipLayer = {
  kind: "clip";
  /** The clip with keyframes resolved for this moment. */
  clip: Clip;
  track: Track;
  /** Clip-local time (µs), clamped to the clip. */
  local: Us;
  /** Source time for media clips (µs), clamped to the media. */
  sourceTime: Us;
  state: ClipState;
  /** Compound clip: what is inside it at this moment (inner clip ids prefixed "<outer>~"). */
  inner?: { project: Project; layers: Layer[] };
};

export type TransitionLayer = {
  kind: "transition";
  transition: Transition;
  /** 0 → fully A, 1 → fully B. */
  progress: number;
  a: ClipLayer;
  b: ClipLayer;
};

export type Layer = ClipLayer | TransitionLayer;

const easeOut = (x: number) => 1 - (1 - x) ** 3;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Smooth pseudo-random wobble in -1..1, the same for the same inputs (export matches preview). */
export function wobble(seed: number, t: number) {
  const s = Math.sin(t * 12.9898 + seed * 78.233) * 43758.5453;
  const a = Math.sin(t * 7.13 + seed) * 0.6 + Math.sin(t * 13.7 + seed * 2.1) * 0.4;
  return a * 0.85 + (s - Math.floor(s) - 0.5) * 0.3;
}

function applyIn(s: ClipState, kind: Clip["animation"]["in"], p: number) {
  const e = easeOut(p);
  switch (kind) {
    case "fade":
      s.opacity *= p;
      break;
    case "slide-up":
      s.y += (1 - e) * 0.12;
      s.opacity *= p;
      break;
    case "slide-down":
      s.y -= (1 - e) * 0.12;
      s.opacity *= p;
      break;
    case "slide-left":
      s.x += (1 - e) * 0.15;
      s.opacity *= p;
      break;
    case "slide-right":
      s.x -= (1 - e) * 0.15;
      s.opacity *= p;
      break;
    case "zoom-in":
      s.scale *= 0.6 + 0.4 * e;
      s.opacity *= p;
      break;
    case "zoom-out":
      s.scale *= 1.4 - 0.4 * e;
      s.opacity *= p;
      break;
    case "pop":
      s.scale *= Math.max(0.001, ease("back", p));
      s.opacity *= clamp01(p * 3);
      break;
    case "bounce":
      s.scale *= Math.max(0.001, ease("elastic", p));
      s.opacity *= clamp01(p * 4);
      break;
    case "spin":
      s.rotation += (1 - e) * -180;
      s.scale *= 0.3 + 0.7 * e;
      s.opacity *= p;
      break;
    case "drop":
      s.y -= (1 - ease("bounce", p)) * 0.35;
      s.opacity *= clamp01(p * 4);
      break;
    default:
      break;
  }
}

function applyOut(s: ClipState, kind: Clip["animation"]["out"], p: number) {
  // p: 1 at the start of the exit, 0 at the end.
  const e = easeOut(p);
  switch (kind) {
    case "fade":
      s.opacity *= p;
      break;
    case "slide-up":
      s.y -= (1 - e) * 0.12;
      s.opacity *= p;
      break;
    case "slide-down":
      s.y += (1 - e) * 0.12;
      s.opacity *= p;
      break;
    case "slide-left":
      s.x -= (1 - e) * 0.15;
      s.opacity *= p;
      break;
    case "slide-right":
      s.x += (1 - e) * 0.15;
      s.opacity *= p;
      break;
    case "zoom-in":
      s.scale *= 1.4 - 0.4 * e;
      s.opacity *= p;
      break;
    case "zoom-out":
      s.scale *= 0.6 + 0.4 * e;
      s.opacity *= p;
      break;
    case "pop":
      s.scale *= Math.max(0.001, ease("back", p));
      s.opacity *= clamp01(p * 3);
      break;
    case "spin":
      s.rotation += (1 - e) * 180;
      s.scale *= 0.3 + 0.7 * e;
      s.opacity *= p;
      break;
    case "drop":
      s.y += (1 - e) * 0.35;
      s.opacity *= p;
      break;
    default:
      break;
  }
}

/** Position, size, rotation and opacity of a (keyframe-resolved) clip at timeline time t. */
export function clipState(clip: Clip, t: Us): ClipState {
  const tr = clip.transform;
  const s: ClipState = { x: tr.x, y: tr.y, scale: tr.scale, rotation: tr.rotation, opacity: tr.opacity };
  const local = t - clip.start;
  const remaining = clipEnd(clip) - t;
  const a = clip.animation;
  const seconds = local / 1_000_000;

  if (a.in !== "none" && a.inDuration > 0) applyIn(s, a.in, clamp01(local / a.inDuration));
  if (a.out !== "none" && a.outDuration > 0) applyOut(s, a.out, clamp01(remaining / a.outDuration));
  if (a.loop !== "none" && clip.duration > 0) {
    const p = clamp01(local / clip.duration);
    switch (a.loop) {
      case "ken-burns-in":
        s.scale *= 1 + 0.15 * p;
        break;
      case "ken-burns-out":
        s.scale *= 1.15 - 0.15 * p;
        break;
      case "pan-left":
        s.scale *= 1.15;
        s.x += 0.06 - 0.12 * p;
        break;
      case "pan-right":
        s.scale *= 1.15;
        s.x += -0.06 + 0.12 * p;
        break;
      case "pulse":
        s.scale *= 1 + 0.06 * Math.sin(seconds * Math.PI * 2);
        break;
      case "wiggle":
        s.rotation += 6 * Math.sin(seconds * Math.PI * 4);
        break;
      case "spin":
        s.rotation += seconds * 90;
        break;
      case "float":
        s.y += 0.015 * Math.sin(seconds * Math.PI);
        break;
      case "heartbeat": {
        const beat = seconds % 1;
        s.scale *= 1 + 0.08 * Math.max(0, Math.sin(beat * Math.PI * 4)) * (beat < 0.5 ? 1 : 0);
        break;
      }
      default:
        break;
    }
  }
  // Motion effects change where the clip is, so they live here and not in the shader.
  for (const fx of clip.effects) {
    if (fx.type === "shake" && fx.amount > 0) {
      s.x += wobble(1, seconds * 9) * 0.02 * fx.amount;
      s.y += wobble(2, seconds * 9) * 0.02 * fx.amount;
      s.rotation += wobble(3, seconds * 7) * 1.5 * fx.amount;
      s.scale *= 1 + 0.04 * fx.amount;
    } else if (fx.type === "zoom-punch" && fx.amount > 0) {
      s.scale *= 1 + 0.3 * fx.amount * easeOut(clamp01(local / 150_000));
    }
  }
  if (clip.type === "media") {
    // Video fades also fade the picture (the audio fade is applied by the audio engine).
    if (clip.fadeIn > 0) s.opacity *= clamp01(local / clip.fadeIn);
    if (clip.fadeOut > 0) s.opacity *= clamp01(remaining / clip.fadeOut);
  }
  return s;
}

export function mediaSourceTime(p: Project, clip: MediaClip, t: Us): Us {
  const media = getMedia(p, clip.mediaId);
  if (!media || media.kind === "image") return 0;
  const raw = sourceAt(clip, t);
  return Math.min(Math.max(0, raw), Math.max(0, media.duration - 1000));
}

function layerFor(p: Project, clip: Clip, track: Track, t: Us): ClipLayer {
  // During a transition the clip keeps its first / last frame of animation.
  const at = Math.min(Math.max(t, clip.start), clipEnd(clip));
  const local = at - clip.start;
  const resolved = resolveClip(clip, local);
  const sourceTime = resolved.type === "media" ? mediaSourceTime(p, resolved, t) : 0;
  const layer: ClipLayer = { kind: "clip", clip: resolved, track, local, sourceTime, state: clipState(resolved, at) };
  const media = resolved.type === "media" ? getMedia(p, resolved.mediaId) : undefined;
  if (media?.kind === "sequence") {
    const project = innerProject(p, media);
    const rename = (l: ClipLayer): ClipLayer => ({ ...l, clip: { ...l.clip, id: `${clip.id}~${l.clip.id}` } });
    const layers = layersAt(project, sourceTime).map((l) => (l.kind === "clip" ? rename(l) : { ...l, a: rename(l.a), b: rename(l.b) }));
    layer.inner = { project, layers };
  }
  return layer;
}

/** Tracks that show: not hidden, and solo tracks only when any visual track is solo. */
export function visibleTracks(p: Project): Track[] {
  const drawable = p.tracks.filter((tr) => tr.kind === "visual" || tr.kind === "caption");
  const anySolo = drawable.some((tr) => tr.solo);
  return drawable.filter((tr) => !tr.hidden && (!anySolo || tr.solo));
}

/** Bottom-to-top layers visible at `t`. */
export function layersAt(p: Project, t: Us): Layer[] {
  const out: Layer[] = [];
  const tracks = visibleTracks(p).reverse();
  for (const track of tracks) {
    const active = p.clips
      .filter((c) => c.trackId === track.id)
      .filter((c) => {
        const [s, e] = activeRange(p, c);
        return t >= s && t < e;
      })
      .filter((c) => c.type !== "media" || getMedia(p, c.mediaId)?.kind !== "audio")
      .sort((a, b) => a.start - b.start);
    if (active.length === 0) continue;
    if (active.length >= 2) {
      const b = active.find((c) => c.transitionIn && previousTouching(p, c));
      if (b && b.transitionIn) {
        const a = previousTouching(p, b)!;
        const d = b.transitionIn.duration;
        const progress = clamp01((t - (b.start - d / 2)) / d);
        out.push({ kind: "transition", transition: b.transitionIn, progress, a: layerFor(p, a, track, t), b: layerFor(p, b, track, t) });
        continue;
      }
    }
    // Normal case: one clip; if more overlap (shouldn't), draw in order.
    for (const c of active) if (t >= c.start && t < clipEnd(c)) out.push(layerFor(p, c, track, t));
  }
  return out;
}
