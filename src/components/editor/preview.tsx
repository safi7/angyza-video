"use client";

import { ChevronFirst, ChevronLast, Grid3x3, Pause, Play, Smartphone, StepBack, StepForward, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { seek, stepFrames, togglePlay } from "@/editor/actions";
import { setPlayer, getPlayer } from "@/editor/player-ref";
import { getRuntime } from "@/editor/session";
import { useEditor } from "@/editor/store";
import { Player } from "@/engine/player";
import { Renderer } from "@/engine/render/renderer";
import { setKeyframe, setValue, valueOf } from "@/engine/keyframes";
import { SAFE_AREAS } from "@/engine/presets";
import { clipEnd, projectDuration, withGroups } from "@/engine/timeline";
import type { Clip } from "@/engine/types";
import { trackEdit, trackVideo } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { formatTime, IconButton } from "./controls";
import { TrackPicker } from "./track-picker";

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
    player.setProxies(useEditor.getState().proxies);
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
  useLayoutEffect(() => {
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
          <Guides />
          {!empty && box.w > 0 ? <TransformOverlay boxW={box.w} boxH={box.h} tick={tick} /> : null}
          {!empty && box.w > 0 ? <TrackPicker boxW={box.w} boxH={box.h} /> : null}
          <Countdown />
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
        <span className="ms-3 text-xs whitespace-nowrap text-surface/80 tabular-nums">
          {formatTime(time, project?.settings.fps, true)} <span className="text-surface/65">/ {formatTime(duration, project?.settings.fps, true)}</span>
        </span>
        {project ? (
          <span className="ms-auto hidden items-center gap-1 text-xs text-surface/50 tabular-nums sm:flex">
            <ProxyChip />
            <GuideButtons />
            {project.settings.width}×{project.settings.height} · {project.settings.fps} fps
          </span>
        ) : null}
      </div>
    </div>
  );
}

type Drag =
  | { mode: "move"; id: string; startX: number; startY: number; x0: number; y0: number; group?: { id: string; x: number; y: number }[] }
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

  // One clip, or one group: handles go on the first selected clip that is on screen now.
  const selected = project ? project.clips.filter((c) => selection.includes(c.id)) : [];
  const oneGroup = selected.length > 1 && selected[0]!.groupId && selected.every((c) => c.groupId === selected[0]!.groupId);
  const id = selection.length === 1 ? selection[0]! : oneGroup ? (selected.find((c) => time >= c.start && time < clipEnd(c))?.id ?? null) : null;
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
      const now = useEditor.getState().time;
      useEditor.getState().update(
        (draft) => {
          const c = draft.clips.find((x) => x.id === d.id) as Clip | undefined;
          if (!c) return;
          const local = Math.min(Math.max(0, now - c.start), c.duration);
          // Animated properties get a key at the playhead; others change for the whole clip.
          const put = (path: string, v: number) => (c.keyframes[path]?.length ? setKeyframe(c, path, local, v) : setValue(c, path, v));
          if (d.mode === "move") {
            let x = d.x0 + (px - d.startX);
            let y = d.y0 + (py - d.startY);
            // Snap to the centre lines.
            if (Math.abs(x - 0.5) < 0.012) x = 0.5;
            if (Math.abs(y - 0.5) < 0.012) y = 0.5;
            put("x", x);
            put("y", y);
            // Grouped clips follow.
            for (const o of draft.clips) {
              if (o.id === c.id || !c.groupId || o.groupId !== c.groupId) continue;
              const base = d.group?.find((g) => g.id === o.id);
              if (!base) continue;
              o.transform.x = base.x + (x - d.x0);
              o.transform.y = base.y + (y - d.y0);
            }
          } else if (d.mode === "scale") {
            const dist = Math.hypot((px - d.cx) * r.width, (py - d.cy) * r.height);
            put("scale", Math.max(0.05, Math.min(10, (d.s0 * dist) / Math.max(1, d.d0))));
          } else {
            const a = (Math.atan2((py - d.cy) * r.height, (px - d.cx) * r.width) * 180) / Math.PI + 90;
            let rot = ((a + 540) % 360) - 180;
            for (const snap of [-180, -90, 0, 90, 180]) if (Math.abs(rot - snap) < 3) rot = snap;
            put("rotation", Math.round(rot * 10) / 10);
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
  const local = Math.min(Math.max(0, time - clip.start), clip.duration);
  const tx = valueOf(clip, "x", local) ?? clip.transform.x;
  const ty = valueOf(clip, "y", local) ?? clip.transform.y;
  const ts = valueOf(clip, "scale", local) ?? clip.transform.scale;
  const tr = valueOf(clip, "rotation", local) ?? clip.transform.rotation;
  const w = (boxInfo.w / W) * boxW;
  const h = (boxInfo.h / H) * boxH;
  const cx = tx * boxW;
  const cy = (clip.type === "caption" ? (project.tracks.find((x) => x.id === clip.trackId)?.captionStyle?.y ?? 0.84) + (ty - 0.5) : ty) * boxH;

  const start = (mode: Drag["mode"], e: RPointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    useEditor.getState().beginGesture();
    const group = withGroups(project, [clip.id])
      .filter((id) => id !== clip.id)
      .map((id) => project.clips.find((c) => c.id === id)!)
      .map((c) => ({ id: c.id, x: c.transform.x, y: c.transform.y }));
    if (mode === "move") drag.current = { mode, id: clip.id, startX: px, startY: py, x0: tx, y0: ty, group };
    else if (mode === "scale") drag.current = { mode, id: clip.id, cx: tx, cy: ty, d0: Math.hypot((px - tx) * r.width, (py - ty) * r.height), s0: ts };
    else drag.current = { mode, id: clip.id, cx: tx, cy: ty };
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
        style={{ left: cx - w / 2, top: cy - h / 2, width: w, height: h, transform: `rotate(${tr}deg)` }}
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
        const visualTracks = project.tracks.filter((tr) => tr.kind !== "audio" && !tr.hidden && !tr.locked).map((tr) => tr.id);
        for (const trackId of visualTracks) {
          const c = project.clips.find((x) => x.trackId === trackId && time >= x.start && time < clipEnd(x));
          if (c) {
            useEditor.getState().select(withGroups(project, [c.id]));
            return;
          }
        }
      }}
    />
  );
}

/** Safe-area and grid guides (preview only, never exported). */
function Guides() {
  const safe = useEditor((s) => s.safeArea);
  const grid = useEditor((s) => s.grid);
  const t = useTranslations("editor");
  if (safe === "none" && grid === "none") return null;
  const a = safe !== "none" ? SAFE_AREAS[safe] : null;
  return (
    <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
      {grid === "thirds" ? (
        <>
          {[1 / 3, 2 / 3].map((f) => (
            <span key={`v${f}`} className="absolute inset-y-0 w-px bg-surface/40" style={{ left: `${f * 100}%` }} />
          ))}
          {[1 / 3, 2 / 3].map((f) => (
            <span key={`h${f}`} className="absolute inset-x-0 h-px bg-surface/40" style={{ top: `${f * 100}%` }} />
          ))}
        </>
      ) : null}
      {grid === "title-safe" ? (
        <>
          <span className="absolute border border-dashed border-surface/40" style={{ inset: "5%" }} />
          <span className="absolute border border-dashed border-sunset-1/60" style={{ inset: "10%" }} />
        </>
      ) : null}
      {a ? (
        <>
          <span className="absolute inset-x-0 top-0 bg-error/25" style={{ height: `${a.top * 100}%` }} />
          <span className="absolute inset-x-0 bottom-0 bg-error/25" style={{ height: `${a.bottom * 100}%` }} />
          <span className="absolute end-0 bg-error/25" style={{ top: `${a.top * 100}%`, bottom: `${a.bottom * 100}%`, width: `${a.right * 100}%` }} />
          <span className="absolute start-0 bg-error/15" style={{ top: `${a.top * 100}%`, bottom: `${a.bottom * 100}%`, width: `${a.left * 100}%` }} />
          <span className="absolute start-2 bottom-2 rounded bg-ink/70 px-1.5 py-0.5 text-[10px] text-surface">{t("guides.safeLabel")}</span>
        </>
      ) : null}
    </div>
  );
}

function GuideButtons() {
  const t = useTranslations("editor");
  const safe = useEditor((s) => s.safeArea);
  const grid = useEditor((s) => s.grid);
  const nextSafe = { none: "tiktok", tiktok: "reels", reels: "shorts", shorts: "none" } as const;
  const nextGrid = { none: "thirds", thirds: "title-safe", "title-safe": "none" } as const;
  return (
    <>
      <IconButton
        icon={Smartphone}
        size="sm"
        active={safe !== "none"}
        label={safe === "none" ? t("guides.safe") : t("guides.safeOn", { name: t(`guides.platform.${safe}`) })}
        onClick={() => useEditor.setState({ safeArea: nextSafe[safe] })}
      />
      <IconButton icon={Grid3x3} size="sm" active={grid !== "none"} label={grid === "none" ? t("guides.grid") : t(`guides.${grid}`)} onClick={() => useEditor.setState({ grid: nextGrid[grid] })} />
      <span className="mx-1 h-4 w-px bg-night-border" />
    </>
  );
}

/** 3-2-1 before a voice over starts. */
function Countdown() {
  const rec = useEditor((s) => s.recording);
  if (!rec || rec.countdown <= 0) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-ink/50" role="status">
      <span className="text-7xl font-semibold text-surface tabular-nums">{rec.countdown}</span>
    </div>
  );
}

/** Small chip while light copies of big videos are being made. */
function ProxyChip() {
  const t = useTranslations("editor");
  const job = useEditor((s) => s.proxyJob);
  if (!job) return null;
  return (
    <span data-proxy-chip className="me-2 rounded-pill border border-night-border px-2 py-0.5 text-[11px] text-surface/75" title={t("proxy.hint")}>
      {t("proxy.chip", { percent: Math.round(job.progress * 100) })}
    </span>
  );
}
