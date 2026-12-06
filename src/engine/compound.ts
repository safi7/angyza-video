/**
 * Compound clips: several clips packed into one. The inner clips live in a "sequence" media item (no file), and a
 * normal media clip plays it, so trim, move, position, effects, colour, fades and volume work as for any clip.
 * Break apart puts the inner clips back on the timeline. Pure functions; relative imports for Node.
 */
import { sourceOffset } from "./speed.ts";
import { addTrack, getMedia, getTrack, newMediaClip, snapshot, uid } from "./timeline.ts";
import type { Clip, MediaClip, MediaItem, Project, Track } from "./types.ts";

export const isCompound = (p: Project, c: Clip) => c.type === "media" && getMedia(p, c.mediaId)?.kind === "sequence";

/** The project as seen inside a compound clip (same media, settings and fonts; its own tracks and clips). */
export function innerProject(p: Project, media: MediaItem): Project {
  const seq = media.sequence ?? { tracks: [], clips: [] };
  return { ...p, tracks: seq.tracks, clips: seq.clips };
}

/**
 * Pack clips into one compound clip on the top-most of their tracks, at the earliest start. Caption clips stay out.
 * Returns the new clip's id, or null when nothing could be packed.
 */
export function makeCompound(p: Project, ids: string[], name: string): string | null {
  const picked = p.clips.filter((c) => ids.includes(c.id) && c.type !== "caption" && !getTrack(p, c.trackId)?.locked);
  if (!picked.length) return null;
  const start = Math.min(...picked.map((c) => c.start));
  const end = Math.max(...picked.map((c) => c.start + c.duration));
  // Keep the tracks' order (top first) inside.
  const trackIds = p.tracks.filter((t) => picked.some((c) => c.trackId === t.id)).map((t) => t.id);
  const tracks: Track[] = trackIds.map((id) => snapshot(getTrack(p, id)!));
  for (const t of tracks) {
    t.solo = false;
    t.muted = false;
    t.hidden = false;
    t.locked = false;
  }
  const clips: Clip[] = picked.map((c) => ({ ...snapshot(c), start: c.start - start, groupId: null }));
  const visual = picked.some((c) => !(c.type === "media" && getMedia(p, c.mediaId)?.kind === "audio") && getTrack(p, c.trackId)?.kind === "visual");
  const media: MediaItem = {
    id: uid("m_"),
    kind: "sequence",
    name,
    mime: "application/x-angcut-sequence",
    size: 0,
    duration: end - start,
    width: p.settings.width,
    height: p.settings.height,
    rotation: 0,
    hasVideo: visual,
    hasAudio: picked.some((c) => c.type === "media" && getMedia(p, c.mediaId)?.hasAudio && !c.audioMuted),
    storeKey: "",
    addedAt: Date.now(),
    sequence: { tracks, clips },
  };
  p.media.push(media);
  p.clips = p.clips.filter((c) => !picked.includes(c));
  // Visual contents go on the top-most visual track that held a clip; audio-only contents on an audio track.
  const target = visual ? p.tracks.find((t) => trackIds.includes(t.id) && t.kind === "visual") : p.tracks.find((t) => trackIds.includes(t.id) && t.kind === "audio");
  const track = target ?? addTrack(p, visual ? "visual" : "audio");
  const clip = newMediaClip(media, track.id, start);
  clip.duration = end - start;
  clip.fit = "fit";
  p.clips.push(clip);
  return clip.id;
}

/**
 * Put a compound clip's inner clips back on the timeline where they play now (the part trimmed off is dropped).
 * Inner tracks map to the timeline's tracks of the same kind from the clip's track down, adding tracks as needed.
 * Returns the ids of the clips put back.
 */
export function breakApart(p: Project, clipId: string): string[] {
  const clip = p.clips.find((c) => c.id === clipId);
  if (!clip || clip.type !== "media") return [];
  const media = getMedia(p, clip.mediaId);
  if (!media?.sequence) return [];
  const shift = clip.start - clip.in;
  const end = clip.start + clip.duration;
  const used = new Map<string, Track>();
  const trackFor = (inner: Track): Track => {
    const hit = used.get(inner.id);
    if (hit) return hit;
    const taken = new Set(used.values());
    const sameKind = p.tracks.filter((t) => t.kind === inner.kind && !t.locked && !taken.has(t));
    // Start from the compound clip's own track, then the ones below it.
    const from = p.tracks.findIndex((t) => t.id === clip.trackId);
    const pick = sameKind.find((t) => p.tracks.indexOf(t) >= from) ?? addTrack(p, inner.kind);
    used.set(inner.id, pick);
    return pick;
  };
  const out: Clip[] = [];
  p.clips = p.clips.filter((c) => c.id !== clipId);
  for (const inner of media.sequence.tracks) {
    for (const c of media.sequence.clips.filter((x) => x.trackId === inner.id)) {
      let s = c.start + shift;
      let e = s + c.duration;
      if (e <= clip.start || s >= end) continue;
      const copy = { ...snapshot(c), id: uid("c_") } as Clip;
      if (s < clip.start) {
        const cut = clip.start - s;
        if (copy.type === "media") copy.in += sourceOffset(copy, cut);
        for (const k in copy.keyframes) copy.keyframes[k] = copy.keyframes[k]!.map((x) => ({ ...x, t: x.t - cut })).filter((x) => x.t >= 0);
        s = clip.start;
      }
      if (e > end) e = end;
      copy.start = s;
      copy.duration = e - s;
      copy.trackId = trackFor(inner).id;
      out.push(copy);
    }
  }
  p.clips.push(...out);
  // The sequence item stays if another clip still plays it (a duplicate), else it goes.
  if (!p.clips.some((c) => c.type === "media" && c.mediaId === media.id)) p.media = p.media.filter((m) => m.id !== media.id);
  return out.map((c) => c.id);
}

/**
 * The sound clips inside a compound clip, as clips on the outer timeline (shifted, trimmed to the clip, volume
 * multiplied). Ids are "<outer>~<inner>" so each copy of a compound clip has its own.
 */
export function compoundAudio(clip: MediaClip, inner: MediaClip[]): MediaClip[] {
  const shift = clip.start - clip.in;
  const end = clip.start + clip.duration;
  const out: MediaClip[] = [];
  for (const c of inner) {
    let s = c.start + shift;
    let e = s + c.duration;
    if (e <= clip.start || s >= end) continue;
    const copy: MediaClip = { ...c, id: `${clip.id}~${c.id}`, volume: c.volume * clip.volume, keyframes: { ...c.keyframes } };
    if (s < clip.start) {
      const cut = clip.start - s;
      copy.in = c.in + sourceOffset(c, cut);
      for (const k in copy.keyframes) copy.keyframes[k] = copy.keyframes[k]!.map((x) => ({ ...x, t: x.t - cut })).filter((x) => x.t >= 0);
      copy.fadeIn = 0;
      s = clip.start;
    }
    if (e > end) {
      e = end;
      copy.fadeOut = 0;
    }
    copy.start = s;
    copy.duration = e - s;
    out.push(copy);
  }
  return out;
}
