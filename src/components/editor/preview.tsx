"use client";

import { ChevronFirst, ChevronLast, Pause, Play, StepBack, StepForward, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { seek, stepFrames, togglePlay } from "@/editor/actions";
import { setPlayer, getPlayer } from "@/editor/player-ref";
import { getRuntime } from "@/editor/session";
import { useEditor } from "@/editor/store";
import { Player } from "@/engine/player";
import { Renderer } from "@/engine/render/renderer";
import { clipEnd, projectDuration } from "@/engine/timeline";
import { trackEdit, trackVideo } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { formatTime, IconButton } from "./controls";

/** Longest side of the preview canvas. Export always renders at full size. */
const PREVIEW_MAX = 1280;

export function Preview({ onPickFiles }: { onPickFiles: () => void }) {
  const t = useTranslations("editor");
  const project = useEditor((s) => s.project);
  const playing = useEditor((s) => s.playing);
  const time = useEditor((s) => s.time);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [tick, setTick] = useState(0);
  const [failed, setFailed] = useState(false);

  // Player lifetime.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer: Renderer;
    try {
      renderer = new Renderer(canvas);
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailed(true);
      trackVideo("video_error", { code: "webgl2", area: "preview" });
      return;
    }
    let lastTimeSet = 0;
    const player = new Player(renderer, getRuntime(), {
      onTime: (tt) => {
        // Throttle store updates while playing (the timeline playhead reads it).
        const now = performance.now();
        if (now - lastTimeSet > 33 || !player.isPlaying) {
          lastTimeSet = now;
          useEditor.setState({ time: tt });
        }
      },
      onPlayingChange: (p) => useEditor.setState({ playing: p }),
      onRendered: () => setTick((x) => (x + 1) % 1_000_000),
    });
    setPlayer(player);
    const p = useEditor.getState().project;
    if (p) player.setProject(p);
    const unsub = useEditor.subscribe((s, prev) => {
      if (s.project && s.project !== prev.project) player.setProject(s.project);
    });
    return () => {
      unsub();
      setPlayer(null);
      void player.dispose();
    };
  }, []);

  // Fit the canvas into the available space, keeping the project's shape.
  const settings = project?.settings;
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || !settings) return;
    const fit = () => {
      const r = wrap.getBoundingClientRect();
      const pad = 24;
      const k = Math.min((r.width - pad * 2) / settings.width, (r.height - pad * 2) / settings.height);
      const w = Math.max(32, Math.floor(settings.width * k));
      const h = Math.max(32, Math.floor(settings.height * k));
      setBox({ w, h });
      const player = getPlayer();
      if (player) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const limit = Math.min(1, PREVIEW_MAX / Math.max(settings.width, settings.height), (w * dpr) / settings.width);
        player.renderer.resize(Math.max(2, Math.round((settings.width * limit) / 2) * 2), Math.max(2, Math.round((settings.height * limit) / 2) * 2));
        player.refresh();
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [settings]);

  const duration = project ? projectDuration(project) : 0;
  const empty = !project || project.clips.length === 0;

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div ref={wrapRef} className="relative grid min-h-0 flex-1 place-items-center overflow-hidden bg-night">
        <div className="relative shadow-device" style={{ width: box.w, height: box.h }}>
          <canvas ref={canvasRef} className="block size-full bg-ink" aria-label={t("preview.label")} />
          {!empty && box.w > 0 ? <TransformOverlay boxW={box.w} boxH={box.h} tick={tick} /> : null}
          {empty ? (
            <button
              type="button"
              onClick={onPickFiles}
              className="absolute inset-0 flex flex-col items-center justify-center gap-3 border-2 border-dashed border-surface/20 p-6 text-center text-surface/80 transition-colors hover:border-sunset-2/70 hover:text-surface"
            >
              <span className="icon-tile grid size-12 place-items-center rounded-card">
                <Upload className="size-6" aria-hidden="true" />
              </span>
              <span className="text-base font-semibold">{t("preview.emptyTitle")}</span>
              <span className="max-w-xs text-xs text-surface/60">{t("preview.emptyBody")}</span>
            </button>
          ) : null}
        </div>
        {failed ? <p className="absolute inset-x-0 bottom-4 text-center text-sm text-error">{t("preview.noWebgl")}</p> : null}
      </div>
      <div className="flex h-12 shrink-0 items-center gap-1 border-t border-night-border bg-night-raised px-3" dir="ltr">
        <IconButton icon={ChevronFirst} label={t("transport.start")} onClick={() => seek(0)} size="sm" shortcut="Home" />
        <IconButton icon={StepBack} label={t("transport.prevFrame")} onClick={() => stepFrames(-1)} size="sm" shortcut="←" />
        <button
          type="button"
          onClick={togglePlay}
          disabled={empty}
          aria-label={playing ? t("transport.pause") : t("transport.play")}
          title={`${playing ? t("transport.pause") : t("transport.play")} (Space)`}
          className="bg-sunset-deep mx-1 grid size-9 place-items-center rounded-pill text-surface shadow-brand disabled:opacity-40"
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4 translate-x-px" />}
        </button>
        <IconButton icon={StepForward} label={t("transport.nextFrame")} onClick={() => stepFrames(1)} size="sm" shortcut="→" />
        <IconButton icon={ChevronLast} label={t("transport.end")} onClick={() => seek(duration)} size="sm" shortcut="End" />
        <span className="ms-3 text-xs text-surface/80 tabular-nums">
          {formatTime(time, project?.settings.fps, true)} <span className="text-surface/40">/ {formatTime(duration, project?.settings.fps, true)}</span>
        </span>
        {project ? (
          <span className="ms-auto text-xs text-surface/50 tabular-nums">
            {project.settings.width}×{project.settings.height} · {project.settings.fps} fps
          </span>
        ) : null}
      </div>
    </div>
  );
}

type Drag =
  | { mode: "move"; id: string; startX: number; startY: number; x0: number; y0: number }
  | { mode: "scale"; id: string; cx: number; cy: number; d0: number; s0: number }
  | { mode: "rotate"; id: string; cx: number; cy: number };

/** Move, scale and rotate handles for the selected clip, drawn over the canvas. */
function TransformOverlay({ boxW, boxH, tick }: { boxW: number; boxH: number; tick: number }) {
  const t = useTranslations("editor");
  const project = useEditor((s) => s.project);
  const selection = useEditor((s) => s.selection);
  const time = useEditor((s) => s.time);
  const playing = useEditor((s) => s.playing);
  const drag = useRef<Drag | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  void tick;

  const id = selection.length === 1 ? selection[0]! : null;
  const clip = id && project ? project.clips.find((c) => c.id === id) : null;
  const media = clip?.type === "media" ? project?.media.find((m) => m.id === clip.mediaId) : null;
  const visible = clip && !playing && time >= clip.start && time < clipEnd(clip) && media?.kind !== "audio";
  const boxInfo = clip ? getPlayer()?.renderer.boxes.get(clip.id) : undefined;

  const onPointerMove = useCallback(
    (e: PointerEvent) => {
      const d = drag.current;
      const el = ref.current;
      const p = useEditor.getState().project;
      if (!d || !el || !p) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      useEditor.getState().update(
        (draft) => {
          const c = draft.clips.find((x) => x.id === d.id);
          if (!c) return;
          if (d.mode === "move") {
            let x = d.x0 + (px - d.startX);
            let y = d.y0 + (py - d.startY);
            // Snap to the centre lines.
            if (Math.abs(x - 0.5) < 0.012) x = 0.5;
            if (Math.abs(y - 0.5) < 0.012) y = 0.5;
            c.transform.x = x;
            c.transform.y = y;
          } else if (d.mode === "scale") {
            const dist = Math.hypot((px - d.cx) * r.width, (py - d.cy) * r.height);
            c.transform.scale = Math.max(0.05, Math.min(10, (d.s0 * dist) / Math.max(1, d.d0)));
          } else {
            const a = (Math.atan2((py - d.cy) * r.height, (px - d.cx) * r.width) * 180) / Math.PI + 90;
            let rot = ((a + 540) % 360) - 180;
            for (const snap of [-180, -90, 0, 90, 180]) if (Math.abs(rot - snap) < 3) rot = snap;
            c.transform.rotation = Math.round(rot * 10) / 10;
          }
        },
        { history: false },
      );
    },
    [],
  );

  const onPointerUp = useCallback(() => {
    const d = drag.current;
    drag.current = null;
    useEditor.getState().endGesture();
    if (d) trackEdit(d.mode === "move" ? "position" : d.mode);
  }, []);

  if (!visible || !clip || !boxInfo || !project) {
    // Clicking the canvas with nothing selected picks the top clip under the pointer.
    return <CanvasPicker />;
  }

  const W = project.settings.width;
  const H = project.settings.height;
  const w = (boxInfo.w / W) * boxW;
  const h = (boxInfo.h / H) * boxH;
  const cx = clip.transform.x * boxW;
  const cy = clip.transform.y * boxH;

  const start = (mode: Drag["mode"], e: RPointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    useEditor.getState().beginGesture();
    if (mode === "move") drag.current = { mode, id: clip.id, startX: px, startY: py, x0: clip.transform.x, y0: clip.transform.y };
    else if (mode === "scale")
      drag.current = { mode, id: clip.id, cx: clip.transform.x, cy: clip.transform.y, d0: Math.hypot((px - clip.transform.x) * r.width, (py - clip.transform.y) * r.height), s0: clip.transform.scale };
    else drag.current = { mode, id: clip.id, cx: clip.transform.x, cy: clip.transform.y };
    const listeners = new AbortController();
    window.addEventListener("pointermove", onPointerMove, { signal: listeners.signal });
    window.addEventListener(
      "pointerup",
      () => {
        listeners.abort();
        onPointerUp();
      },
      { signal: listeners.signal },
    );
  };

  const handle = "absolute size-3 rounded-pill border-2 border-surface bg-sunset-2 shadow-card";
  return (
    <div ref={ref} className="absolute inset-0 overflow-visible" onPointerDown={() => useEditor.getState().select([])}>
      <div
        className="absolute cursor-move border border-sunset-2 outline outline-1 outline-ink/40"
        style={{ left: cx - w / 2, top: cy - h / 2, width: w, height: h, transform: `rotate(${clip.transform.rotation}deg)` }}
        onPointerDown={(e) => start("move", e)}
        aria-label={t("preview.moveHandle")}
        role="presentation"
      >
        {(["-top-1.5 -left-1.5", "-top-1.5 -right-1.5", "-bottom-1.5 -left-1.5", "-bottom-1.5 -right-1.5"] as const).map((pos) => (
          <span key={pos} className={cn(handle, pos, "cursor-nwse-resize")} onPointerDown={(e) => start("scale", e)} />
        ))}
        <span className="absolute -top-8 left-1/2 h-6 w-px -translate-x-1/2 bg-sunset-2" />
        <span className={cn(handle, "-top-9 left-1/2 -translate-x-1/2 cursor-grab")} onPointerDown={(e) => start("rotate", e)} title={t("preview.rotateHandle")} />
      </div>
    </div>
  );
}

/** Invisible layer that selects the top-most visual clip at the playhead when the canvas is clicked. */
function CanvasPicker() {
  const project = useEditor((s) => s.project);
  const time = useEditor((s) => s.time);
  return (
    <div
      className="absolute inset-0"
      onPointerDown={() => {
        if (!project) return;
        const visualTracks = project.tracks.filter((tr) => tr.kind === "visual" && !tr.hidden).map((tr) => tr.id);
        for (const trackId of visualTracks) {
          const c = project.clips.find((x) => x.trackId === trackId && time >= x.start && time < clipEnd(x));
          if (c) {
            useEditor.getState().select([c.id]);
            return;
          }
        }
      }}
    />
  );
}
