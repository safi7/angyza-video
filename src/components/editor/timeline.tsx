"use client";

import {
  ArrowLeftToLine,
  Bookmark,
  Captions,
  Copy,
  Eye,
  EyeOff,
  Film,
  Group,
  Headphones,
  Image as ImageIcon,
  Lock,
  LockOpen,
  Magnet,
  Maximize2,
  Music,
  Scissors,
  Shapes,
  SlidersHorizontal,
  Sparkles,
  SplitSquareHorizontal,
  Trash2,
  Type,
  Ungroup,
  Unlink,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
  SquareStack,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type PointerEvent as RPointerEvent } from "react";
import { addMarkerAtPlayhead, breakApartSelected, closeAllGaps, compoundSelected, detachSelectedAudio, duplicateSelected, groupSelected, removeSelected, seek, split, ungroupSelected } from "@/editor/actions";
import { getPlayer } from "@/editor/player-ref";
import { getRuntime, importFiles } from "@/editor/session";
import { useEditor, type TrimMode } from "@/editor/store";
import { keyTimes, moveKeysAt } from "@/engine/keyframes";
import { onClipKeyDown, tabStopId } from "./timeline-keys";
import { sourceOffset } from "@/engine/speed";
import {
  addMediaToTimeline,
  clipEnd,
  getMedia,
  moveClips,
  previousTouching,
  projectDuration,
  pruneTracks,
  rippleTrimEnd,
  rippleTrimStart,
  rollEdit,
  slideClip,
  slipClip,
  snap,
  snapPoints,
  trimEnd,
  trimStart,
  withGroups,
} from "@/engine/timeline";
import { isCompound } from "@/engine/compound";
import type { Clip, MediaItem, Project, Track } from "@/engine/types";
import { trackEdit } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import { formatTime, IconButton, Tooltip } from "./controls";
import { useLayout } from "./use-layout";

const RULER_H = 26;
/** Width of the track headers: narrower on phones (set by Timeline on each render). */
let HEAD_W = 140;
const ROW: Record<Track["kind"], number> = { visual: 58, audio: 46, caption: 38 };
export const MEDIA_DRAG_TYPE = "application/x-angcut-media";

type Drag =
  | { mode: "move"; ids: string[]; x0: number; y0: number; at: number; moved: boolean; base: Project; lead: string; last: { delta: number; shift: number } }
  | { mode: "trim-start" | "trim-end"; id: string; base: Project; x0: number }
  | { mode: "slip" | "slide"; id: string; base: Project; x0: number }
  | { mode: "key"; id: string; from: number; x0: number; base: Project }
  | { mode: "scrub" }
  | null;

const MODES: TrimMode[] = ["select", "ripple", "roll", "slip", "slide"];

export function Timeline() {
  const t = useTranslations("editor");
  const layout = useLayout();
  // eslint-disable-next-line react-hooks/globals
  HEAD_W = layout === "phone" ? 60 : 140;
  const toast = useToast();
  const project = useEditor((s) => s.project);
  const zoom = useEditor((s) => s.zoom);
  const snapping = useEditor((s) => s.snapping);
  const selection = useEditor((s) => s.selection);
  const playing = useEditor((s) => s.playing);
  const trimMode = useEditor((s) => s.trimMode);
  const scrollRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag>(null);
  const [dropHint, setDropHint] = useState<number | null>(null);

  const duration = project ? projectDuration(project) : 0;
  const width = Math.max(800, ((duration + 30_000_000) / 1_000_000) * zoom);

  const xToTime = useCallback(
    (clientX: number) => {
      const el = scrollRef.current;
      if (!el) return 0;
      const r = el.getBoundingClientRect();
      return Math.max(0, ((clientX - r.left - HEAD_W + el.scrollLeft) / zoom) * 1_000_000);
    },
    [zoom],
  );

  const trackAtY = useCallback((clientY: number) => {
    const el = scrollRef.current;
    const p = useEditor.getState().project;
    if (!el || !p) return -1;
    const r = el.getBoundingClientRect();
    let y = clientY - r.top - RULER_H + el.scrollTop;
    for (let i = 0; i < p.tracks.length; i++) {
      const h = ROW[p.tracks[i]!.kind];
      if (y < h) return i;
      y -= h;
    }
    return p.tracks.length - 1;
  }, []);

  const snapThreshold = (8 / zoom) * 1_000_000;

  const onMove = useCallback(
    (e: PointerEvent) => {
      const d = drag.current;
      const s = useEditor.getState();
      if (!d || !s.project) return;
      if (d.mode === "scrub") {
        seek(xToTime(e.clientX));
        return;
      }
      const dx = ((e.clientX - d.x0) / zoom) * 1_000_000;
      if (d.mode === "move") {
        if (!d.moved && Math.abs(e.clientX - d.x0) <= 3 && Math.abs(e.clientY - d.y0) <= 3) return;
        d.moved = true;
        const lead = d.base.clips.find((c) => c.id === d.lead)!;
        let delta = dx;
        if (s.snapping) {
          const pts = snapPoints(d.base, new Set(d.ids), s.time);
          const startSnap = snap(lead.start + delta, pts, snapThreshold);
          const endSnap = snap(clipEnd(lead) + delta, pts, snapThreshold);
          if (startSnap !== lead.start + delta) delta = startSnap - lead.start;
          else if (endSnap !== clipEnd(lead) + delta) delta = endSnap - clipEnd(lead);
        }
        const fromIdx = d.base.tracks.findIndex((tr) => tr.id === lead.trackId);
        const toIdx = trackAtY(e.clientY);
        const shift = toIdx >= 0 ? toIdx - fromIdx : 0;
        const attempt = (dl: number, sh: number) => {
          let ok = false;
          s.update(
            (draft) => {
              for (const id of d.ids) {
                const orig = d.base.clips.find((c) => c.id === id)!;
                const c = draft.clips.find((x) => x.id === id)!;
                c.start = orig.start;
                c.trackId = orig.trackId;
              }
              ok = moveClips(draft as Project, d.ids, Math.round(dl), sh);
              if (!ok) moveClips(draft as Project, d.ids, Math.round(d.last.delta), d.last.shift);
            },
            { history: false },
          );
          return ok;
        };
        if (attempt(delta, shift)) d.last = { delta, shift };
        else if (shift !== 0 && attempt(delta, 0)) d.last = { delta, shift: 0 };
        return;
      }
      if (d.mode === "key") {
        const clip = d.base.clips.find((c) => c.id === d.id);
        if (!clip) return;
        const to = Math.max(0, Math.min(clip.duration, d.from + dx));
        s.update(
          (draft) => {
            const c = draft.clips.find((x) => x.id === d.id) as Clip | undefined;
            if (!c) return;
            c.keyframes = structuredClone(clip.keyframes);
            moveKeysAt(c, d.from, to);
          },
          { history: false },
        );
        return;
      }
      // Edits that restart from the state before the drag each time (exact, no drift).
      s.update(
        (draft) => {
          draft.clips = structuredClone(d.base.clips) as typeof draft.clips;
          const p = draft as Project;
          const base = d.base.clips.find((c) => c.id === d.id)!;
          if (d.mode === "slip") {
            const speed = base.type === "media" ? base.speed : 1;
            slipClip(p, d.id, -dx * speed);
            return;
          }
          if (d.mode === "slide") {
            slideClip(p, d.id, dx);
            return;
          }
          let tt = (d.mode === "trim-start" ? base.start : clipEnd(base)) + dx;
          if (s.snapping) tt = snap(tt, snapPoints(d.base, new Set([d.id]), s.time), snapThreshold);
          const mode = s.trimMode;
          if (mode === "ripple") {
            if (d.mode === "trim-start") rippleTrimStart(p, d.id, tt);
            else rippleTrimEnd(p, d.id, tt);
          } else if (mode === "roll") {
            if (d.mode === "trim-end") rollEdit(p, d.id, tt);
            else {
              const prev = previousTouching(p, base);
              if (prev) rollEdit(p, prev.id, tt);
              else trimStart(p, d.id, tt);
            }
          } else if (d.mode === "trim-start") trimStart(p, d.id, tt);
          else trimEnd(p, d.id, tt);
        },
        { history: false },
      );
    },
    [xToTime, trackAtY, zoom, snapThreshold],
  );

  const onUp = useCallback(() => {
    const d = drag.current;
    drag.current = null;
    const s = useEditor.getState();
    // A click on a clip, with no drag, puts the pink line where you clicked.
    if (d?.mode === "move" && !d.moved) {
      s.set({ gestureBase: null });
      seek(d.at);
      return;
    }
    if (d && d.mode !== "scrub") {
      s.update((draft) => pruneTracks(draft as Project), { history: false });
      s.endGesture();
      trackEdit(d.mode === "move" ? "move" : d.mode === "key" ? "keyframe_move" : d.mode === "slip" || d.mode === "slide" ? d.mode : s.trimMode === "select" ? "trim" : s.trimMode);
    }
  }, []);

  const beginDrag = (d: NonNullable<Drag>) => {
    if (d.mode !== "scrub") {
      getPlayer()?.pause();
      useEditor.getState().beginGesture();
    }
    drag.current = d;
    const listeners = new AbortController();
    window.addEventListener("pointermove", onMove, { signal: listeners.signal });
    window.addEventListener(
      "pointerup",
      () => {
        listeners.abort();
        onUp();
      },
      { signal: listeners.signal },
    );
  };

  const onClipDown = (e: RPointerEvent, clip: Clip, edge?: "start" | "end") => {
    e.stopPropagation();
    if (e.button !== 0) return;
    const s = useEditor.getState();
    const p = s.project!;
    if (p.tracks.find((tr) => tr.id === clip.trackId)?.locked) return;
    let ids = s.selection;
    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      const group = withGroups(p, [clip.id]);
      ids = ids.includes(clip.id) ? ids.filter((x) => !group.includes(x)) : [...new Set([...ids, ...group])];
      s.select(ids);
      return;
    }
    if (!ids.includes(clip.id)) {
      ids = withGroups(p, [clip.id]);
      s.select(ids);
    }
    if (edge) beginDrag({ mode: edge === "start" ? "trim-start" : "trim-end", id: clip.id, base: p, x0: e.clientX });
    else if (s.trimMode === "slip" && clip.type === "media") beginDrag({ mode: "slip", id: clip.id, base: p, x0: e.clientX });
    else if (s.trimMode === "slide") beginDrag({ mode: "slide", id: clip.id, base: p, x0: e.clientX });
    else beginDrag({ mode: "move", ids: withGroups(p, ids), x0: e.clientX, y0: e.clientY, at: xToTime(e.clientX), moved: false, base: p, lead: clip.id, last: { delta: 0, shift: 0 } });
  };

  const onKeyDown = (e: RPointerEvent, clip: Clip, local: number) => {
    e.stopPropagation();
    const p = useEditor.getState().project!;
    seek(clip.start + local);
    beginDrag({ mode: "key", id: clip.id, from: local, x0: e.clientX, base: p });
  };

  // Keep the playhead in view while playing.
  const time = useEditor((s) => s.time);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !playing) return;
    const x = (time / 1_000_000) * zoom;
    const view = el.clientWidth - HEAD_W;
    if (x < el.scrollLeft || x > el.scrollLeft + view - 40) el.scrollLeft = Math.max(0, x - view * 0.2);
  }, [time, playing, zoom]);

  // Ctrl/Cmd + wheel zooms.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const z = useEditor.getState().zoom;
      useEditor.setState({ zoom: Math.min(600, Math.max(4, z * (e.deltaY < 0 ? 1.15 : 1 / 1.15))) });
    };
    // Two fingers pinch to zoom (phones and tablets).
    let pinch: { d: number; z: number } | null = null;
    const dist = (t: TouchList) => Math.hypot(t[0]!.clientX - t[1]!.clientX, t[0]!.clientY - t[1]!.clientY);
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) pinch = { d: dist(e.touches), z: useEditor.getState().zoom };
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      useEditor.setState({ zoom: Math.min(600, Math.max(4, pinch.z * (dist(e.touches) / Math.max(1, pinch.d)))) });
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinch = null;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  const fitZoom = () => {
    const el = scrollRef.current;
    if (!el || !duration) return;
    useEditor.setState({ zoom: Math.min(600, Math.max(4, ((el.clientWidth - HEAD_W - 40) / duration) * 1_000_000)) });
  };

  const onDrop = async (e: DragEvent) => {
    e.preventDefault();
    setDropHint(null);
    const at = { start: xToTime(e.clientX), trackId: project?.tracks[trackAtY(e.clientY)]?.id };
    const mediaId = e.dataTransfer.getData(MEDIA_DRAG_TYPE);
    if (mediaId) {
      useEditor.getState().update((d) => {
        const m = getMedia(d as Project, mediaId);
        if (m) addMediaToTimeline(d as Project, m, at);
      });
      return;
    }
    const files = [...e.dataTransfer.files];
    if (files.length) await importFiles(files, { at });
  };

  if (!project) return null;
  const one = selection.length === 1 ? project.clips.find((c) => c.id === selection[0]) : null;
  const compound = Boolean(one && isCompound(project, one));
  const canDetach = one?.type === "media" && !one.audioMuted && getMedia(project, one.mediaId)?.kind === "video" && getMedia(project, one.mediaId)?.hasAudio;
  const grouped = selection.some((id) => project.clips.find((c) => c.id === id)?.groupId);
  const tabStop = tabStopId(project.clips, project.tracks.map((tr) => tr.id), selection);

  return (
    <div className="flex h-full min-h-0 flex-col border-t border-night-border bg-night">
      <p id="timeline-keys-help" className="sr-only">
        {t("timeline.keysHelp")}
      </p>
      <div className="flex h-10 shrink-0 items-center gap-0.5 overflow-x-auto border-b border-night-border px-2">
        <IconButton
          icon={Scissors}
          label={t("timeline.split")} hint={t("timeline.hint.split")}
          onClick={() => {
            if (!split()) toast({ title: t("timeline.splitMiss"), description: t("timeline.splitMissHint") });
          }}
          size="sm"
          shortcut="S"
        />
        <IconButton icon={Trash2} label={t("timeline.delete")} hint={t("timeline.hint.delete")} onClick={() => removeSelected(false)} disabled={!selection.length} size="sm" shortcut="Delete" />
        <IconButton icon={ArrowLeftToLine} label={t("timeline.rippleDelete")} hint={t("timeline.hint.rippleDelete")} onClick={() => removeSelected(true)} disabled={!selection.length} size="sm" shortcut="Shift+Delete" />
        <IconButton icon={Copy} label={t("timeline.duplicate")} hint={t("timeline.hint.duplicate")} onClick={duplicateSelected} disabled={!selection.length} size="sm" shortcut="Ctrl+D" />
        <IconButton icon={Unlink} label={t("timeline.detachAudio")} hint={t("timeline.hint.detachAudio")} onClick={detachSelectedAudio} disabled={!canDetach} size="sm" />
        <IconButton icon={SplitSquareHorizontal} label={t("timeline.closeGaps")} hint={t("timeline.hint.closeGaps")} onClick={closeAllGaps} size="sm" />
        <IconButton icon={grouped ? Ungroup : Group} label={grouped ? t("timeline.ungroup") : t("timeline.group")} hint={grouped ? t("timeline.hint.ungroup") : t("timeline.hint.group")} onClick={grouped ? ungroupSelected : groupSelected} disabled={!grouped && selection.length < 2} size="sm" shortcut={grouped ? "Ctrl+Shift+G" : "Ctrl+G"} />
        <IconButton
          icon={SquareStack}
          label={compound ? t("compound.breakApart") : t("compound.make")}
          hint={compound ? t("compound.hintBreak") : t("compound.hint")}
          onClick={() => (compound ? breakApartSelected() : compoundSelected(t("compound.name")))}
          disabled={!compound && !selection.length}
          size="sm"
          shortcut="Alt+G"
        />
        <IconButton icon={Bookmark} label={t("timeline.marker")} hint={t("timeline.hint.marker")} onClick={addMarkerAtPlayhead} size="sm" shortcut="M" />
        <span className="mx-1 h-5 w-px bg-night-border" />
        <IconButton icon={Magnet} label={t("timeline.snapping")} hint={t("timeline.hint.snapping")} active={snapping} onClick={() => useEditor.setState({ snapping: !snapping })} size="sm" shortcut="N" />
        <div role="radiogroup" aria-label={t("trim.label")} className="ms-1 flex items-center gap-0.5 rounded-card border border-night-border p-0.5">
          {MODES.map((m) => (
            <Tooltip key={m} label={t(`trim.${m}`)} shortcut={t(`trim.key.${m}`)} hint={t(`trim.hint.${m}`)}>
              <button
                type="button"
                role="radio"
                aria-checked={trimMode === m}
                onClick={() => useEditor.setState({ trimMode: m })}
                className={cn("rounded-[6px] px-2 py-1 text-[11px] font-medium", trimMode === m ? "bg-brand/40 text-surface" : "text-surface/60 hover:text-surface")}
              >
                {t(`trim.${m}`)}
              </button>
            </Tooltip>
          ))}
        </div>
        <div className="ms-auto flex items-center gap-0.5">
          <IconButton icon={ZoomOut} label={t("timeline.zoomOut")} hint={t("timeline.hint.zoomOut")} onClick={() => useEditor.setState({ zoom: Math.max(4, zoom / 1.4) })} size="sm" shortcut="-" />
          <input type="range" min={4} max={600} value={zoom} aria-label={t("timeline.zoom")} onChange={(e) => useEditor.setState({ zoom: Number(e.target.value) })} className="w-24 accent-[var(--sunset-2)]" />
          <IconButton icon={ZoomIn} label={t("timeline.zoomIn")} hint={t("timeline.hint.zoomIn")} onClick={() => useEditor.setState({ zoom: Math.min(600, zoom * 1.4) })} size="sm" shortcut="+" />
          <IconButton icon={Maximize2} label={t("timeline.fit")} hint={t("timeline.hint.fit")} onClick={fitZoom} size="sm" />
        </div>
      </div>
      <div
        ref={scrollRef}
        data-timeline
        tabIndex={-1}
        role="group"
        aria-label={t("timeline.label")}
        aria-describedby="timeline-keys-help"
        className="relative min-h-0 flex-1 overflow-auto outline-none"
        dir="ltr"
        onDragOver={(e) => {
          e.preventDefault();
          setDropHint(xToTime(e.clientX));
        }}
        onDragLeave={() => setDropHint(null)}
        onDrop={onDrop}
        onPointerDown={() => useEditor.getState().select([])}
      >
        <div className="relative" style={{ width: width + HEAD_W, minHeight: "100%" }}>
          <Ruler
            zoom={zoom}
            width={width}
            project={project}
            onDown={(e) => {
              seek(xToTime(e.clientX));
              beginDrag({ mode: "scrub" });
            }}
          />
          {project.tracks.map((track) => (
            <TrackRow
              key={track.id}
              track={track}
              project={project}
              zoom={zoom}
              selection={selection}
              tabStop={tabStop}
              onClipDown={onClipDown}
              onKeyDown={onKeyDown}
              onLaneDown={(e) => {
                useEditor.getState().select([]);
                seek(xToTime(e.clientX));
                beginDrag({ mode: "scrub" });
              }}
            />
          ))}
          <SmartPreview zoom={zoom} />
          <Playhead zoom={zoom} />
          {dropHint != null ? <div className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-sunset-1" style={{ left: HEAD_W + (dropHint / 1_000_000) * zoom }} /> : null}
        </div>
      </div>
    </div>
  );
}

function Ruler({ zoom, width, project, onDown }: { zoom: number; width: number; project: Project; onDown: (e: RPointerEvent) => void }) {
  const t = useTranslations("editor");
  const inPoint = useEditor((s) => s.inPoint);
  const outPoint = useEditor((s) => s.outPoint);
  // Pick a label step that keeps labels ~80 px apart.
  const steps = [0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
  const step = steps.find((s) => s * zoom >= 80) ?? 600;
  const ticks = [];
  for (let s = 0; s * zoom < width; s += step) ticks.push(s);
  const x = (us: number) => (us / 1_000_000) * zoom;
  return (
    <div className="sticky top-0 z-20 flex" style={{ height: RULER_H }}>
      <div className="sticky left-0 z-10 shrink-0 border-e border-b border-night-border bg-night-raised" style={{ width: HEAD_W }} />
      <div
        className="relative flex-1 cursor-pointer border-b border-night-border bg-night-raised"
        onPointerDown={(e) => {
          e.stopPropagation();
          onDown(e);
        }}
      >
        {inPoint != null || outPoint != null ? (
          <span className="pointer-events-none absolute inset-y-0 bg-sunset-2/20" style={{ left: x(inPoint ?? 0), width: Math.max(2, x((outPoint ?? projectDuration(project)) - (inPoint ?? 0))) }} />
        ) : null}
        {ticks.map((s) => (
          <span key={s} className="absolute top-0 h-full border-s border-surface/15 ps-1 pt-1 text-[10px] text-surface/50 tabular-nums" style={{ left: s * zoom }}>
            {s >= 60 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}` : step < 1 ? `${s.toFixed(step < 0.5 ? 2 : 1)}s` : `${s}s`}
          </span>
        ))}
        {project.markers.map((m) => (
          <button
            key={m.id}
            type="button"
            title={m.label || t("markers.untitled")}
            aria-label={m.label || t("markers.untitled")}
            onPointerDown={(e) => {
              e.stopPropagation();
              seek(m.t);
            }}
            className="absolute bottom-0 z-10 -translate-x-1/2"
            style={{ left: x(m.t) }}
          >
            <span className="block size-2.5 rotate-45 rounded-[2px] border border-ink/50" style={{ background: m.color }} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** What a smart tool found (pauses to remove, beats, scene changes), over the whole timeline height. */
function SmartPreview({ zoom }: { zoom: number }) {
  const preview = useEditor((s) => s.smartPreview);
  if (!preview) return null;
  const x = (us: number) => HEAD_W + (us / 1_000_000) * zoom;
  return (
    <div className="pointer-events-none absolute inset-y-0 z-20" style={{ left: 0, right: 0 }} data-smart-preview={preview.kind}>
      {preview.spans.map((s) => (
        <span key={s.start} data-smart-span className="absolute top-[26px] bottom-0 border-x border-error/70 bg-error/25" style={{ left: x(s.start), width: Math.max(2, x(s.end) - x(s.start)) }} />
      ))}
      {preview.lines.map((t) => (
        <span key={t} data-smart-line className={cn("absolute top-[26px] bottom-0 w-px", preview.kind === "beats" ? "bg-success/80" : "bg-sunset-1")} style={{ left: x(t) }} />
      ))}
    </div>
  );
}

function Playhead({ zoom }: { zoom: number }) {
  const time = useEditor((s) => s.time);
  return (
    <div className="pointer-events-none absolute top-0 bottom-0 z-30 w-px bg-sunset-2" style={{ left: HEAD_W + (time / 1_000_000) * zoom }}>
      <div className="absolute -top-0 -left-[5px] size-[11px] rotate-45 rounded-[2px] bg-sunset-2" />
    </div>
  );
}

function TrackRow({
  track,
  project,
  zoom,
  selection,
  tabStop,
  onClipDown,
  onKeyDown,
  onLaneDown,
}: {
  track: Track;
  project: Project;
  zoom: number;
  selection: string[];
  tabStop?: string;
  onClipDown: (e: RPointerEvent, clip: Clip, edge?: "start" | "end") => void;
  onKeyDown: (e: RPointerEvent, clip: Clip, local: number) => void;
  onLaneDown: (e: RPointerEvent) => void;
}) {
  const t = useTranslations("editor");
  const clips = project.clips.filter((c) => c.trackId === track.id);
  const h = ROW[track.kind];
  const visual = project.tracks.filter((x) => x.kind === "visual");
  const visualIndex = visual.findIndex((x) => x.id === track.id);
  const audioIndex = project.tracks.filter((x) => x.kind === "audio").findIndex((x) => x.id === track.id);
  const label =
    track.kind === "caption" ? t("timeline.captionTrack") : track.kind === "audio" ? t("timeline.audioTrack", { n: audioIndex + 1 }) : t("timeline.videoTrack", { n: visual.length - visualIndex });
  const setTrack = (patch: Partial<Track>) =>
    useEditor.getState().update((d) => {
      const tr = d.tracks.find((x) => x.id === track.id);
      if (tr) Object.assign(tr, patch);
    });
  return (
    <div className="relative flex border-b border-night-border" style={{ height: h }}>
      <div className="sticky left-0 z-10 flex shrink-0 items-center gap-0.5 border-e border-night-border bg-night-raised px-1.5" style={{ width: HEAD_W }}>
        <span className="min-w-0 flex-1 truncate text-[11px] text-surface/60 max-md:hidden">{label}</span>
        {track.kind !== "caption" ? (
          <IconButton icon={track.muted ? VolumeX : Volume2} label={track.muted ? t("timeline.unmuteTrack") : t("timeline.muteTrack")} hint={t("timeline.hint.muteTrack")} active={track.muted} onClick={() => setTrack({ muted: !track.muted })} size="sm" className="size-6" />
        ) : null}
        {track.kind !== "caption" ? <IconButton icon={Headphones} label={track.solo ? t("timeline.unsoloTrack") : t("timeline.soloTrack")} hint={t("timeline.hint.soloTrack")} active={track.solo} onClick={() => setTrack({ solo: !track.solo })} size="sm" className="size-6 max-md:hidden" /> : null}
        {track.kind !== "audio" ? (
          <IconButton icon={track.hidden ? EyeOff : Eye} label={track.hidden ? t("timeline.showTrack") : t("timeline.hideTrack")} hint={t("timeline.hint.hideTrack")} active={track.hidden} onClick={() => setTrack({ hidden: !track.hidden })} size="sm" className="size-6" />
        ) : null}
        <IconButton icon={track.locked ? Lock : LockOpen} label={track.locked ? t("timeline.unlockTrack") : t("timeline.lockTrack")} hint={t("timeline.hint.lockTrack")} active={track.locked} onClick={() => setTrack({ locked: !track.locked })} size="sm" className="size-6 max-md:hidden" />
      </div>
      <div
        className={cn("relative flex-1", track.hidden && "opacity-40", track.locked && "bg-[repeating-linear-gradient(135deg,transparent_0_6px,var(--night-border)_6px_7px)]")}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          onLaneDown(e);
        }}
      >
        {clips.map((c) => (
          <ClipBlock
            key={c.id}
            clip={c}
            media={c.type === "media" ? getMedia(project, c.mediaId) : undefined}
            zoom={zoom}
            height={h}
            selected={selection.includes(c.id)}
            tabStop={tabStop === c.id}
            locked={track.locked}
            onDown={onClipDown}
            onKeyDown={onKeyDown}
          />
        ))}
      </div>
    </div>
  );
}

const ClipBlock = memo(function ClipBlock({
  clip,
  media,
  zoom,
  height,
  selected,
  tabStop,
  locked,
  onDown,
  onKeyDown,
}: {
  clip: Clip;
  media?: MediaItem;
  zoom: number;
  height: number;
  selected: boolean;
  tabStop: boolean;
  locked: boolean;
  onDown: (e: RPointerEvent, clip: Clip, edge?: "start" | "end") => void;
  onKeyDown: (e: RPointerEvent, clip: Clip, local: number) => void;
}) {
  const t = useTranslations("editor");
  const left = (clip.start / 1_000_000) * zoom;
  const w = Math.max(4, (clip.duration / 1_000_000) * zoom);
  const isAudio = media?.kind === "audio";
  const name =
    clip.type === "media"
      ? (media?.name ?? t("timeline.missing"))
      : clip.type === "text" || clip.type === "caption"
        ? clip.text || t("panels.text")
        : clip.type === "shape"
          ? t(`shapes.${clip.shape}`)
          : clip.type === "adjustment"
            ? t("adjustment.title")
            : clip.element.kind === "emoji"
              ? clip.element.char
              : clip.element.kind === "icon"
                ? clip.element.name
                : t(`elements.${clip.element.kind}`);
  const Icon =
    clip.type === "text"
      ? Type
      : clip.type === "caption"
        ? Captions
        : clip.type === "adjustment"
          ? SlidersHorizontal
          : clip.type === "shape"
            ? Shapes
            : clip.type === "element"
              ? Sparkles
              : isAudio
                ? Music
                : media?.kind === "image"
                  ? ImageIcon
                  : Film;
  const tone =
    clip.type === "text" || clip.type === "caption"
      ? "bg-sunset-3/35"
      : clip.type === "adjustment"
        ? "bg-surface/15"
        : clip.type === "shape" || clip.type === "element"
          ? "bg-sunset-1/35"
          : isAudio
            ? "bg-success/30"
            : "bg-sunset-2/25";
  const keys = selected ? keyTimes(clip) : [];
  return (
    <div
      role="button"
      data-clip-id={clip.id}
      tabIndex={tabStop ? 0 : -1}
      aria-roledescription={t("timeline.clipRole")}
      aria-label={t("timeline.clipLabel", { name, start: formatTime(clip.start), end: formatTime(clip.start + clip.duration) })}
      aria-describedby="timeline-keys-help"
      aria-pressed={selected}
      onPointerDown={(e) => onDown(e, clip)}
      onKeyDown={(e) => onClipKeyDown(e, clip)}
      onFocus={(e) => {
        // Keyboard focus selects the clip, so S, Delete and the inspector act on it. Clicks select on pointer down.
        if (!selected && e.currentTarget.matches(":focus-visible")) useEditor.getState().select([clip.id]);
      }}
      className={cn(
        "group absolute top-1 bottom-1 overflow-hidden rounded-[8px] border text-surface select-none",
        locked ? "cursor-not-allowed" : "cursor-grab active:cursor-grabbing",
        tone,
        selected ? "border-surface ring-2 ring-sunset-2" : "border-surface/15 hover:border-surface/40",
        clip.groupId && !selected && "border-dashed border-surface/40",
      )}
      style={{ left, width: w }}
    >
      {clip.type === "media" && media && !isAudio && media.kind !== "sequence" ? <Filmstrip clip={clip} media={media} width={w} height={height - 8} /> : null}
      {clip.type === "media" && media?.kind === "sequence" ? <span className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_8px,color-mix(in_oklab,var(--surface)_8%,transparent)_8px_16px)]" /> : null}
      {clip.type === "media" && media && media.kind !== "sequence" && (isAudio || (media.hasAudio && !clip.audioMuted)) ? <Waveform clip={clip} media={media} width={w} height={isAudio ? height - 8 : 16} /> : null}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-1 bg-gradient-to-b from-ink/70 to-transparent px-1.5 py-0.5 text-[10px] font-medium">
        <Icon className="size-3 shrink-0" aria-hidden="true" />
        <span className="truncate">{name}</span>
        {clip.type === "media" && clip.reversed ? <span className="shrink-0 rounded bg-ink/60 px-1">{t("reverse.badge")}</span> : null}
        {clip.type === "media" && clip.stabilize && clip.stabilize.mediaId === clip.mediaId ? <span className="shrink-0 rounded bg-ink/60 px-1">{t("smart.stabilize.badge")}</span> : null}
        {clip.type === "media" && (clip.speed !== 1 || clip.speedCurve) ? <span className="ms-auto shrink-0 rounded bg-ink/60 px-1">{clip.speedCurve ? t("speed.badge") : `${Math.round(clip.speed * 100) / 100}x`}</span> : null}
      </div>
      {clip.transitionIn ? <span className="pointer-events-none absolute inset-y-0 start-0 w-2 bg-surface/60" title={t(`transitions.${clip.transitionIn.type}`)} /> : null}
      {keys.map((k) => (
        <span
          key={k}
          role="presentation"
          title={t("keys.drag")}
          onPointerDown={(e) => !locked && onKeyDown(e, clip, k)}
          className="absolute bottom-0.5 z-10 size-2.5 -translate-x-1/2 rotate-45 cursor-ew-resize rounded-[2px] border border-ink bg-sunset-1"
          style={{ left: (k / 1_000_000) * zoom }}
        />
      ))}
      {!locked ? (
        <>
          <span aria-hidden="true" onPointerDown={(e) => onDown(e, clip, "start")} className="absolute inset-y-0 start-0 w-2 cursor-ew-resize bg-surface/0 group-hover:bg-surface/40" />
          <span aria-hidden="true" onPointerDown={(e) => onDown(e, clip, "end")} className="absolute inset-y-0 end-0 w-2 cursor-ew-resize bg-surface/0 group-hover:bg-surface/40" />
        </>
      ) : null}
    </div>
  );
});

function Filmstrip({ clip, media, width, height }: { clip: Extract<Clip, { type: "media" }>; media: MediaItem; width: number; height: number }) {
  const [thumbs, setThumbs] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    void getRuntime()
      .thumbnails(media, media.kind === "image" ? 1 : 12)
      .then((u) => alive && setThumbs(u));
    return () => {
      alive = false;
    };
  }, [media]);
  const tileW = Math.max(24, (height * (media.width || 16)) / (media.height || 9));
  const slots = useMemo(() => Math.min(200, Math.ceil(width / tileW)), [width, tileW]);
  if (!thumbs.length) return null;
  return (
    <div className="pointer-events-none absolute inset-0 flex overflow-hidden opacity-80">
      {Array.from({ length: slots }, (_, i) => {
        let idx = 0;
        if (thumbs.length > 1 && media.duration > 0) {
          const local = (((i + 0.5) * tileW) / Math.max(1, width)) * clip.duration;
          const tt = clip.in + sourceOffset(clip, local);
          idx = Math.min(thumbs.length - 1, Math.max(0, Math.floor((tt / media.duration) * thumbs.length)));
        }
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={thumbs[idx]} alt="" draggable={false} className="h-full shrink-0 object-cover" style={{ width: tileW }} />
        );
      })}
    </div>
  );
}

function Waveform({ clip, media, width, height }: { clip: Extract<Clip, { type: "media" }>; media: MediaItem; width: number; height: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [peaks, setPeaks] = useState<Float32Array | null>(null);
  useEffect(() => {
    let alive = true;
    void getRuntime()
      .waveform(media)
      .then((p) => alive && setPeaks(p));
    return () => {
      alive = false;
    };
  }, [media]);
  useEffect(() => {
    const c = ref.current;
    if (!c || !peaks) return;
    const w = Math.min(8000, Math.max(1, Math.round(width)));
    c.width = w;
    c.height = height;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, w, height);
    ctx.fillStyle = getComputedStyle(c).color;
    const perSecond = 25;
    for (let x = 0; x < w; x++) {
      const local = (x / w) * clip.duration;
      const src = (clip.in + sourceOffset(clip, local)) / 1_000_000;
      const vol = clip.keyframes.volume?.length ? 1 : clip.volume;
      const v = Math.min(1, (peaks[Math.floor(src * perSecond)] ?? 0) * vol);
      const bar = Math.max(1, v * height);
      ctx.fillRect(x, height - bar, 1, bar);
    }
  }, [peaks, width, height, clip]);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 text-surface/70" style={{ height, width: "100%" }} />;
}
