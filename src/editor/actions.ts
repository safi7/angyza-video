"use client";

/** Editor commands shared by buttons, menus and keyboard shortcuts. */
import { breakApart, isCompound, makeCompound } from "@/engine/compound";
import { DEFAULT_DARK, DEFAULT_LIGHT, TEMPLATE_ACCENT, TEMPLATE_HIGHLIGHT } from "@/config/video-palette";
import { addCaptionLine, cuesOf, ensureCaptionTrack, importCues, mergeCaptionWithNext, parseSubtitles, splitCaption, toSrt, toVtt } from "@/engine/captions";
import { keyTimes } from "@/engine/keyframes";
import { captionStyle, MARKER_COLORS, PLATFORMS, RATIOS, sizeFor, TEXT_PRESETS } from "@/engine/presets";
import { applyTemplate, TEMPLATE_RATIO, type TemplateId, type TemplateWords } from "@/engine/templates";
import {
  addMarker,
  addMediaToTimeline,
  addTrack,
  adjacentMarker,
  applyLayout,
  clipsAfter,
  closeGaps,
  deleteClips,
  detachAudio,
  duplicateClips,
  frameDuration,
  getClip,
  groupClips,
  loopClip,
  makeSlideshow,
  moveClips,
  newAdjustmentClip,
  newElementClip,
  newShapeClip,
  newTextClip,
  pasteClips,
  placeOverlay,
  projectDuration,
  pruneTracks,
  replaceMedia,
  splitAt,
  trimEnd,
  trimStart,
  uid,
  ungroupClips,
  withGroups,
} from "@/engine/timeline";
import type { CaptionPreset, EffectId, ElementClip, MediaItem, Project, ShapeKind, TransitionId } from "@/engine/types";
import { trackEdit, trackVideo } from "@/lib/analytics";
import { getPlayer } from "./player-ref";
import { useEditor } from "./store";

const S = () => useEditor.getState();

export function seek(t: number) {
  const p = S().project;
  const max = p ? projectDuration(p) : 0;
  const clamped = Math.max(0, Math.min(t, max));
  S().set({ time: clamped });
  getPlayer()?.seek(clamped);
}

export function stepFrames(n: number) {
  const p = S().project;
  if (!p) return;
  getPlayer()?.pause();
  seek(S().time + n * frameDuration(p.settings.fps));
}

export function togglePlay() {
  const player = getPlayer();
  if (!player) return;
  player.toggle();
}

/** Split at the playhead. Returns false when the pink line is not on a clip, away from its edges. */
export function split() {
  const { time, selection } = S();
  let created: string[] = [];
  S().update((d) => {
    created = splitAt(d as Project, time, selection.length ? selection : undefined);
  });
  if (!created.length) return false;
  S().select(created);
  trackEdit("split");
  return true;
}

export function removeSelected(ripple = false) {
  const p = S().project;
  const ids = p ? withGroups(p, S().selection) : [];
  if (!ids.length) return;
  S().update((d) => {
    deleteClips(d as Project, ids, ripple);
    pruneTracks(d as Project);
  });
  S().select([]);
  trackEdit(ripple ? "ripple_delete" : "delete");
}

export function duplicateSelected() {
  const p = S().project;
  const ids = p ? withGroups(p, S().selection) : [];
  if (!ids.length) return;
  let created: string[] = [];
  S().update((d) => {
    created = duplicateClips(d as Project, ids);
  });
  S().select(created);
  trackEdit("duplicate");
}

export function copySelected() {
  const { project, selection } = S();
  if (!project || !selection.length) return;
  const ids = withGroups(project, selection);
  S().set({ clipboard: project.clips.filter((c) => ids.includes(c.id)).map((c) => structuredClone(c)) });
  trackEdit("copy");
}

export function paste() {
  const { clipboard, time } = S();
  if (!clipboard.length) return;
  let created: string[] = [];
  S().update((d) => {
    // Media of copied clips must still be in this project.
    const ids = new Set(d.media.map((m) => m.id));
    const ok = clipboard.filter((c) => c.type !== "media" || ids.has(c.mediaId));
    if (ok.length) created = pasteClips(d as Project, ok, time);
  });
  S().select(created);
  trackEdit("paste");
}

export function selectAll() {
  const p = S().project;
  if (p) S().select(p.clips.map((c) => c.id));
}

export function detachSelectedAudio() {
  const id = S().selection[0];
  if (!id) return;
  S().update((d) => {
    detachAudio(d as Project, id);
  });
  trackEdit("detach_audio");
}

export function closeAllGaps() {
  S().update((d) => {
    for (const t of d.tracks) closeGaps(d as Project, t.id);
  });
  trackEdit("close_gaps");
}

export function addText(presetId: string, text: string) {
  const preset = TEXT_PRESETS.find((p) => p.id === presetId) ?? TEXT_PRESETS[0]!;
  let id = "";
  S().update((d) => {
    const clip = newTextClip("", S().time, text, { color: DEFAULT_LIGHT, outlineColor: DEFAULT_DARK, shadowColor: DEFAULT_DARK, boxColor: DEFAULT_DARK, ...preset.style }, preset.y);
    if (preset.style.align === "left") clip.transform.x = 0.3;
    placeOverlay(d as Project, clip);
    id = clip.id;
  });
  S().select([id]);
  trackVideo("video_text_added", { preset: preset.id });
}

export function addShape(shape: ShapeKind, color: string) {
  let id = "";
  S().update((d) => {
    const clip = newShapeClip("", S().time, shape, color);
    placeOverlay(d as Project, clip);
    id = clip.id;
  });
  S().select([id]);
  trackVideo("video_element_added", { kind: shape });
}

export function addElement(element: ElementClip["element"]) {
  let id = "";
  S().update((d) => {
    const clip = newElementClip("", S().time, element);
    placeOverlay(d as Project, clip);
    id = clip.id;
  });
  S().select([id]);
  trackVideo("video_element_added", { kind: element.kind });
}

/** Set (or clear) the transition into the selected clip, or into every clip that follows another on the main track. */
export function applyTransition(type: TransitionId | null, all = false, durationUs = 600_000) {
  const { selection, project } = S();
  if (!project) return;
  S().update((d) => {
    const targets = all ? d.clips : d.clips.filter((c) => selection.includes(c.id));
    for (const c of targets) {
      const prev = d.clips.find((o) => o.trackId === c.trackId && o.id !== c.id && Math.abs(o.start + o.duration - c.start) <= 17_000);
      if (!prev) continue;
      if (!type) c.transitionIn = null;
      else {
        const max = Math.min(c.duration, prev.duration);
        c.transitionIn = { type, duration: Math.min(durationUs, max), direction: c.transitionIn?.direction ?? "left" };
      }
    }
  });
  if (type) trackVideo("video_transition_added", { transition: type, count: all ? 2 : 1 });
}

export function setCanvas(opts: { ratioId?: string; resolution?: number; width?: number; height?: number; fps?: number; platform?: string }) {
  const p = S().project;
  if (!p) return;
  S().update((d) => {
    const s = d.settings;
    if (opts.platform) {
      const pl = PLATFORMS.find((x) => x.id === opts.platform);
      if (pl) {
        const r = RATIOS.find((x) => x.id === pl.ratio)!;
        Object.assign(s, sizeFor(r.w, r.h, pl.resolution), { ratioId: r.id, fps: pl.fps });
      }
    }
    if (opts.ratioId) {
      const r = RATIOS.find((x) => x.id === opts.ratioId);
      if (r) Object.assign(s, sizeFor(r.w, r.h, opts.resolution ?? Math.min(s.width, s.height)), { ratioId: r.id });
    } else if (opts.resolution) {
      const r = RATIOS.find((x) => x.id === s.ratioId);
      if (r) Object.assign(s, sizeFor(r.w, r.h, opts.resolution));
      else {
        const k = opts.resolution / Math.min(s.width, s.height);
        s.width = Math.round((s.width * k) / 2) * 2;
        s.height = Math.round((s.height * k) / 2) * 2;
      }
    }
    if (opts.width && opts.height) {
      s.width = Math.max(16, Math.min(4096, Math.round(opts.width / 2) * 2));
      s.height = Math.max(16, Math.min(4096, Math.round(opts.height / 2) * 2));
      s.ratioId = "custom";
    }
    if (opts.fps) s.fps = opts.fps;
  });
  S().set({ canvasChosen: true });
  const s = S().project!.settings;
  trackVideo("video_aspect_changed", { ratio: s.ratioId, resolution: Math.min(s.width, s.height), platform: opts.platform });
}

export function selectedIds() {
  return S().selection;
}

// Phase 2 --------------------------------------------------------------------------------------------

/** Transitions that suit most cuts (for "random"). */
const TASTEFUL: TransitionId[] = ["dissolve", "dip-black", "push", "slide", "zoom-in", "whip", "blur", "luma", "cross-zoom", "wipe", "iris", "light-leak"];

/** Put a transition on every cut: the same type, or a random tasteful one per cut. */
export function applyTransitionToAll(type: TransitionId | "random", durationUs = 600_000) {
  let n = 0;
  S().update((d) => {
    for (const c of d.clips) {
      const prev = d.clips.find((o) => o.trackId === c.trackId && o.id !== c.id && Math.abs(o.start + o.duration - c.start) <= 17_000);
      if (!prev || c.type === "caption") continue;
      const t = type === "random" ? TASTEFUL[Math.floor(Math.random() * TASTEFUL.length)]! : type;
      c.transitionIn = { type: t, duration: Math.min(durationUs, c.duration, prev.duration), direction: c.transitionIn?.direction ?? "left" };
      n++;
    }
  });
  if (n) trackVideo("video_transition_added", { transition: type, count: n });
}

export function addMarkerAtPlayhead() {
  const t = S().time;
  S().update((d) => void addMarker(d as Project, t, "", MARKER_COLORS[d.markers.length % MARKER_COLORS.length]));
  trackEdit("marker");
}

export function jumpMarker(dir: 1 | -1) {
  const p = S().project;
  if (!p) return;
  const t = adjacentMarker(p, S().time, dir);
  if (t != null) seek(t);
}

/** Jump to the previous / next keyframe of the selected clip. */
export function jumpKeyframe(dir: 1 | -1) {
  const p = S().project;
  const c = p?.clips.find((x) => x.id === S().selection[0]);
  if (!c) return;
  const local = S().time - c.start;
  const times = keyTimes(c);
  const t = dir > 0 ? times.find((x) => x > local + 1000) : [...times].reverse().find((x) => x < local - 1000);
  if (t != null) seek(c.start + t);
}

export function groupSelected() {
  const ids = S().selection;
  if (ids.length < 2) return;
  S().update((d) => void groupClips(d as Project, ids));
  trackEdit("group");
}

export function ungroupSelected() {
  const ids = S().selection;
  if (!ids.length) return;
  S().update((d) => ungroupClips(d as Project, ids));
  trackEdit("ungroup");
}

/** Pack the selected clips into one compound clip (Alt+G). */
export function compoundSelected(name: string) {
  const ids = S().selection;
  if (!ids.length) return false;
  let id: string | null = null;
  S().update((d) => void (id = makeCompound(d as Project, ids, name)));
  if (!id) return false;
  S().select([id]);
  trackEdit("compound");
  return true;
}

/** Put a compound clip's contents back on the timeline. */
export function breakApartSelected() {
  const one = S().selection.length === 1 ? S().project?.clips.find((c) => c.id === S().selection[0]) : undefined;
  if (!one || !isCompound(S().project!, one)) return false;
  let ids: string[] = [];
  S().update((d) => void (ids = breakApart(d as Project, one.id)));
  S().select(ids);
  trackEdit("break_apart");
  return true;
}

/** Move the selected clips by whole frames (keyboard nudge). Returns false when they can't move there. */
export function nudgeSelected(frames: number) {
  const p = S().project;
  const ids = p ? withGroups(p, S().selection) : [];
  if (!p || !ids.length) return false;
  let ok = false;
  S().update((d) => {
    ok = moveClips(d as Project, ids, frames * frameDuration(p.settings.fps));
  });
  if (ok) trackEdit("move");
  return ok;
}

/** Trim the selected clips' start or end to the playhead (keyboard trim). */
export function trimSelectedToPlayhead(edge: "start" | "end") {
  const { project: p, time, selection } = S();
  if (!p || !selection.length) return false;
  S().update((d) => {
    for (const id of selection) {
      const c = getClip(d as Project, id);
      if (!c || time <= c.start || time >= c.start + c.duration) continue;
      if (edge === "start") trimStart(d as Project, id, time);
      else trimEnd(d as Project, id, time);
    }
  });
  trackEdit("trim");
  return true;
}

export function selectAfterPlayhead() {
  const p = S().project;
  if (p) S().select(clipsAfter(p, S().time));
}

export function loopSelected(times: number) {
  const id = S().selection[0];
  if (!id) return;
  S().update((d) => void loopClip(d as Project, id, times));
  trackVideo("video_tool_used", { tool: "loop", count: times });
}

export function layoutSelected(layoutId: string) {
  const ids = S().selection;
  let n = 0;
  S().update((d) => {
    n = applyLayout(d as Project, ids, layoutId);
  });
  if (n) trackVideo("video_tool_used", { tool: layoutId.startsWith("pip") ? "pip" : "split_screen", preset: layoutId });
  return n;
}

/** Add an effect to the selected clips (visual clips only). */
export function addEffect(type: EffectId) {
  const ids = S().selection;
  if (!ids.length) return false;
  S().update((d) => {
    for (const c of d.clips) {
      if (!ids.includes(c.id) || c.type === "caption") continue;
      if (c.type === "media" && d.media.find((m) => m.id === c.mediaId)?.kind === "audio") continue;
      if (c.effects.some((e) => e.type === type)) continue;
      c.effects.push({ id: uid("e_"), type, amount: type === "pixelate" ? 0.4 : 0.5 });
    }
  });
  trackVideo("video_effect_added", { effect: type });
  return true;
}

/** Adjustment layer over everything at the playhead, or a region blur / pixelate box. */
export function addAdjustment(kind: "layer" | "blur" | "pixelate") {
  let id = "";
  S().update((d) => {
    const clip = newAdjustmentClip("", S().time, kind === "layer" ? "full" : "ellipse");
    if (kind !== "layer") clip.effects.push({ id: uid("e_"), type: kind, amount: kind === "blur" ? 0.8 : 0.5 });
    const end = projectDuration(d as Project);
    if (end > S().time + 100_000 && kind === "layer") clip.duration = Math.min(clip.duration, end - S().time);
    placeOverlay(d as Project, clip);
    id = clip.id;
  });
  S().select([id]);
  trackVideo("video_effect_added", { effect: kind === "layer" ? "adjustment_layer" : `region_${kind}` });
}

export function addTemplate(id: TemplateId, words: TemplateWords) {
  let created: string[] = [];
  const at = S().time;
  S().update((d) => {
    if (d.clips.length === 0) {
      const r = RATIOS.find((x) => x.id === TEMPLATE_RATIO[id]);
      if (r && !S().canvasChosen) Object.assign(d.settings, sizeFor(r.w, r.h, Math.min(d.settings.width, d.settings.height)), { ratioId: r.id });
    }
    created = applyTemplate(d as Project, id, at, words, { accent: TEMPLATE_ACCENT, dark: DEFAULT_DARK, light: DEFAULT_LIGHT, highlight: TEMPLATE_HIGHLIGHT });
  });
  S().select(created);
  trackVideo("video_template_used", { template: id });
}

/** Logo: an image on the top track for the whole video, small in the top-right corner. */
export function placeLogo(mediaId: string) {
  let id = "";
  S().update((d) => {
    const media = d.media.find((m) => m.id === mediaId);
    if (!media) return;
    const end = Math.max(projectDuration(d as Project), 5_000_000);
    const clip = addMediaToTimeline(d as Project, media as MediaItem, { start: 0 });
    // Move it onto a new top track.
    const top = addTrack(d as Project, "visual");
    clip.trackId = top.id;
    clip.duration = end;
    clip.transform.scale = 0.18;
    clip.transform.x = 0.88;
    clip.transform.y = 0.11;
    pruneTracks(d as Project);
    id = clip.id;
  });
  if (id) S().select([id]);
  trackVideo("video_tool_used", { tool: "add_logo" });
}

/** Replace the selected media clip's file with another one, keeping its edits. */
export function replaceSelected(mediaId: string) {
  const id = S().selection[0];
  if (!id) return false;
  let ok = false;
  S().update((d) => {
    const m = d.media.find((x) => x.id === mediaId);
    if (m) ok = replaceMedia(d as Project, id, m as MediaItem);
  });
  if (ok) trackEdit("replace");
  return ok;
}

export function makeSlideshowNow() {
  let n = 0;
  S().update((d) => {
    n = makeSlideshow(d as Project);
  });
  if (n) trackVideo("video_tool_used", { tool: "slideshow", count: n });
  return n;
}

// Captions -------------------------------------------------------------------------------------------------

export function addCaptionAtPlayhead(text: string) {
  let id = "";
  S().update((d) => {
    const c = addCaptionLine(d as Project, S().time, text);
    if (c) id = c.id;
  });
  if (id) {
    S().select([id]);
    trackVideo("video_captions", { method: "manual", status: "line_added" });
  }
  return id;
}

export function importCaptionText(text: string, format: string) {
  const cues = parseSubtitles(text);
  if (!cues.length) return 0;
  S().update((d) => void importCues(d as Project, cues));
  trackVideo("video_captions", { method: "import", format, count: cues.length, status: "done" });
  return cues.length;
}

export function captionFile(format: "srt" | "vtt") {
  const p = S().project;
  if (!p) return null;
  const cues = cuesOf(p);
  if (!cues.length) return null;
  return format === "srt" ? toSrt(cues) : toVtt(cues);
}

export function splitCaptionAtPlayhead() {
  const p = S().project;
  if (!p) return;
  const t = S().time;
  const line = p.clips.find((c) => c.type === "caption" && t > c.start && t < c.start + c.duration);
  if (!line) return;
  S().update((d) => void splitCaption(d as Project, line.id, t));
  trackEdit("caption_split");
}

export function mergeCaption(id: string) {
  S().update((d) => void mergeCaptionWithNext(d as Project, id));
  trackEdit("caption_merge");
}

export function setCaptionPreset(preset: CaptionPreset) {
  S().update((d) => {
    const track = ensureCaptionTrack(d as Project);
    track.captionStyle = { ...captionStyle(preset), font: track.captionStyle?.preset === preset ? track.captionStyle.font : captionStyle(preset).font };
  });
  trackVideo("video_captions", { method: "style", preset });
}

export function removeCaptions() {
  S().update((d) => {
    const ids = new Set(d.tracks.filter((t) => t.kind === "caption").map((t) => t.id));
    d.clips = d.clips.filter((c) => !ids.has(c.trackId));
    d.tracks = d.tracks.filter((t) => !ids.has(t.id));
  });
}

export function clipById(id: string) {
  const p = S().project;
  return p ? getClip(p, id) : undefined;
}
