/**
 * What to draw at time t: a bottom-to-top list of layers with animation applied. Pure, unit-tested.
 * Preview and export both render from this list, so they always match.
 */
import { activeRange, clipEnd, getMedia, previousTouching } from "./timeline.ts";
import type { Clip, MediaClip, Project, Transition, Us } from "./types.ts";

export type ClipState = {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
};

export type ClipLayer = {
  kind: "clip";
  clip: Clip;
  /** Source time for media clips (µs), clamped to the media. */
  sourceTime: Us;
  state: ClipState;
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

export function clipState(clip: Clip, t: Us): ClipState {
  const tr = clip.transform;
  const s: ClipState = { x: tr.x, y: tr.y, scale: tr.scale, rotation: tr.rotation, opacity: tr.opacity };
  const local = t - clip.start;
  const remaining = clipEnd(clip) - t;
  const a = clip.animation;

  if (a.in !== "none" && a.inDuration > 0) {
    const p = clamp01(local / a.inDuration);
    const e = easeOut(p);
    if (a.in === "fade") s.opacity *= p;
    else if (a.in === "slide-up") {
      s.y += (1 - e) * 0.12;
      s.opacity *= p;
    } else if (a.in === "zoom-in") {
      s.scale *= 0.6 + 0.4 * e;
      s.opacity *= p;
    }
  }
  if (a.out !== "none" && a.outDuration > 0) {
    const p = clamp01(remaining / a.outDuration);
    const e = easeOut(p);
    if (a.out === "fade") s.opacity *= p;
    else if (a.out === "slide-down") {
      s.y += (1 - e) * 0.12;
      s.opacity *= p;
    } else if (a.out === "zoom-out") {
      s.scale *= 0.6 + 0.4 * e;
      s.opacity *= p;
    }
  }
  if (a.loop !== "none" && clip.duration > 0) {
    const p = clamp01(local / clip.duration);
    s.scale *= a.loop === "ken-burns-in" ? 1 + 0.15 * p : 1.15 - 0.15 * p;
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
  const raw = clip.in + (t - clip.start) * clip.speed;
  if (!media || media.kind === "image") return 0;
  return Math.min(Math.max(0, raw), Math.max(0, media.duration - 1000));
}

function layerFor(p: Project, clip: Clip, t: Us): ClipLayer {
  return {
    kind: "clip",
    clip,
    sourceTime: clip.type === "media" ? mediaSourceTime(p, clip, t) : 0,
    // During a transition the clip keeps its first / last animation frame.
    state: clipState(clip, Math.min(Math.max(t, clip.start), clipEnd(clip))),
  };
}

/** Bottom-to-top layers visible at `t`. */
export function layersAt(p: Project, t: Us): Layer[] {
  const out: Layer[] = [];
  const visual = p.tracks.filter((tr) => tr.kind === "visual" && !tr.hidden).reverse();
  for (const track of visual) {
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
        out.push({ kind: "transition", transition: b.transitionIn, progress, a: layerFor(p, a, t), b: layerFor(p, b, t) });
        continue;
      }
    }
    // Normal case: one clip; if more overlap (shouldn't), draw in order.
    for (const c of active) if (t >= c.start && t < clipEnd(c)) out.push(layerFor(p, c, t));
  }
  return out;
}
