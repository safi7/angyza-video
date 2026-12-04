"use client";

/** Editor commands shared by buttons, menus and keyboard shortcuts. */
import { DEFAULT_DARK, DEFAULT_LIGHT } from "@/config/video-palette";
import { PLATFORMS, RATIOS, sizeFor, TEXT_PRESETS } from "@/engine/presets";
import {
  closeGaps,
  deleteClips,
  detachAudio,
  duplicateClips,
  frameDuration,
  getClip,
  newElementClip,
  newShapeClip,
  newTextClip,
  pasteClips,
  placeOverlay,
  projectDuration,
  pruneTracks,
  splitAt,
} from "@/engine/timeline";
import type { ElementClip, Project, ShapeKind, TransitionId } from "@/engine/types";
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

export function split() {
  const { time, selection } = S();
  let created: string[] = [];
  S().update((d) => {
    created = splitAt(d as Project, time, selection.length ? selection : undefined);
  });
  if (created.length) trackEdit("split");
}

export function removeSelected(ripple = false) {
  const ids = S().selection;
  if (!ids.length) return;
  S().update((d) => {
    deleteClips(d as Project, ids, ripple);
    pruneTracks(d as Project);
  });
  S().select([]);
  trackEdit(ripple ? "ripple_delete" : "delete");
}

export function duplicateSelected() {
  const ids = S().selection;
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
  S().set({ clipboard: project.clips.filter((c) => selection.includes(c.id)).map((c) => structuredClone(c)) });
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

export function clipById(id: string) {
  const p = S().project;
  return p ? getClip(p, id) : undefined;
}
