/** Clip loudness over time: volume (keyframes too) × fade in × fade out × normalise. Shared by preview and export. Relative
imports only. */
import { compoundAudio, innerProject } from "../compound.ts";
import { valueOf } from "../keyframes.ts";
import { clipEnd, getMedia, getTrack } from "../timeline.ts";
import type { MediaClip, Project, Us } from "../types.ts";

/** The file a clip's sound plays from: the cleaned copy when noise reduction is on and the copy exists. */
export function audioMediaOf(p: Project, clip: MediaClip) {
  const id = clip.audioFx?.denoise?.mediaId;
  const clean = id ? getMedia(p, id) : undefined;
  return clean ?? getMedia(p, clip.mediaId);
}

export function gainAt(clip: MediaClip, t: Us): number {
  const local = t - clip.start;
  const remaining = clipEnd(clip) - t;
  let g = valueOf(clip, "volume", local) ?? clip.volume;
  if (clip.fadeIn > 0) g *= Math.min(1, Math.max(0, local / clip.fadeIn));
  if (clip.fadeOut > 0) g *= Math.min(1, Math.max(0, remaining / clip.fadeOut));
  if (clip.audioFx?.normalize) g *= 10 ** (clip.audioFx.normalize.gain / 20);
  return Math.max(0, g);
}

export function panAt(clip: MediaClip, t: Us): number {
  return valueOf(clip, "pan", t - clip.start) ?? clip.audioFx?.pan ?? 0;
}

/**
 * Media clips that make sound: audio clips, and video clips with sound that is not muted or detached.
 * When any track with sound is solo, only solo tracks play.
 */
export function audibleClips(p: Project): MediaClip[] {
  const out: MediaClip[] = [];
  const anySolo = p.tracks.some((t) => t.solo && t.kind !== "caption");
  for (const c of p.clips) {
    if (c.type !== "media" || c.audioMuted) continue;
    const volumeKeys = c.keyframes?.volume;
    if (c.volume <= 0 && !volumeKeys?.some((k) => k.v > 0)) continue;
    const track = getTrack(p, c.trackId);
    if (!track || track.muted || (track.kind === "visual" && track.hidden)) continue;
    if (anySolo && !track.solo) continue;
    const media = getMedia(p, c.mediaId);
    if (!media || !media.hasAudio || media.kind === "image") continue;
    if (media.kind === "sequence") {
      // A compound clip plays the sound of the clips inside it.
      out.push(...compoundAudio(c, audibleClips(innerProject(p, media))));
      continue;
    }
    out.push(c);
  }
  return out;
}
