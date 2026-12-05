"use client";

/**
 * Editor state: the project (immutable versions via Immer), undo / redo history, selection, playhead and UI state.
 * Engine objects (decoders, renderer, player) live in ./session.ts, not here.
 */
import { produce, type Draft } from "immer";
import { create } from "zustand";
import type { TaskTool } from "@/content/types";
import type { Clip, Project, Us } from "@/engine/types";

export type PanelId = "media" | "text" | "elements" | "audio" | "captions" | "record" | "transitions" | "filters" | "effects" | "templates";

/** How dragging on the timeline edits clips. */
export type TrimMode = "select" | "ripple" | "roll" | "slip" | "slide";

const HISTORY_LIMIT = 200;

type ExportPreset = { kind?: "video" | "gif" | "audio" | "frame"; format?: string; compress?: boolean };

export type ExportJob = {
  phase: "running" | "done" | "error";
  progress: number;
  label: string;
  /** The dialog is closed while the export keeps going. */
  background: boolean;
  url?: string;
  name?: string;
  size?: number;
  message?: string;
};

export type EditorState = {
  project: Project | null;
  past: Project[];
  future: Project[];
  /** Set while dragging: the version before the gesture, pushed once when it ends. */
  gestureBase: Project | null;
  selection: string[];
  time: Us;
  playing: boolean;
  /** Timeline zoom: pixels per second. */
  zoom: number;
  snapping: boolean;
  trimMode: TrimMode;
  panel: PanelId;
  tool: TaskTool;
  taskDismissed: boolean;
  cropMode: boolean;
  inPoint: Us | null;
  outPoint: Us | null;
  exportOpen: boolean;
  exportPreset: ExportPreset;
  exportJob: ExportJob | null;
  shortcutsOpen: boolean;
  clipboard: Clip[];
  /** True once the user chose a canvas size (then the first clip doesn't change it). */
  canvasChosen: boolean;
  importing: number;
  /** Preview overlays (never exported). */
  safeArea: "none" | "tiktok" | "reels" | "shorts";
  grid: "none" | "thirds" | "title-safe";
  /** Long-running work shown in the top bar (reverse, normalise). */
  busy: { label: string; progress: number | null } | null;
  /** Set while a screen, webcam or microphone recording runs. */
  recording: { kind: string; startedAt: number; countdown: number } | null;

  load(p: Project): void;
  /** Change the project. `history: false` while a drag is in progress. */
  update(fn: (d: Draft<Project>) => void, opts?: { history?: boolean }): void;
  beginGesture(): void;
  endGesture(): void;
  undo(): void;
  redo(): void;
  select(ids: string[]): void;
  set(partial: Partial<EditorState>): void;
};

export const useEditor = create<EditorState>((set, get) => ({
  project: null,
  past: [],
  future: [],
  gestureBase: null,
  selection: [],
  time: 0,
  playing: false,
  zoom: 60,
  snapping: true,
  trimMode: "select",
  panel: "media",
  tool: "edit",
  taskDismissed: false,
  cropMode: false,
  inPoint: null,
  outPoint: null,
  exportOpen: false,
  exportPreset: {},
  exportJob: null,
  shortcutsOpen: false,
  clipboard: [],
  canvasChosen: false,
  importing: 0,
  safeArea: "none",
  grid: "none",
  busy: null,
  recording: null,

  load(p) {
    set({ project: p, past: [], future: [], selection: [], time: 0, gestureBase: null, canvasChosen: p.clips.length > 0 });
  },

  update(fn, opts = {}) {
    const { project, past, gestureBase } = get();
    if (!project) return;
    const next = produce(project, (d) => {
      fn(d);
      d.updatedAt = Date.now();
    });
    if (next === project) return;
    const record = opts.history !== false && !gestureBase;
    set({
      project: next,
      past: record ? [...past.slice(-(HISTORY_LIMIT - 1)), project] : past,
      future: record ? [] : get().future,
    });
    // Drop selected ids that no longer exist.
    const ids = new Set(next.clips.map((c) => c.id));
    const sel = get().selection.filter((id) => ids.has(id));
    if (sel.length !== get().selection.length) set({ selection: sel });
  },

  beginGesture() {
    const { project, gestureBase } = get();
    if (project && !gestureBase) set({ gestureBase: project });
  },

  endGesture() {
    const { project, past, gestureBase } = get();
    if (!gestureBase) return;
    if (project && project !== gestureBase) set({ past: [...past.slice(-(HISTORY_LIMIT - 1)), gestureBase], future: [] });
    set({ gestureBase: null });
  },

  undo() {
    const { past, project, future } = get();
    const prev = past[past.length - 1];
    if (!prev || !project) return;
    set({ project: prev, past: past.slice(0, -1), future: [project, ...future] });
  },

  redo() {
    const { past, project, future } = get();
    const next = future[0];
    if (!next || !project) return;
    set({ project: next, past: [...past, project], future: future.slice(1) });
  },

  select(ids) {
    set({ selection: ids, cropMode: false });
  },

  set(partial) {
    set(partial);
  },
}));

/** The single selected clip, if exactly one. */
export function useSelectedClip(): Clip | null {
  return useEditor((s) => (s.selection.length === 1 ? (s.project?.clips.find((c) => c.id === s.selection[0]) ?? null) : null));
}
