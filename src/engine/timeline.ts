/**
 * Pure timeline operations. Each takes a project draft (Immer) or a project and mutates / reads it.
 * No DOM, no async: unit-tested in tests/*.test.ts.
 */
import { current, isDraft, type Draft } from "immer";
import { shiftKeyframes, splitKeyframes } from "./keyframes.ts";
import { DEFAULT_ADJUST, DEFAULT_ANIMATION, DEFAULT_AUDIO_FX, DEFAULT_TEXT_ANIM, DEFAULT_TEXT_STYLE, DEFAULT_TRANSFORM, LAYOUTS } from "./presets.ts";
import { sliceCurve, sourceAt, sourceOffset } from "./speed.ts";
import type {
  AdjustmentClip,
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

/**
 * Deep copy of a clip. Inside `useEditor.update` clips are Immer drafts (proxies), which the browser's
 * `structuredClone` refuses to copy, so take a plain snapshot first.
 */
export function cloneClip<T extends Clip>(c: T): T {
  return snapshot(c);
}

/** Deep copy of any project part, draft or not. */
export function snapshot<T>(x: T): T {
  return structuredClone(isDraft(x) ? (current(x as Draft<T>) as T) : x);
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

export function newTrack(kind: TrackKind): Track {
  return { id: uid("t_"), kind, muted: false, hidden: false, solo: false, locked: false };
}

export function createProject(settings: ProjectSettings, title = "Untitled video"): Project {
  const now = Date.now();
  return {
    schemaVersion: SCHEMA_VERSION,
    id: uid("p_"),
    title,
    createdAt: now,
    updatedAt: now,
    settings: { limiter: true, ...settings },
    media: [],
    tracks: [newTrack("visual"), newTrack("audio")],
    clips: [],
    markers: [],
    luts: [],
    fonts: [],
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
  if (clip.type === "caption") return "caption";
  if (clip.type === "media" && media?.kind === "audio") return "audio";
  return "visual";
}

export function isLocked(p: Project, trackId: string) {
  return Boolean(getTrack(p, trackId)?.locked);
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

/** New track of a kind. Visual tracks go above the existing visual tracks; audio tracks at the bottom; captions on top. */
export function addTrack(p: Project, kind: TrackKind): Track {
  const track = newTrack(kind);
  if (kind === "caption") p.tracks.unshift(track);
  else if (kind === "visual") {
    const firstVisual = p.tracks.findIndex((t) => t.kind === "visual");
    p.tracks.splice(firstVisual >= 0 ? firstVisual : p.tracks.filter((t) => t.kind === "caption").length, 0, track);
  } else p.tracks.push(track);
  return track;
}

/** First unlocked track of `kind` with room for the range (bottom-most first for visual), else a new one. */
export function findTrackWithRoom(p: Project, kind: TrackKind, start: Us, duration: Us, preferBottom = true): Track {
  const tracks = p.tracks.filter((t) => t.kind === kind && !t.locked);
  const ordered = kind === "visual" && preferBottom ? [...tracks].reverse() : tracks;
  for (const t of ordered) if (isFree(p, t.id, start, duration)) return t;
  return addTrack(p, kind);
}

/** The bottom visual track: the "main" track. */
export function mainTrack(p: Project): Track {
  const visual = p.tracks.filter((t) => t.kind === "visual");
  return visual[visual.length - 1] ?? addTrack(p, "visual");
}

/** Source time at timeline time `t` (speed curves included). */
export function sourceTime(clip: MediaClip, t: Us): Us {
  return sourceAt(clip, t);
}

function baseClip(trackId: string, start: Us, duration: Us) {
  return {
    id: uid("c_"),
    trackId,
    start,
    duration,
    transform: { ...DEFAULT_TRANSFORM },
    animation: { ...DEFAULT_ANIMATION },
    transitionIn: null,
    keyframes: {},
    effects: [],
    mask: null,
    blend: "normal" as const,
    groupId: null,
  };
}

export function newMediaClip(media: MediaItem, trackId: string, start: Us): MediaClip {
  const duration = media.kind === "image" ? DEFAULT_STILL : media.duration;
  return {
    ...baseClip(trackId, start, Math.max(MIN_CLIP, duration)),
    type: "media",
    mediaId: media.id,
    in: 0,
    speed: 1,
    speedCurve: null,
    keepPitch: false,
    volume: 1,
    fadeIn: 0,
    fadeOut: 0,
    audioMuted: false,
    audioFx: { ...DEFAULT_AUDIO_FX },
    fit: "fit",
    crop: { left: 0, top: 0, right: 0, bottom: 0 },
    flipH: false,
    flipV: false,
    rotate90: 0,
    adjust: { ...DEFAULT_ADJUST },
    filter: "none",
    filterAmount: 1,
    lut: null,
    chroma: null,
    reversed: null,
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
    track = wanted && wanted.kind === kind && !wanted.locked && isFree(p, wanted.id, start, duration) ? wanted : findTrackWithRoom(p, kind, start, duration);
  } else {
    const main = kind === "visual" ? mainTrack(p) : (p.tracks.find((t) => t.kind === "audio" && !t.locked) ?? addTrack(p, "audio"));
    track = main.locked ? findTrackWithRoom(p, kind, trackEnd(p, main.id), duration) : main;
    start = trackEnd(p, track.id);
  }
  const clip = newMediaClip(media, track.id, start);
  p.clips.push(clip);
  return clip;
}

export function newTextClip(trackId: string, start: Us, text: string, style: Partial<TextStyle> = {}, y = 0.5): TextClip {
  const clip: TextClip = {
    ...baseClip(trackId, start, DEFAULT_STILL),
    type: "text",
    text,
    style: { ...DEFAULT_TEXT_STYLE, ...style },
    textAnim: { ...DEFAULT_TEXT_ANIM },
  };
  clip.transform.y = y;
  return clip;
}

export function newShapeClip(trackId: string, start: Us, shape: ShapeClip["shape"], fill: string): ShapeClip {
  const thin = shape === "line";
  const wide = shape === "arrow" || shape === "double-arrow";
  const frame = shape === "frame" || shape === "frame-rounded";
  return {
    ...baseClip(trackId, start, DEFAULT_STILL),
    type: "shape",
    shape,
    width: thin ? 0.4 : wide ? 0.3 : frame ? 0.9 : 0.25,
    height: thin ? 0.01 : wide ? 0.12 : frame ? 0.9 : 0.25,
    fill,
    stroke: fill,
    strokeWidth: frame ? 16 : 0,
  };
}

export function newElementClip(trackId: string, start: Us, element: ElementClip["element"]): ElementClip {
  const clip: ElementClip = { ...baseClip(trackId, start, DEFAULT_STILL), type: "element", element, size: 0.2 };
  if (element.kind === "progress") {
    clip.size = element.style === "ring" ? 0.18 : 0.012;
    if (element.style !== "ring") clip.transform.y = 0.985;
  }
  if (element.kind === "countdown") clip.size = 0.3;
  return clip;
}

export function newAdjustmentClip(trackId: string, start: Us, region: AdjustmentClip["region"]["shape"] = "full"): AdjustmentClip {
  return {
    ...baseClip(trackId, start, DEFAULT_STILL),
    type: "adjustment",
    adjust: { ...DEFAULT_ADJUST },
    filter: "none",
    filterAmount: 1,
    region: { shape: region, w: region === "full" ? 1 : 0.3, h: region === "full" ? 1 : 0.3, feather: region === "full" ? 0 : 0.15 },
  };
}

/** Put a new overlay clip (text, shape, element, adjustment) at `start` on the top-most visual track with room. */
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
  const usedSource = clip.in + sourceOffset(clip, clip.duration);
  return Math.max(0, (media.duration - usedSource) / clip.speed);
}

/** How far the clip's start may move left (µs on the timeline). Infinity for stills. */
export function maxStartExtension(p: Project, clip: Clip): Us {
  if (clip.type !== "media") return Infinity;
  const media = getMedia(p, clip.mediaId);
  if (!media || media.kind === "image") return Infinity;
  return clip.in / clip.speed;
}

/** Move the clip's left edge to `newStart` (trim in). Keeps the right edge. */
export function trimStart(p: Project, id: string, newStart: Us) {
  const c = getClip(p, id);
  if (!c) return;
  const end = clipEnd(c);
  let start = Math.max(0, Math.min(newStart, end - MIN_CLIP));
  start = Math.max(start, Math.ceil(c.start - maxStartExtension(p, c)));
  // Don't overlap the clip before it on the track.
  let prevEnd = 0;
  for (const o of p.clips) if (o.trackId === c.trackId && o.id !== c.id && clipEnd(o) <= c.start + 1) prevEnd = Math.max(prevEnd, clipEnd(o));
  start = Math.max(start, prevEnd);
  const delta = start - c.start;
  if (!delta) return;
  if (c.type === "media") c.in = Math.max(0, c.in + delta * c.speed);
  c.duration = end - start;
  c.start = start;
  shiftKeyframes(c, -delta);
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
  const right = cloneClip(c);
  const local = t - c.start;
  right.id = uid("c_");
  right.start = t;
  right.duration = clipEnd(c) - t;
  right.transitionIn = null;
  const keys = splitKeyframes(c.keyframes, local, right.duration);
  c.keyframes = keys.left;
  right.keyframes = keys.right;
  if (right.type === "media" && c.type === "media") {
    const leftSource = sourceOffset(c, local);
    const totalSource = sourceOffset(c, c.duration);
    right.in = c.in + leftSource;
    if (c.speedCurve) {
      const u = local / c.duration;
      right.speedCurve = sliceCurve(c.speedCurve, u, 1);
      c.speedCurve = sliceCurve(c.speedCurve, 0, u);
      // Each part's mean speed keeps its source range exact.
      right.speed = (totalSource - leftSource) / right.duration;
      c.speed = leftSource / local;
    }
    right.fadeIn = 0;
    c.fadeOut = 0;
  }
  if (right.type === "caption" && c.type === "caption" && c.words?.length) {
    right.words = c.words.filter((w) => w.end > local).map((w) => ({ ...w, start: Math.max(0, w.start - local), end: w.end - local }));
    c.words = c.words.filter((w) => w.start < local).map((w) => ({ ...w, end: Math.min(w.end, local) }));
  }
  // Entry animation stays on the left part, exit animation moves to the right part.
  right.animation = { ...right.animation, in: "none" };
  c.animation = { ...c.animation, out: "none" };
  c.duration = local;
  p.clips.push(right);
  return right;
}

/** Split the given clips (or every clip under the playhead when none are given) at `t`. Locked tracks are skipped. */
export function splitAt(p: Project, t: Us, ids?: string[]) {
  const targets = (ids && ids.length ? ids : p.clips.filter((c) => c.start < t && clipEnd(c) > t).map((c) => c.id)).filter((id) => {
    const c = getClip(p, id);
    return c && !isLocked(p, c.trackId);
  });
  const created: string[] = [];
  for (const id of targets) {
    const r = splitClip(p, id, t);
    if (r) created.push(r.id);
  }
  return created;
}

/** Delete clips. With `ripple`, later clips on the same tracks move left to close the gap. */
export function deleteClips(p: Project, ids: string[], ripple = false) {
  const set = new Set(ids.filter((id) => {
    const c = getClip(p, id);
    return c && !isLocked(p, c.trackId);
  }));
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
  if (isLocked(p, trackId)) return;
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

/** The clip right after `c` on its track that has a transition in, when they touch. */
export function nextTouching(p: Project, c: Clip): Clip | undefined {
  return p.clips.find((o) => o.trackId === c.trackId && o.id !== c.id && Math.abs(o.start - clipEnd(c)) <= 17_000 && o.transitionIn);
}

/** The clip right after `c` on its track, when they touch. */
export function nextAdjacent(p: Project, c: Clip): Clip | undefined {
  return p.clips.find((o) => o.trackId === c.trackId && o.id !== c.id && Math.abs(o.start - clipEnd(c)) <= 17_000);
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
 * `origin` is the earliest start of the copied group. Groups stay groups (with a new id).
 */
export function pasteClips(p: Project, clips: Clip[], at: Us, origin = Math.min(...clips.map((c) => c.start))) {
  const created: string[] = [];
  const groupIds = new Map<string, string>();
  for (const src of clips) {
    const copy = cloneClip(src);
    copy.id = uid("c_");
    copy.start = Math.max(0, at + (src.start - origin));
    copy.transitionIn = null;
    if (src.groupId) {
      if (!groupIds.has(src.groupId)) groupIds.set(src.groupId, uid("g_"));
      copy.groupId = groupIds.get(src.groupId)!;
    }
    const srcTrack = getTrack(p, src.trackId);
    const kind: TrackKind = srcTrack?.kind ?? "visual";
    const track = srcTrack && !srcTrack.locked && isFree(p, srcTrack.id, copy.start, copy.duration) ? srcTrack : findTrackWithRoom(p, kind, copy.start, copy.duration, false);
    copy.trackId = track.id;
    p.clips.push(copy);
    created.push(copy.id);
  }
  return created;
}

/** Move a clip to a new start (and optionally track). Returns false and changes nothing when it would overlap. */
export function moveClip(p: Project, id: string, start: Us, trackId?: string) {
  const c = getClip(p, id);
  if (!c || isLocked(p, c.trackId)) return false;
  const target = trackId ? getTrack(p, trackId) : getTrack(p, c.trackId);
  const media = c.type === "media" ? getMedia(p, c.mediaId) : undefined;
  if (!target || target.locked || target.kind !== trackKindFor(c, media)) return false;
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
  if (!clips.length || clips.some((c) => isLocked(p, c.trackId))) return false;
  const minStart = Math.min(...clips.map((c) => c.start));
  const d = Math.max(delta, -minStart);
  const plan: { c: Clip; start: Us; trackId: string }[] = [];
  for (const c of clips) {
    let trackId = c.trackId;
    if (trackShift) {
      const idx = p.tracks.findIndex((t) => t.id === c.trackId);
      const t = p.tracks[idx + trackShift];
      if (!t || t.kind !== p.tracks[idx]!.kind || t.locked) return false;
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
  const audio = cloneClip(c);
  audio.id = uid("c_");
  audio.transitionIn = null;
  audio.effects = [];
  audio.mask = null;
  audio.groupId = null;
  const track = findTrackWithRoom(p, "audio", c.start, c.duration);
  audio.trackId = track.id;
  p.clips.push(audio);
  c.audioMuted = true;
  return audio;
}

/** Remove empty tracks but keep at least one visual and one audio track. Caption tracks stay until removed. */
export function pruneTracks(p: Project) {
  const used = new Set(p.clips.map((c) => c.trackId));
  for (const kind of ["visual", "audio"] as const) {
    const ofKind = p.tracks.filter((t) => t.kind === kind);
    let keep = ofKind.filter((t) => used.has(t.id)).length;
    for (const t of kind === "visual" ? ofKind : [...ofKind].reverse()) {
      if (used.has(t.id) || t.locked) continue;
      if (keep === 0) {
        keep = 1;
        continue;
      }
      p.tracks = p.tracks.filter((x) => x.id !== t.id);
    }
  }
}

/** Times worth snapping to: clip edges, markers, the playhead and 0. */
export function snapPoints(p: Project, exclude: Set<string>, playhead: Us) {
  const pts = [0, playhead];
  for (const c of p.clips) {
    if (exclude.has(c.id)) continue;
    pts.push(c.start, clipEnd(c));
  }
  for (const m of p.markers ?? []) pts.push(m.t);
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

// Advanced trims ------------------------------------------------------------------------------------

/** Shift every clip on a track that starts at or after `from` by `delta`. */
function shiftTrackAfter(p: Project, trackId: string, from: Us, delta: Us, except?: string) {
  for (const c of p.clips) if (c.trackId === trackId && c.id !== except && c.start >= from - 1) c.start = Math.max(0, c.start + delta);
}

/** Ripple trim the end: the clip gets longer or shorter and everything after it on the track moves with it. */
export function rippleTrimEnd(p: Project, id: string, newEnd: Us) {
  const c = getClip(p, id);
  if (!c || isLocked(p, c.trackId)) return;
  const oldEnd = clipEnd(c);
  let end = Math.max(newEnd, c.start + MIN_CLIP);
  end = Math.min(end, oldEnd + maxEndExtension(p, c));
  const delta = end - oldEnd;
  if (!delta) return;
  shiftTrackAfter(p, c.trackId, oldEnd, delta, c.id);
  c.duration += delta;
}

/** Ripple trim the start: the clip keeps its position, shows more or less of its beginning, later clips move. */
export function rippleTrimStart(p: Project, id: string, newStart: Us) {
  const c = getClip(p, id);
  if (!c || isLocked(p, c.trackId)) return;
  const oldEnd = clipEnd(c);
  // How much is removed from the start (negative: revealed).
  let cut = newStart - c.start;
  cut = Math.min(cut, c.duration - MIN_CLIP);
  cut = Math.max(cut, -maxStartExtension(p, c));
  if (!cut) return;
  if (c.type === "media") c.in = Math.max(0, c.in + cut * c.speed);
  c.duration -= cut;
  shiftKeyframes(c, -cut);
  shiftTrackAfter(p, c.trackId, oldEnd, -cut, c.id);
}

/** Roll edit: move the cut between `id` and the clip right after it. Both keep their outer edges. */
export function rollEdit(p: Project, id: string, newCut: Us) {
  const a = getClip(p, id);
  if (!a || isLocked(p, a.trackId)) return;
  const b = nextAdjacent(p, a);
  if (!b) return;
  let d = newCut - clipEnd(a);
  d = Math.min(d, maxEndExtension(p, a), b.duration - MIN_CLIP);
  d = Math.max(d, -(a.duration - MIN_CLIP), -maxStartExtension(p, b));
  if (!d) return;
  a.duration += d;
  b.start += d;
  b.duration -= d;
  if (b.type === "media") b.in = Math.max(0, b.in + d * b.speed);
  shiftKeyframes(b, -d);
}

/** Slip: show a different part of the source in the same place and length. */
export function slipClip(p: Project, id: string, deltaSource: Us) {
  const c = getClip(p, id);
  if (!c || c.type !== "media" || isLocked(p, c.trackId)) return;
  const media = getMedia(p, c.mediaId);
  if (!media || media.kind === "image") return;
  const used = sourceOffset(c, c.duration);
  c.in = Math.round(Math.min(Math.max(0, c.in + deltaSource), Math.max(0, media.duration - used)));
}

/** Slide: move a clip between its neighbours; the clip before gets longer or shorter, the clip after too. */
export function slideClip(p: Project, id: string, delta: Us) {
  const c = getClip(p, id);
  if (!c || isLocked(p, c.trackId)) return;
  const prev = previousTouching(p, c);
  const next = nextAdjacent(p, c);
  const others = trackClips(p, c.trackId).filter((o) => o.id !== c.id);
  const prevEnd = others.filter((o) => clipEnd(o) <= c.start + 1).reduce((e, o) => Math.max(e, clipEnd(o)), 0);
  const nextStart = others.filter((o) => o.start >= clipEnd(c) - 1).reduce((s, o) => Math.min(s, o.start), Infinity);
  let d = delta;
  // Left: the clip before shrinks (touching) or the gap closes.
  d = Math.max(d, prev ? -(prev.duration - MIN_CLIP) : -(c.start - prevEnd));
  if (next) d = Math.max(d, -maxStartExtension(p, next));
  // Right: the clip after shrinks (touching) or the gap closes.
  d = Math.min(d, next ? next.duration - MIN_CLIP : nextStart - clipEnd(c));
  if (prev) d = Math.min(d, maxEndExtension(p, prev));
  if (!d) return;
  if (prev) prev.duration += d;
  c.start += d;
  if (next) {
    next.start += d;
    next.duration -= d;
    if (next.type === "media") next.in = Math.max(0, next.in + d * next.speed);
    shiftKeyframes(next, -d);
  }
}

/** Ids of clips that start at or after `t` (optionally on one track), skipping locked tracks. */
export function clipsAfter(p: Project, t: Us, trackId?: string) {
  return p.clips.filter((c) => c.start >= t - 1 && (!trackId || c.trackId === trackId) && !isLocked(p, c.trackId)).map((c) => c.id);
}

// Markers ---------------------------------------------------------------------------------------------

export function addMarker(p: Project, t: Us, label = "", color = "orange") {
  const hit = p.markers.find((m) => Math.abs(m.t - t) < 20_000);
  if (hit) return hit;
  const m = { id: uid("k_"), t: Math.max(0, Math.round(t)), label, color };
  p.markers.push(m);
  p.markers.sort((a, b) => a.t - b.t);
  return m;
}

export function removeMarker(p: Project, id: string) {
  p.markers = p.markers.filter((m) => m.id !== id);
}

/** The marker time after (dir 1) or before (dir -1) `t`, or null. */
export function adjacentMarker(p: Project, t: Us, dir: 1 | -1): Us | null {
  const list = p.markers.map((m) => m.t).sort((a, b) => a - b);
  if (dir > 0) return list.find((x) => x > t + 1000) ?? null;
  return [...list].reverse().find((x) => x < t - 1000) ?? null;
}

// Groups ----------------------------------------------------------------------------------------------

export function groupClips(p: Project, ids: string[]) {
  if (ids.length < 2) return null;
  const g = uid("g_");
  for (const c of p.clips) if (ids.includes(c.id)) c.groupId = g;
  return g;
}

export function ungroupClips(p: Project, ids: string[]) {
  const groups = new Set(p.clips.filter((c) => ids.includes(c.id) && c.groupId).map((c) => c.groupId));
  for (const c of p.clips) if (c.groupId && groups.has(c.groupId)) c.groupId = null;
}

/** The ids plus every clip that shares a group with one of them. */
export function withGroups(p: Project, ids: string[]) {
  const groups = new Set(p.clips.filter((c) => ids.includes(c.id) && c.groupId).map((c) => c.groupId));
  if (!groups.size) return ids;
  return [...new Set([...ids, ...p.clips.filter((c) => c.groupId && groups.has(c.groupId)).map((c) => c.id)])];
}

// Replace, loop, freeze, layouts -----------------------------------------------------------------------

/** Swap the media under a clip and keep its edits (position, effects, length when the new file is long enough). */
export function replaceMedia(p: Project, id: string, media: MediaItem) {
  const c = getClip(p, id);
  if (!c || c.type !== "media" || isLocked(p, c.trackId)) return false;
  const old = getMedia(p, c.mediaId);
  const wasAudio = old?.kind === "audio";
  if ((media.kind === "audio") !== wasAudio) return false;
  c.mediaId = media.id;
  c.reversed = null;
  c.cutout = null;
  if (media.kind === "image") {
    c.in = 0;
    c.speedCurve = null;
    return true;
  }
  const need = sourceOffset(c, c.duration);
  if (need > media.duration) {
    c.in = 0;
    c.speedCurve = null;
    c.duration = Math.max(MIN_CLIP, Math.floor(media.duration / c.speed));
  } else c.in = Math.min(c.in, media.duration - need);
  return true;
}

/** Repeat a clip `times` times in a row. Later clips on the track move right to make room. Returns the new ids. */
export function loopClip(p: Project, id: string, times: number) {
  const c = getClip(p, id);
  if (!c || times < 2 || isLocked(p, c.trackId)) return [];
  const n = Math.min(50, Math.floor(times));
  const extra = c.duration * (n - 1);
  const end = clipEnd(c);
  shiftTrackAfter(p, c.trackId, end, extra, c.id);
  const created: string[] = [];
  for (let i = 1; i < n; i++) {
    const copy = cloneClip(c);
    copy.id = uid("c_");
    copy.start = c.start + c.duration * i;
    copy.transitionIn = null;
    p.clips.push(copy);
    created.push(copy.id);
  }
  return created;
}

/**
 * Freeze frame: split the clip at `t`, push everything after it on the track right by `duration`, and put a still
 * image (`still`, the frame grabbed at `t`) in the gap with the clip's look (position, crop, colour, effects).
 */
export function insertFreeze(p: Project, id: string, t: Us, still: MediaItem, duration: Us) {
  const c = getClip(p, id);
  if (!c || c.type !== "media" || isLocked(p, c.trackId) || t < c.start || t > clipEnd(c)) return null;
  if (t > c.start + MIN_CLIP / 2 && t < clipEnd(c) - MIN_CLIP / 2) splitClip(p, id, t);
  shiftTrackAfter(p, c.trackId, t, duration);
  const img = newMediaClip(still, c.trackId, t);
  img.duration = Math.max(MIN_CLIP, duration);
  img.transform = { ...c.transform };
  img.fit = c.fit;
  img.crop = { left: 0, top: 0, right: 0, bottom: 0 };
  img.adjust = { ...c.adjust };
  img.filter = c.filter;
  img.filterAmount = c.filterAmount;
  img.lut = c.lut ? { ...c.lut } : null;
  img.effects = c.effects.map((e) => ({ ...e, id: uid("e_") }));
  img.mask = c.mask ? { ...c.mask } : null;
  img.blend = c.blend;
  img.chroma = c.chroma ? { ...c.chroma } : null;
  // The still was grabbed after crop / flip / rotate, so those stay at their defaults.
  p.clips.push(img);
  return img;
}

/** Display size of a media item as the clip shows it (quarter turns swap width and height). */
function displaySize(m: MediaItem, rotate90: number) {
  const w = m.width || 16;
  const h = m.height || 9;
  return rotate90 % 180 === 0 ? { w, h } : { w: h, h: w };
}

/**
 * Picture-in-picture / split screen: place up to N clips (bottom track first) into the panes of a layout. Each clip
 * is cropped to the pane's shape and scaled to fill it.
 */
export function applyLayout(p: Project, ids: string[], layoutId: string) {
  const panes = LAYOUTS[layoutId];
  if (!panes) return 0;
  const order = (c: Clip) => -p.tracks.findIndex((t) => t.id === c.trackId);
  const clips = p.clips.filter((c): c is MediaClip => ids.includes(c.id) && c.type === "media").sort((a, b) => order(a) - order(b) || a.start - b.start);
  let placed = 0;
  clips.slice(0, panes.length).forEach((c, i) => {
    if (fitClipToPane(p, c, panes[i]!)) placed++;
  });
  return placed;
}

/** Crop a clip to a pane's shape and scale it to fill the pane (fractions of the canvas). */
export function fitClipToPane(p: Project, c: MediaClip, pane: { x: number; y: number; w: number; h: number }) {
  const media = getMedia(p, c.mediaId);
  if (!media || media.kind === "audio") return false;
  const W = p.settings.width;
  const H = p.settings.height;
  const { w, h } = displaySize(media, c.rotate90);
  const pa = (pane.w * W) / (pane.h * H);
  const ma = w / h;
  const crop = { left: 0, top: 0, right: 0, bottom: 0 };
  if (ma > pa) crop.left = crop.right = (1 - pa / ma) / 2;
  else crop.top = crop.bottom = (1 - ma / pa) / 2;
  const cw = w * (1 - crop.left - crop.right);
  const ch = h * (1 - crop.top - crop.bottom);
  const k = Math.min(W / cw, H / ch);
  c.crop = crop;
  c.fit = "fit";
  c.transform.scale = (pane.w * W) / (cw * k);
  c.transform.x = pane.x + pane.w / 2;
  c.transform.y = pane.y + pane.h / 2;
  c.transform.rotation = 0;
  delete c.keyframes.x;
  delete c.keyframes.y;
  delete c.keyframes.scale;
  return true;
}

/** Webcam bubble: a round picture-in-picture in the bottom-right corner. */
export function makeBubble(p: Project, id: string) {
  const c = getClip(p, id);
  if (!c || c.type !== "media") return false;
  const W = p.settings.width;
  const H = p.settings.height;
  const size = 0.3 * Math.min(W, H);
  const margin = 0.03 * Math.min(W, H);
  const pane = { x: (W - size - margin) / W, y: (H - size - margin) / H, w: size / W, h: size / H };
  if (!fitClipToPane(p, c, pane)) return false;
  c.mask = { shape: "ellipse", x: 0.5, y: 0.5, w: 1, h: 1, rotation: 0, feather: 0.01, invert: false };
  return true;
}

/** Slideshow: every image on the main track gets the same length, alternating slow zooms and a dissolve between. */
export function makeSlideshow(p: Project, seconds = 3) {
  const main = mainTrack(p);
  let t = 0;
  let i = 0;
  for (const c of trackClips(p, main.id)) {
    c.start = t;
    if (c.type === "media" && getMedia(p, c.mediaId)?.kind === "image") {
      c.duration = Math.round(seconds * SECOND);
      c.animation = { ...c.animation, loop: i % 2 === 0 ? "ken-burns-in" : "ken-burns-out" };
      c.fit = "fill";
      i++;
    }
    if (t > 0) c.transitionIn = { type: "dissolve", duration: Math.min(600_000, c.duration / 2), direction: "left" };
    t = clipEnd(c);
  }
  return i;
}
