"use client";

/**
 * Motion tracking in the editor: the person draws a box on the preview at the playhead, the box is followed through
 * the rest of the clip in the motion worker, and a text, a sticker or a blur is added that moves with it.
 */
import { attachToTrack, type AttachKind, type TrackPoint } from "@/engine/motion-track";
import { sourceOffset } from "@/engine/speed";
import { getMedia, sourceTime } from "@/engine/timeline";
import type { MediaClip, Project } from "@/engine/types";
import { clipPlacement, type Box } from "@/engine/vision-edit";
import { trackVideo } from "@/lib/analytics";
import { getRuntime } from "./session";
import { motionJob, type StabilizeError } from "./stabilize";
import { useEditor } from "./store";

export type TrackError = StabilizeError | "outside" | "lost";

/** A box in canvas fractions → the same box in fractions of the clip's video frame (as the clip is placed now). */
export function canvasToFrame(p: Project, clip: MediaClip, b: Box): Box {
  const pl = clipPlacement(p, clip);
  const keepW = Math.max(0.01, 1 - clip.crop.left - clip.crop.right);
  const keepH = Math.max(0.01, 1 - clip.crop.top - clip.crop.bottom);
  const conv = (x: number, y: number) => {
    let cu = (x - pl.x) / pl.w + 0.5;
    let cv = (y - pl.y) / pl.h + 0.5;
    if (clip.flipH) cu = 1 - cu;
    if (clip.flipV) cv = 1 - cv;
    return { u: clip.crop.left + cu * keepW, v: clip.crop.top + cv * keepH };
  };
  const a = conv(b.x, b.y);
  const c = conv(b.x + b.w, b.y + b.h);
  const x = Math.max(0, Math.min(a.u, c.u));
  const y = Math.max(0, Math.min(a.v, c.v));
  return { x, y, w: Math.min(1, Math.max(a.u, c.u)) - x, h: Math.min(1, Math.max(a.v, c.v)) - y };
}

/** Start or stop drawing the box on the preview. */
export function pickTrackBox(clipId: string | null, kind: AttachKind = "blur") {
  useEditor.setState({ trackPick: clipId ? { clipId, kind } : null });
}

/**
 * Follow the box (canvas fractions, drawn at the playhead) to the end of the clip and attach `kind` to it.
 * Returns the new clip id.
 */
export async function trackAndAttach(clipId: string, canvasBox: Box, kind: AttachKind, opts: { text?: string; char?: string }, label: string): Promise<{ id: string; seconds: number; wanted: number } | TrackError> {
  const { project: p, time } = useEditor.getState();
  const clip = p?.clips.find((c): c is MediaClip => c.id === clipId && c.type === "media");
  const media = p && clip ? getMedia(p, clip.mediaId) : undefined;
  if (!p || !clip || !media) return "missing";
  if (media.kind !== "video") return "no-video";
  if (time < clip.start || time >= clip.start + clip.duration) return "outside";
  const box = canvasToFrame(p, clip, canvasBox);
  if (box.w < 0.01 || box.h < 0.01) return "outside";
  const file = await getRuntime().file(media);
  if (!file) return "missing";
  const from = sourceTime(clip, time) / 1_000_000;
  const to = Math.min(media.duration, clip.in + sourceOffset(clip, clip.duration)) / 1_000_000;
  const points = await motionJob<TrackPoint[]>({ type: "track", file, start: from, end: to, box }, label, (m) => (m.type === "track" ? m.points : undefined));
  if (typeof points === "string") {
    trackVideo("video_smart_tool", { tool: "motion_track", status: "failed", reason: points });
    return points;
  }
  let id: string | null = null;
  useEditor.getState().update((d) => {
    id = attachToTrack(d as Project, clipId, points, kind, opts);
  });
  const followed = points.filter((q) => q.ok).length;
  if (!id) {
    trackVideo("video_smart_tool", { tool: "motion_track", status: "failed", reason: "lost" });
    return "lost";
  }
  useEditor.getState().select([id]);
  trackVideo("video_smart_tool", { tool: "motion_track", status: "done", preset: kind, count: followed });
  const ok = points.filter((q) => q.ok);
  return { id, seconds: ok[ok.length - 1]!.t - from, wanted: to - from };
}
