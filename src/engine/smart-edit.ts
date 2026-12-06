/**
 * Timeline edits made by the smart tools: remove parts of a clip (pauses), split at times (scene changes) and line
 * cuts up with beats. Pure operations on a project draft, like timeline.ts. Times in µs.
 * Relative imports only: Node tests import this folder directly.
 */
import { localForSource } from "./speed.ts";
import { clipEnd, getClip, getMedia, isLocked, MIN_CLIP, previousTouching, splitClip, trackClips } from "./timeline.ts";
import type { Clip, Keyframe, MediaClip, Project, Us } from "./types.ts";

export type UsSpan = { start: Us; end: Us };

/** Source spans (µs of the file) → timeline spans inside the clip, merged, clamped and snapped to its edges. */
export function sourceSpansOnTimeline(c: MediaClip, spans: UsSpan[]): UsSpan[] {
  const out: UsSpan[] = [];
  for (const s of spans) {
    let a = c.start + Math.round(localForSource(c, s.start - c.in));
    let b = c.start + Math.round(localForSource(c, s.end - c.in));
    a = Math.max(c.start, a);
    b = Math.min(clipEnd(c), b);
    // Too close to an edge to leave a usable piece: take it to the edge.
    if (a - c.start < MIN_CLIP) a = c.start;
    if (clipEnd(c) - b < MIN_CLIP) b = clipEnd(c);
    if (b - a < MIN_CLIP) continue;
    const last = out[out.length - 1];
    if (last && a - last.end < MIN_CLIP) last.end = Math.max(last.end, b);
    else out.push({ start: a, end: b });
  }
  return out;
}

/**
 * Cut the timeline spans out of one clip and close the gaps. Everything later in the project (other tracks and
 * markers too) moves left with it, so music, titles and captions stay in sync. Clips on other tracks that span a
 * removed part stay where they are. Never removes the whole clip. Returns the time removed (µs).
 */
export function removeSpans(p: Project, clipId: string, spans: UsSpan[]): Us {
  const clip = getClip(p, clipId);
  if (!clip || isLocked(p, clip.trackId)) return 0;
  const list = [...spans].sort((x, y) => y.start - x.start);
  const total = list.reduce((n, s) => n + s.end - s.start, 0);
  if (list.length === 0 || total >= clip.duration - MIN_CLIP / 2) return 0;
  let removed = 0;
  const current: Clip = clip;
  // Right to left, so earlier times don't move while we work.
  for (const s of list) {
    // `current` is the piece that holds this span (the left part after each split).
    if (s.end < clipEnd(current)) splitClip(p, current.id, s.end);
    let piece: Clip = current;
    if (s.start > current.start) {
      const right = splitClip(p, current.id, s.start);
      if (!right) continue;
      piece = right;
    }
    const cut = piece.duration;
    p.clips = p.clips.filter((c) => c.id !== piece.id);
    shiftAfter(p, clip.trackId, s.start, s.start + cut);
    removed += cut;
  }
  for (const c of p.clips) if (c.transitionIn && !previousTouching(p, c)) c.transitionIn = null;
  return removed;
}

/**
 * Close the gap [a, b). On `trackId` everything after it moves left. On other unlocked tracks clips after it move
 * left too; a clip that starts inside the gap moves to its start; clips never end up overlapping.
 */
function shiftAfter(p: Project, trackId: string, a: Us, b: Us) {
  const d = b - a;
  for (const track of p.tracks) {
    if (track.id !== trackId && track.locked) continue;
    let prevEnd = -Infinity;
    for (const c of trackClips(p, track.id)) {
      let start = c.start >= b - 1 ? c.start - d : c.start > a ? a : c.start;
      if (start < prevEnd) start = Math.min(c.start, prevEnd);
      c.start = start;
      prevEnd = clipEnd(c);
    }
  }
  for (const m of p.markers) {
    if (m.t >= b) m.t -= d;
    else if (m.t > a) m.t = a;
  }
}

/** Split one clip at several timeline times. Returns the ids of the new pieces. */
export function splitAtTimes(p: Project, clipId: string, times: Us[]): string[] {
  const clip = getClip(p, clipId);
  if (!clip || isLocked(p, clip.trackId)) return [];
  const created: string[] = [];
  // Right to left: the original keeps the left part each time.
  for (const t of [...times].sort((a, b) => b - a)) {
    const r = splitClip(p, clipId, t);
    if (r) created.push(r.id);
  }
  return created;
}

/** Longest a clip can be at its current speed (source left after its in-point). Infinity for stills and titles. */
export function maxLength(p: Project, c: Clip): Us {
  if (c.type !== "media") return Infinity;
  const media = getMedia(p, c.mediaId);
  if (!media || media.kind === "image") return Infinity;
  // Speed curves stretch with the clip; only let those get shorter.
  if (c.speedCurve) return c.duration;
  return Math.floor((media.duration - c.in) / c.speed);
}

/**
 * Line up a track's clips with the beat: each clip runs for `every` beats, so every cut lands on a beat. Clips
 * keep their order and start where the first one starts. A video too short for its beats ends on an earlier beat
 * (at least one); a video shorter than one beat keeps its length. Returns the number of clips changed.
 */
export function cutToBeat(p: Project, trackId: string, beats: Us[], every = 1): number {
  if (isLocked(p, trackId)) return 0;
  const clips = trackClips(p, trackId);
  const first = clips[0];
  if (!first || beats.length < 2) return 0;
  const sorted = [...beats].sort((a, b) => a - b);
  const step = Math.max(1, Math.round(every));
  let cursor = first.start;
  let changed = 0;
  for (const c of clips) {
    // Next beat index after the cursor (at least MIN_CLIP later).
    const k = sorted.findIndex((b) => b >= cursor + MIN_CLIP);
    const before = { start: c.start, duration: c.duration };
    c.start = cursor;
    if (k < 0) {
      // Past the last beat: keep the length.
      cursor = clipEnd(c);
    } else {
      const max = maxLength(p, c);
      // `every` beats if the source is long enough, else fewer (at least one), else its own length.
      let end = cursor + Math.min(max, c.duration);
      for (let j = Math.min(sorted.length - 1, k + step - 1); j >= k; j--) {
        if (sorted[j]! - cursor <= max) {
          end = sorted[j]!;
          break;
        }
      }
      c.duration = Math.max(MIN_CLIP, end - cursor);
      cursor = end;
    }
    if (c.transitionIn) c.transitionIn.duration = Math.min(c.transitionIn.duration, c.duration);
    if (c.type === "media") {
      c.fadeIn = Math.min(c.fadeIn, c.duration / 2);
      c.fadeOut = Math.min(c.fadeOut, c.duration / 2);
    }
    if (before.start !== c.start || before.duration !== c.duration) changed++;
  }
  for (const c of p.clips) if (c.transitionIn && !previousTouching(p, c)) c.transitionIn = null;
  return changed;
}

/** Source times (seconds) → timeline times (µs) that fall inside the clip. */
export function sourceTimesOnTimeline(c: MediaClip, seconds: number[]): Us[] {
  const out: Us[] = [];
  for (const s of seconds) {
    const t = c.start + Math.round(localForSource(c, s * 1_000_000 - c.in));
    if (t >= c.start && t <= clipEnd(c)) out.push(t);
  }
  return out;
}

/** Timeline spans minus other spans (both sorted or not); pieces shorter than `min` are dropped. */
export function subtractSpans(from: UsSpan[], minus: UsSpan[], min = 0): UsSpan[] {
  const cut = [...minus].sort((a, b) => a.start - b.start);
  const out: UsSpan[] = [];
  for (const f of from) {
    let pos = f.start;
    for (const m of cut) {
      if (m.end <= pos || m.start >= f.end) continue;
      if (m.start > pos) out.push({ start: pos, end: m.start });
      pos = Math.max(pos, m.end);
    }
    if (pos < f.end) out.push({ start: pos, end: f.end });
  }
  return out.filter((s) => s.end - s.start >= min);
}

/** Sort and merge spans that overlap or sit closer than `gap`. */
export function mergeSpans(spans: UsSpan[], gap = 0): UsSpan[] {
  const out: UsSpan[] = [];
  for (const s of [...spans].sort((a, b) => a.start - b.start)) {
    const last = out[out.length - 1];
    if (last && s.start - last.end <= gap) last.end = Math.max(last.end, s.end);
    else out.push({ ...s });
  }
  return out;
}

/**
 * Volume keyframes that lower a clip (music) while someone speaks: `level` × its volume during each speech span,
 * with `fade` ramps before and after. Spans closer than two fades plus 0.4 s merge, so the music doesn't pump up and
 * down between sentences. Keyframe times are clip-local.
 */
export function duckingKeys(clip: Clip, speech: UsSpan[], level: number, fade: Us = 300_000): Keyframe[] {
  const base = clip.type === "media" ? clip.volume : 1;
  const low = base * level;
  const end = clip.duration;
  const spans = mergeSpans(
    speech.map((s) => ({ start: s.start - clip.start, end: s.end - clip.start })).filter((s) => s.end > 0 && s.start < end),
    2 * fade + 400_000,
  );
  const keys: Keyframe[] = [];
  const add = (t: Us, v: number) => {
    const tt = Math.max(0, Math.min(end, Math.round(t)));
    const last = keys[keys.length - 1];
    if (last && tt <= last.t) {
      last.v = Math.min(last.v, v);
      return;
    }
    keys.push({ t: tt, v, ease: "linear" });
  };
  for (const s of spans) {
    if (s.start - fade > 0) add(s.start - fade, base);
    add(Math.max(0, s.start), low);
    add(Math.min(end, s.end), low);
    if (s.end + fade < end) add(s.end + fade, base);
  }
  return keys;
}
