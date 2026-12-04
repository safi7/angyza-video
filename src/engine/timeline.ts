/**
 * Pure timeline operations. Each takes a project draft (Immer) or a project and mutates / reads it.
 * No DOM, no async: unit-tested in tests/timeline.test.ts.
 */
import { DEFAULT_ADJUST, DEFAULT_ANIMATION, DEFAULT_TEXT_STYLE, DEFAULT_TRANSFORM } from "./presets.ts";
import type {
  Clip,
  ElementClip,
  MediaClip,
  MediaItem,
  Project,
  ProjectSettings,
  ShapeClip,
  TextClip,
  TextStyle,
  Track,
  TrackKind,
  Us,
} from "./types.ts";
import { SCHEMA_VERSION } from "./types.ts";

export const SECOND: Us = 1_000_000;
/** Shortest clip the editor allows. */
export const MIN_CLIP: Us = 100_000;
/** Default length of an image, text, shape or element. */
export const DEFAULT_STILL: Us = 5 * SECOND;

export function uid(prefix = "") {
  const rnd = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().replace(/-/g, "").slice(0, 12) : Math.random().toString(36).slice(2, 14);
  return `${prefix}${rnd}`;
}

export function clipEnd(c: Clip): Us {
  return c.start + c.duration;
}

export function frameDuration(fps: number): Us {
  return Math.round(SECOND / fps);
}

/** Round a time to the nearest frame of the project. */
export function toFrame(t: Us, fps: number): Us {
  const f = SECOND / fps;
  return Math.round(Math.round(t / f) * f);
}

export function createProject(settings: ProjectSettings, title = "Untitled video"): Project {
  const now = Date.now();
  return {
    schemaVersion: SCHEMA_VERSION,
    id: uid("p_"),
    title,
    createdAt: now,
    updatedAt: now,
    settings,
    media: [],
    tracks: [
      { id: uid("t_"), kind: "visual", muted: false, hidden: false },
      { id: uid("t_"), kind: "audio", muted: false, hidden: false },
    ],
    clips: [],
  };
}

export function projectDuration(p: Project): Us {
  let end = 0;
  for (const c of p.clips) end = Math.max(end, clipEnd(c));
  return end;
}

export function getClip(p: Project, id: string) {
  return p.clips.find((c) => c.id === id);
}

export function getTrack(p: Project, id: string) {
  return p.tracks.find((t) => t.id === id);
}

export function getMedia(p: Project, id: string) {
  return p.media.find((m) => m.id === id);
}

export function trackClips(p: Project, trackId: string) {
  return p.clips.filter((c) => c.trackId === trackId).sort((a, b) => a.start - b.start);
}

export function trackKindFor(clip: Clip, media?: MediaItem): TrackKind {
  if (clip.type === "media" && media?.kind === "audio") return "audio";
  return "visual";
}

/** True when [start, start+duration) is free on the track, ignoring `ignore` clip ids. */
export function isFree(p: Project, trackId: string, start: Us, duration: Us, ignore: Set<string> = new Set()) {
  if (start < 0) return false;
  const end = start + duration;
  return !p.clips.some((c) => c.trackId === trackId && !ignore.has(c.id) && c.start < end && clipEnd(c) > start);
}

/** End of the last clip on a track. */
export function trackEnd(p: Project, trackId: string): Us {
  return trackClips(p, trackId).reduce((e, c) => Math.max(e, clipEnd(c)), 0);
}

/** New track of a kind. Visual tracks go above the existing visual tracks; audio tracks at the bottom. */
export function addTrack(p: Project, kind: TrackKind): Track {
  const track: Track = { id: uid("t_"), kind, muted: false, hidden: false };
  if (kind === "visual") p.tracks.unshift(track);
  else p.tracks.push(track);
  return track;
}

/** First track of `kind` with room for the range, top to bottom for visual (bottom-most first for main), else a new one. */
export function findTrackWithRoom(p: Project, kind: TrackKind, start: Us, duration: Us, preferBottom = true): Track {
  const tracks = p.tracks.filter((t) => t.kind === kind);
  const ordered = kind === "visual" && preferBottom ? [...tracks].reverse() : tracks;
  for (const t of ordered) if (isFree(p, t.id, start, duration)) return t;
  return addTrack(p, kind);
}

/** The bottom visual track: the "main" track. */
export function mainTrack(p: Project): Track {
  const visual = p.tracks.filter((t) => t.kind === "visual");
  return visual[visual.length - 1] ?? addTrack(p, "visual");
}

export function sourceTime(clip: MediaClip, t: Us): Us {
  return clip.in + (t - clip.start) * clip.speed;
}

export function newMediaClip(media: MediaItem, trackId: string, start: Us): MediaClip {
  const duration = media.kind === "image" ? DEFAULT_STILL : media.duration;
  return {
    id: uid("c_"),
    type: "media",
    trackId,
    start,
    duration: Math.max(MIN_CLIP, duration),
    transform: { ...DEFAULT_TRANSFORM },
    animation: { ...DEFAULT_ANIMATION },
    transitionIn: null,
    mediaId: media.id,
    in: 0,
    speed: 1,
    volume: 1,
    fadeIn: 0,
    fadeOut: 0,
    audioMuted: false,
    fit: "fit",
    crop: { left: 0, top: 0, right: 0, bottom: 0 },
    flipH: false,
    flipV: false,
    rotate90: 0,
    adjust: { ...DEFAULT_ADJUST },
    filter: "none",
    filterAmount: 1,
  };
}

/**
 * Add media to the project. Video and images append to the end of the main track (so several files play one
 * after another), audio appends to the first audio track. `at` places it at a time on the first free track instead.
 */
export function addMediaToTimeline(p: Project, media: MediaItem, at?: { start: Us; trackId?: string }): MediaClip {
  const kind: TrackKind = media.kind === "audio" ? "audio" : "visual";
  let track: Track;
  let start: Us;
  const duration = media.kind === "image" ? DEFAULT_STILL : media.duration;
  if (at) {
    start = Math.max(0, at.start);
    const wanted = at.trackId ? getTrack(p, at.trackId) : undefined;
    track = wanted && wanted.kind === kind && isFree(p, wanted.id, start, duration) ? wanted : findTrackWithRoom(p, kind, start, duration);
  } else {
    track = kind === "visual" ? mainTrack(p) : (p.tracks.find((t) => t.kind === "audio") ?? addTrack(p, "audio"));
    start = trackEnd(p, track.id);
  }
  const clip = newMediaClip(media, track.id, start);
  p.clips.push(clip);
  return clip;
}

export function newTextClip(trackId: string, start: Us, text: string, style: Partial<TextStyle> = {}, y = 0.5): TextClip {
  return {
    id: uid("c_"),
    type: "text",
    trackId,
    start,
    duration: DEFAULT_STILL,
    transform: { ...DEFAULT_TRANSFORM, y },
    animation: { ...DEFAULT_ANIMATION },
    transitionIn: null,
    text,
    style: { ...DEFAULT_TEXT_STYLE, ...style },
  };
}

export function newShapeClip(trackId: string, start: Us, shape: ShapeClip["shape"], fill: string): ShapeClip {
  return {
    id: uid("c_"),
    type: "shape",
    trackId,
    start,
    duration: DEFAULT_STILL,
    transform: { ...DEFAULT_TRANSFORM },
    animation: { ...DEFAULT_ANIMATION },
    transitionIn: null,
    shape,
    width: shape === "line" ? 0.4 : 0.25,
    height: shape === "line" ? 0.01 : 0.25,
    fill,
    stroke: fill,
    strokeWidth: 0,
  };
}

export function newElementClip(trackId: string, start: Us, element: ElementClip["element"]): ElementClip {
  return {
    id: uid("c_"),
    type: "element",
    trackId,
    start,
    duration: DEFAULT_STILL,
    transform: { ...DEFAULT_TRANSFORM },
    animation: { ...DEFAULT_ANIMATION },
    transitionIn: null,
    element,
    size: 0.2,
  };
}

/** Put a new overlay clip (text, shape, element) at `start` on the top-most visual track with room. */
export function placeOverlay(p: Project, clip: Clip) {
  const track = findTrackWithRoom(p, "visual", clip.start, clip.duration, false);
  // Overlays never go on the main track when it is the only visual track and has media under them.
  const main = mainTrack(p);
  const target = track.id === main.id && p.clips.some((c) => c.trackId === main.id) ? addTrack(p, "visual") : track;
  clip.trackId = target.id;
  p.clips.push(clip);
  return clip;
}

/** How long the clip may grow at its end (µs on the timeline). Infinity for stills. */
export function maxEndExtension(p: Project, clip: Clip): Us {
  if (clip.type !== "media") return Infinity;
  const media = getMedia(p, clip.mediaId);
  if (!media || media.kind === "image") return Infinity;
  const usedSource = clip.in + clip.duration * clip.speed;
  return Math.max(0, (media.duration - usedSource) / clip.speed);
}

/** Move the clip's left edge to `newStart` (trim in). Keeps the right edge. */
export function trimStart(p: Project, id: string, newStart: Us) {
  const c = getClip(p, id);
  if (!c) return;
  const end = clipEnd(c);
  let start = Math.max(0, Math.min(newStart, end - MIN_CLIP));
  if (c.type === "media") {
    const media = getMedia(p, c.mediaId);
    // Can't start before source time 0.
    if (media && media.kind !== "image") start = Math.max(start, Math.ceil(c.start - c.in / c.speed));
  }
  // Don't overlap the clip before it on the track.
  let prevEnd = 0;
  for (const o of p.clips) if (o.trackId === c.trackId && o.id !== c.id && clipEnd(o) <= c.start + 1) prevEnd = Math.max(prevEnd, clipEnd(o));
  start = Math.max(start, prevEnd);
  if (c.type === "media") c.in = Math.max(0, c.in + (start - c.start) * c.speed);
  c.duration = end - start;
  c.start = start;
}

/** Move the clip's right edge to `newEnd` (trim out). */
export function trimEnd(p: Project, id: string, newEnd: Us) {
  const c = getClip(p, id);
  if (!c) return;
  let end = Math.max(newEnd, c.start + MIN_CLIP);
  end = Math.min(end, clipEnd(c) + maxEndExtension(p, c));
  const next = trackClips(p, c.trackId).find((o) => o.id !== c.id && o.start >= clipEnd(c) - 1);
  if (next) end = Math.min(end, next.start);
  c.duration = end - c.start;
}

/** Split one clip at timeline time `t`. Returns the new right-hand clip, or null when `t` is not inside it. */
export function splitClip(p: Project, id: string, t: Us): Clip | null {
  const c = getClip(p, id);
  if (!c || t <= c.start + MIN_CLIP / 2 || t >= clipEnd(c) - MIN_CLIP / 2) return null;
  const right = structuredClone(c) as Clip;
  right.id = uid("c_");
  right.start = t;
  right.duration = clipEnd(c) - t;
  right.transitionIn = null;
  if (right.type === "media" && c.type === "media") {
    right.in = c.in + (t - c.start) * c.speed;
    right.fadeIn = 0;
    c.fadeOut = 0;
  }
  // Entry animation stays on the left part, exit animation moves to the right part.
  right.animation = { ...right.animation, in: "none" };
  c.animation = { ...c.animation, out: "none" };
  c.duration = t - c.start;
  p.clips.push(right);
  return right;
}

/** Split the given clips (or every clip under the playhead when none are given) at `t`. */
export function splitAt(p: Project, t: Us, ids?: string[]) {
  const targets = (ids && ids.length ? ids : p.clips.filter((c) => c.start < t && clipEnd(c) > t).map((c) => c.id)).slice();
  const created: string[] = [];
  for (const id of targets) {
    const r = splitClip(p, id, t);
    if (r) created.push(r.id);
  }
  return created;
}

/** Delete clips. With `ripple`, later clips on the same tracks move left to close the gap. */
export function deleteClips(p: Project, ids: string[], ripple = false) {
  const set = new Set(ids);
  const removed = p.clips.filter((c) => set.has(c.id));
  p.clips = p.clips.filter((c) => !set.has(c.id));
  if (ripple) {
    // Per track, from right to left, shift everything after each removed clip by its length.
    const byTrack = new Map<string, Clip[]>();
    for (const r of removed) byTrack.set(r.trackId, [...(byTrack.get(r.trackId) ?? []), r]);
    for (const [trackId, list] of byTrack) {
      list.sort((a, b) => b.start - a.start);
      for (const r of list) {
        for (const c of p.clips) if (c.trackId === trackId && c.start >= clipEnd(r) - 1) c.start -= r.duration;
      }
    }
  }
  // A transition needs a clip before it.
  for (const c of p.clips) if (c.transitionIn && !previousTouching(p, c)) c.transitionIn = null;
}

/** Remove empty space before each clip on the track (keeps order). */
export function closeGaps(p: Project, trackId: string) {
  let t = 0;
  for (const c of trackClips(p, trackId)) {
    c.start = t;
    t = clipEnd(c);
  }
}

/** The clip right before `c` on its track, when they touch (within 1 frame at 60 fps). */
export function previousTouching(p: Project, c: Clip): Clip | undefined {
  return p.clips.find((o) => o.trackId === c.trackId && o.id !== c.id && Math.abs(clipEnd(o) - c.start) <= 17_000);
}

export function nextTouching(p: Project, c: Clip): Clip | undefined {
  return p.clips.find((o) => o.trackId === c.trackId && o.id !== c.id && Math.abs(o.start - clipEnd(c)) <= 17_000 && o.transitionIn);
}

/** Copies of clips placed after the originals (same track when free, else a new track). */
export function duplicateClips(p: Project, ids: string[]) {
  const originals = p.clips.filter((c) => ids.includes(c.id));
  if (!originals.length) return [];
  const first = Math.min(...originals.map((c) => c.start));
  const last = Math.max(...originals.map(clipEnd));
  return pasteClips(p, originals, last, first);
}

/**
 * Paste clip copies so that the earliest one starts at `at`. Keeps relative timing and tracks when free.
 * `origin` is the earliest start of the copied group.
 */
export function pasteClips(p: Project, clips: Clip[], at: Us, origin = Math.min(...clips.map((c) => c.start))) {
  const created: string[] = [];
  for (const src of clips) {
    const copy = structuredClone(src) as Clip;
    copy.id = uid("c_");
    copy.start = Math.max(0, at + (src.start - origin));
    copy.transitionIn = null;
    const srcTrack = getTrack(p, src.trackId);
    const kind: TrackKind = srcTrack?.kind ?? "visual";
    const track = srcTrack && isFree(p, srcTrack.id, copy.start, copy.duration) ? srcTrack : findTrackWithRoom(p, kind, copy.start, copy.duration, false);
    copy.trackId = track.id;
    p.clips.push(copy);
    created.push(copy.id);
  }
  return created;
}

/** Move a clip to a new start (and optionally track). Returns false and changes nothing when it would overlap. */
export function moveClip(p: Project, id: string, start: Us, trackId?: string) {
  const c = getClip(p, id);
  if (!c) return false;
  const target = trackId ? getTrack(p, trackId) : getTrack(p, c.trackId);
  const media = c.type === "media" ? getMedia(p, c.mediaId) : undefined;
  if (!target || target.kind !== trackKindFor(c, media)) return false;
  const s = Math.max(0, start);
  if (!isFree(p, target.id, s, c.duration, new Set([c.id]))) return false;
  c.start = s;
  c.trackId = target.id;
  if (c.transitionIn && !previousTouching(p, c)) c.transitionIn = null;
  return true;
}

/** Move several clips by the same delta. All-or-nothing. */
export function moveClips(p: Project, ids: string[], delta: Us, trackShift = 0) {
  const set = new Set(ids);
  const clips = p.clips.filter((c) => set.has(c.id));
  if (!clips.length) return false;
  const minStart = Math.min(...clips.map((c) => c.start));
  const d = Math.max(delta, -minStart);
  const plan: { c: Clip; start: Us; trackId: string }[] = [];
  for (const c of clips) {
    let trackId = c.trackId;
    if (trackShift) {
      const idx = p.tracks.findIndex((t) => t.id === c.trackId);
      const t = p.tracks[idx + trackShift];
      if (!t || t.kind !== p.tracks[idx]!.kind) return false;
      trackId = t.id;
    }
    if (!isFree(p, trackId, c.start + d, c.duration, set)) return false;
    plan.push({ c, start: c.start + d, trackId });
  }
  for (const { c, start, trackId } of plan) {
    c.start = start;
    c.trackId = trackId;
  }
  for (const c of p.clips) if (c.transitionIn && !previousTouching(p, c)) c.transitionIn = null;
  return true;
}

/** Copy a video clip's sound to its own clip on an audio track and silence the video clip. */
export function detachAudio(p: Project, id: string) {
  const c = getClip(p, id);
  if (!c || c.type !== "media" || c.audioMuted) return null;
  const media = getMedia(p, c.mediaId);
  if (!media || media.kind !== "video" || !media.hasAudio) return null;
  const audio = structuredClone(c) as MediaClip;
  audio.id = uid("c_");
  audio.transitionIn = null;
  const track = findTrackWithRoom(p, "audio", c.start, c.duration);
  audio.trackId = track.id;
  p.clips.push(audio);
  c.audioMuted = true;
  return audio;
}

/** Remove empty tracks but keep at least one visual and one audio track. */
export function pruneTracks(p: Project) {
  const used = new Set(p.clips.map((c) => c.trackId));
  for (const kind of ["visual", "audio"] as const) {
    const ofKind = p.tracks.filter((t) => t.kind === kind);
    let keep = ofKind.filter((t) => used.has(t.id)).length;
    for (const t of kind === "visual" ? ofKind : [...ofKind].reverse()) {
      if (used.has(t.id)) continue;
      if (keep === 0) {
        keep = 1;
        continue;
      }
      p.tracks = p.tracks.filter((x) => x.id !== t.id);
    }
  }
}

/** Times worth snapping to: clip edges, the playhead and 0. */
export function snapPoints(p: Project, exclude: Set<string>, playhead: Us) {
  const pts = [0, playhead];
  for (const c of p.clips) {
    if (exclude.has(c.id)) continue;
    pts.push(c.start, clipEnd(c));
  }
  return pts;
}

export function snap(t: Us, points: number[], threshold: Us) {
  let best = t;
  let bestD = threshold;
  for (const x of points) {
    const d = Math.abs(x - t);
    if (d < bestD) {
      bestD = d;
      best = x;
    }
  }
  return best;
}

/** Clips with something to show or play at `t`, including the extra half of a transition on either side. */
export function activeRange(p: Project, c: Clip): [Us, Us] {
  let start = c.start;
  let end = clipEnd(c);
  if (c.transitionIn && previousTouching(p, c)) start -= c.transitionIn.duration / 2;
  const next = nextTouching(p, c);
  if (next?.transitionIn) end += next.transitionIn.duration / 2;
  return [start, end];
}
