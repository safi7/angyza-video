/** Clip loudness over time: volume × fade in × fade out. Shared by preview and export. Relative imports only. */
import { clipEnd, getMedia, getTrack } from "../timeline.ts";
import type { MediaClip, Project, Us } from "../types.ts";

export function gainAt(clip: MediaClip, t: Us): number {
  const local = t - clip.start;
  const remaining = clipEnd(clip) - t;
  let g = clip.volume;
  if (clip.fadeIn > 0) g *= Math.min(1, Math.max(0, local / clip.fadeIn));
  if (clip.fadeOut > 0) g *= Math.min(1, Math.max(0, remaining / clip.fadeOut));
  return g;
}

/** Media clips that make sound: audio clips, and video clips with sound that is not muted or detached. */
export function audibleClips(p: Project): MediaClip[] {
  const out: MediaClip[] = [];
  for (const c of p.clips) {
    if (c.type !== "media" || c.audioMuted || c.volume <= 0) continue;
    const track = getTrack(p, c.trackId);
    if (!track || track.muted || (track.kind === "visual" && track.hidden)) continue;
    const media = getMedia(p, c.mediaId);
    if (!media || !media.hasAudio || media.kind === "image") continue;
    out.push(c);
  }
  return out;
}
