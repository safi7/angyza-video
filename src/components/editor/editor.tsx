"use client";

import { AlertTriangle, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { TASK_TOOLS, type TaskTool } from "@/content/types";
import {
  addMarkerAtPlayhead,
  addTemplate,
  copySelected,
  duplicateSelected,
  groupSelected,
  jumpKeyframe,
  jumpMarker,
  paste,
  placeLogo,
  removeSelected,
  seek,
  selectAfterPlayhead,
  selectAll,
  setCanvas,
  split,
  stepFrames,
  togglePlay,
  ungroupSelected,
  breakApartSelected,
  compoundSelected,
} from "@/editor/actions";
import { getPlayer } from "@/editor/player-ref";
import { importFiles, loadProjectFonts, openProjectMedia, relinkFiles, saveNow, scheduleSave, type ImportFailure } from "@/editor/session";
import { TEMPLATE_IDS, type TemplateId } from "@/engine/templates";
import { useEditor, type PanelId, type TrimMode } from "@/editor/store";
import { RATIOS, sizeFor } from "@/engine/presets";
import { loadProject } from "@/engine/storage/projects";
import { createProject, projectDuration } from "@/engine/timeline";
import type { MediaItem } from "@/engine/types";
import { DEFAULT_BACKGROUND } from "@/config/video-palette";
import { deviceClass, trackVideo } from "@/lib/analytics";
import { hasSessionCookie } from "@/lib/supabase/cookie";
import { openCloud } from "@/editor/cloud";
import { addLibraryById } from "@/editor/library";
import { TaskCard, ShortcutsDialog, TopBar } from "./chrome";
import { ExportDialog, preloadEditorParts } from "./lazy";
import { Inspector } from "./inspector";
import { MobileBar, Sheet } from "./mobile";
import { useLayout } from "./use-layout";
import { Preview } from "./preview";
import { SidePanel } from "./side-panel";
import { Timeline } from "./timeline";

const VIDEO_ACCEPT = "video/*,image/*,audio/*,.mkv,.mov,.heic,.heif";
const AUDIO_ACCEPT = "audio/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac,video/*";

function supported() {
  return typeof window !== "undefined" && "VideoDecoder" in window && "VideoEncoder" in window && "AudioDecoder" in window && typeof OffscreenCanvas !== "undefined";
}

export function Editor() {
  const t = useTranslations("editor");
  const params = useSearchParams();
  const project = useEditor((s) => s.project);
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const audioInput = useRef<HTMLInputElement>(null);
  const [ok, setOk] = useState<boolean | null>(null);
  const [missing, setMissing] = useState<MediaItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const [timelineH, setTimelineH] = useState(300);
  const layout = useLayout();
  // The export dialog loads the first time it opens, then stays mounted (it keeps the chosen settings).
  const exportOpen = useEditor((s) => s.exportOpen);
  const [exportUsed, setExportUsed] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (exportOpen) setExportUsed(true);
  }, [exportOpen]);
  useEffect(() => preloadEditorParts(), []);

  // Load or create the project once (the ref stops React's development double run from doing it twice).
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const can = supported();
    setOk(can);
    if (!can) {
      trackVideo("video_error", { code: "no-webcodecs", area: "editor" });
      return;
    }
    const toolParam = params.get("tool") ?? "edit";
    const tool: TaskTool = (TASK_TOOLS as readonly string[]).includes(toolParam) ? (toolParam as TaskTool) : "edit";
    const ratioParam = params.get("ratio");
    const cloudParam = params.get("cloud");
    let projectId = params.get("project");
    const authenticated = hasSessionCookie(document.cookie.split("; ").map((c) => c.split("=")[0]!));
    trackVideo("video_editor_opened", { entry: params.get("from") ?? (document.referrer.includes("angyza.com") ? "hub" : toolParam !== "edit" ? "task_page" : "direct"), tool, authenticated });

    (async () => {
      if (cloudParam) {
        // A cloud project (from /projects on another device): copy it into this browser, then open it as usual.
        const localId = await openCloud(cloudParam);
        if (localId) {
          projectId = localId;
          const url = new URL(window.location.href);
          url.searchParams.delete("cloud");
          url.searchParams.set("project", localId);
          window.history.replaceState(null, "", url);
        } else toast({ tone: "error", title: t("cloud.openFailed") });
      }
      let p = projectId ? await loadProject(projectId).catch(() => null) : null;
      if (p) {
        await loadProjectFonts(p);
        useEditor.getState().load(p);
        trackVideo("video_project_opened", { storage: "local" });
        const gone = await openProjectMedia(p);
        setMissing(gone);
        getPlayer()?.setProject(p);
      } else {
        const r = RATIOS.find((x) => x.id === ratioParam) ?? RATIOS[0]!;
        const size = sizeFor(r.w, r.h, 1080);
        p = createProject({ ...size, fps: 30, ratioId: r.id, background: { kind: "color", color: DEFAULT_BACKGROUND } }, t("untitled"));
        useEditor.getState().load(p);
        if (ratioParam) useEditor.setState({ canvasChosen: true });
        trackVideo("video_project_created", { ratio: r.id, resolution: 1080, fps: 30, source: "blank" });
        // The address keeps the project id so a reload reopens it.
        const url = new URL(window.location.href);
        url.searchParams.set("project", p.id);
        window.history.replaceState(null, "", url);
      }
      const PANEL: Partial<Record<TaskTool, PanelId>> = {
        "add-text": "text",
        "add-music": "audio",
        "add-subtitles": "captions",
        filters: "filters",
        blur: "effects",
        "split-screen": "effects",
        pip: "effects",
        transitions: "transitions",
        "screen-recorder": "record",
        "webcam-recorder": "record",
        "voice-over": "record",
        templates: "templates",
        "text-to-speech": "audio",
        "free-music": "audio",
        "sound-effects": "audio",
      };
      const panel = PANEL[tool] ?? "media";
      if (tool === "tiktok" || tool === "reels" || tool === "shorts") {
        if (!projectId) setCanvas({ platform: tool });
        useEditor.setState({ safeArea: tool });
      }
      const templateParam = params.get("template");
      if (!projectId && templateParam && (TEMPLATE_IDS as readonly string[]).includes(templateParam)) {
        const id = templateParam as TemplateId;
        addTemplate(id, { title: t(`templates.${id}.title`), subtitle: t(`templates.${id}.subtitle`), extra: t(`templates.${id}.extra`), button: t(`templates.${id}.button`) });
        useEditor.getState().select([]);
      }
      const exportPreset =
        tool === "to-gif" ? { kind: "gif" as const } : tool === "to-mp3" ? { kind: "audio" as const, format: "mp3" } : tool === "compress" ? { kind: "video" as const, compress: true } : tool === "convert" ? { kind: "video" as const } : {};
      useEditor.setState({ tool, panel, exportPreset });
      // Time to interactive: from the start of navigation to the project open and painted (PRD 12, P75 < 2.5 s).
      requestAnimationFrame(() =>
        setTimeout(() => trackVideo("video_editor_ready", { metric: "ready", metric_value: Math.round(performance.now()), device: deviceClass(), storage: projectId ? "local" : "new" }), 0),
      );
      const libraryParam = params.get("library");
      if (libraryParam) {
        // Opened from Angyza AI ("Edit in AngCut"): add that Library item and show the Library.
        useEditor.setState({ panel: "library" });
        const added = await addLibraryById(libraryParam);
        if (!added) toast({ tone: "error", title: t("library.addFailed") });
        const url = new URL(window.location.href);
        url.searchParams.delete("library");
        window.history.replaceState(null, "", url);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Autosave every change; save right away when the tab hides.
  useEffect(() => {
    const unsub = useEditor.subscribe((s, prev) => {
      // Save after each change, and when a drag ends (its changes were skipped while it ran).
      if (s.project && !s.gestureBase && (s.project !== prev.project || prev.gestureBase)) scheduleSave(s.project);
    });
    const flush = () => {
      const p = useEditor.getState().project;
      if (p && document.visibilityState === "hidden") void saveNow(p);
    };
    document.addEventListener("visibilitychange", flush);
    return () => {
      unsub();
      document.removeEventListener("visibilitychange", flush);
    };
  }, []);

  // Task modes act on the first clip once there is one.
  useEffect(() => {
    return useEditor.subscribe((s, prev) => {
      const before = prev.project?.clips.length ?? 0;
      const after = s.project?.clips.length ?? 0;
      if (before !== 0 || after === 0 || !s.project) return;
      const first = [...s.project.clips].sort((a, b) => a.start - b.start)[0]!;
      if (["crop", "rotate", "speed", "trim", "cut", "reverse", "loop", "green-screen", "filters", "keyframes", "blur", "stabilize", "motion-track"].includes(s.tool)) useEditor.getState().select([first.id]);
      if (s.tool === "mute") {
        useEditor.getState().update((d) => {
          for (const c of d.clips) if (c.type === "media") c.audioMuted = true;
        });
        trackVideo("video_tool_used", { tool: "mute" });
      }
    });
  }, []);

  const logoInput = useRef<HTMLInputElement>(null);
  const onLogo = async (files: FileList | null) => {
    if (!files?.length) return;
    const before = new Set(useEditor.getState().project?.media.map((m) => m.id));
    showFailures(await importFiles([...files], { addToTimeline: false }));
    const added = useEditor.getState().project?.media.find((m) => !before.has(m.id) && m.kind === "image");
    if (added) placeLogo(added.id);
  };

  const showFailures = (failures: ImportFailure[]) => {
    for (const f of failures.slice(0, 3)) toast({ tone: "error", title: t(`import.errors.${f.reason}`), description: f.name });
  };

  const onFiles = async (files: FileList | File[] | null) => {
    if (!files || !files.length) return;
    showFailures(await importFiles([...files]));
  };

  // Browsers without private file storage (some private windows) keep files only until the tab closes: say so once.
  useEffect(() => {
    return useEditor.subscribe((s, prev) => {
      if (s.memoryOnly && !prev.memoryOnly) toast({ tone: "info", title: t("storage.memoryOnly"), description: t("storage.memoryOnlyHint") });
    });
  }, [t, toast]);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable=true]")) return;
      const mod = e.metaKey || e.ctrlKey;
      const s = useEditor.getState();
      if (s.exportOpen) return;
      const k = e.key;
      const handled = () => e.preventDefault();
      if (k === " " ) return handled(), togglePlay();
      if (mod && k.toLowerCase() === "z") return handled(), e.shiftKey ? s.redo() : s.undo();
      if (mod && k.toLowerCase() === "y") return handled(), s.redo();
      if (mod && k.toLowerCase() === "c") return handled(), copySelected();
      if (mod && k.toLowerCase() === "v") return handled(), paste();
      if (mod && k.toLowerCase() === "d") return handled(), duplicateSelected();
      if (mod && k.toLowerCase() === "a") return handled(), selectAll();
      if (mod && k.toLowerCase() === "e") return handled(), useEditor.setState({ exportOpen: true });
      if (mod && k.toLowerCase() === "g") return handled(), e.shiftKey ? ungroupSelected() : groupSelected();
      if (e.altKey && !mod && e.code === "KeyG") return handled(), breakApartSelected() || compoundSelected(t("compound.name"));
      if (mod) return;
      if (e.altKey && k === "ArrowLeft") return handled(), jumpKeyframe(-1);
      if (e.altKey && k === "ArrowRight") return handled(), jumpKeyframe(1);
      if (e.shiftKey && (k === "A" || k === "a")) return handled(), selectAfterPlayhead();
      if (k === "m" || k === "M") return handled(), addMarkerAtPlayhead();
      if (k === "[") return handled(), jumpMarker(-1);
      if (k === "]") return handled(), jumpMarker(1);
      const MODE_KEYS: Record<string, TrimMode> = { v: "select", b: "ripple", r: "roll", y: "slip", u: "slide" };
      if (MODE_KEYS[k.toLowerCase()]) return handled(), useEditor.setState({ trimMode: MODE_KEYS[k.toLowerCase()]! });
      if (k === "j" || k === "J") return handled(), stepFrames(-Math.round((s.project?.settings.fps ?? 30) / 2));
      if (k === "s" || k === "S") {
        handled();
        if (!split()) toast({ title: t("timeline.splitMiss"), description: t("timeline.splitMissHint") });
        return;
      }
      if (k === "Delete" || k === "Backspace") return handled(), removeSelected(e.shiftKey);
      if (k === "ArrowLeft") return handled(), e.shiftKey ? seek(s.time - 1_000_000) : stepFrames(-1);
      if (k === "ArrowRight") return handled(), e.shiftKey ? seek(s.time + 1_000_000) : stepFrames(1);
      if (k === "Home") return handled(), seek(0);
      if (k === "End") return handled(), s.project && seek(projectDuration(s.project));
      if (k === "k" || k === "K") return handled(), getPlayer()?.pause();
      if (k === "l" || k === "L") return handled(), void getPlayer()?.play();
      if (k === "n" || k === "N") return handled(), useEditor.setState({ snapping: !s.snapping });
      if (k === "+" || k === "=") return handled(), useEditor.setState({ zoom: Math.min(600, s.zoom * 1.4) });
      if (k === "-" || k === "_") return handled(), useEditor.setState({ zoom: Math.max(4, s.zoom / 1.4) });
      if (k === "i" || k === "I") return handled(), useEditor.setState({ inPoint: s.time });
      if (k === "o" || k === "O") return handled(), useEditor.setState({ outPoint: s.time });
      if (k === "?") return handled(), useEditor.setState({ shortcutsOpen: true });
      if (k === "Escape") return useEditor.getState().select([]), useEditor.setState({ shortcutsOpen: false });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [t, toast]);

  if (ok === false) {
    return (
      <div className="sunset-night grid min-h-dvh place-items-center p-6 text-center">
        <div className="max-w-md">
          <AlertTriangle className="mx-auto size-10 text-sunset-1" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-semibold">{t("unsupported.title")}</h1>
          <p className="mt-3 text-surface/75">{t("unsupported.body")}</p>
        </div>
      </div>
    );
  }

  if (!project) return <div className="min-h-dvh bg-night" aria-busy="true" />;

  return (
    <div
      className="flex h-dvh flex-col overflow-hidden bg-night text-surface"
      onDragOver={(e) => {
        if ([...e.dataTransfer.types].includes("Files")) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragging(false);
      }}
      onDrop={(e) => {
        setDragging(false);
        if (e.defaultPrevented) return;
        if (e.dataTransfer.files.length) {
          e.preventDefault();
          void onFiles(e.dataTransfer.files);
        }
      }}
    >
      <TopBar />
      {missing.length ? <MissingMedia items={missing} onDone={(id) => setMissing((m) => m.filter((x) => x.id !== id))} /> : null}
      <div className="flex min-h-0 flex-1">
        <SidePanel onPickFiles={() => fileInput.current?.click()} onPickAudio={() => audioInput.current?.click()} />
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          <Preview onPickFiles={() => fileInput.current?.click()} />
          <TaskCard onPickLogo={() => logoInput.current?.click()} />
        </div>
        <Inspector />
      </div>
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label={t("timeline.resize")}
        className="hidden h-1.5 shrink-0 cursor-row-resize md:block bg-night-border/60 hover:bg-sunset-2/60"
        onPointerDown={(e) => {
          const startY = e.clientY;
          const startH = timelineH;
          const move = (ev: PointerEvent) => setTimelineH(Math.min(window.innerHeight * 0.7, Math.max(160, startH - (ev.clientY - startY))));
          const up = () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
          };
          window.addEventListener("pointermove", move);
          window.addEventListener("pointerup", up);
        }}
      />
      <div style={{ height: layout === "phone" ? "clamp(180px, 36dvh, 300px)" : timelineH }} className="shrink-0">
        <Timeline />
      </div>
      <MobileBar />
      <Sheet layout={layout} onPickFiles={() => fileInput.current?.click()} onPickAudio={() => audioInput.current?.click()} />
      <input ref={fileInput} type="file" multiple accept={VIDEO_ACCEPT} className="hidden" onChange={(e) => (void onFiles(e.target.files), (e.target.value = ""))} />
      <input ref={audioInput} type="file" multiple accept={AUDIO_ACCEPT} className="hidden" onChange={(e) => (void onFiles(e.target.files), (e.target.value = ""))} />
      <input ref={logoInput} type="file" accept="image/*,.svg,.heic" className="hidden" onChange={(e) => (void onLogo(e.target.files), (e.target.value = ""))} />
      {dragging ? (
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-overlay">
          <div className="flex flex-col items-center gap-3 rounded-[20px] border-2 border-dashed border-sunset-2 bg-night-raised px-10 py-8">
            <Upload className="size-8 text-sunset-1" aria-hidden="true" />
            <p className="text-lg font-semibold">{t("dropHere")}</p>
          </div>
        </div>
      ) : null}
      {exportUsed ? <ExportDialog /> : null}
      <ShortcutsDialog />
    </div>
  );
}

function MissingMedia({ items, onDone }: { items: MediaItem[]; onDone: (id: string) => void }) {
  const t = useTranslations("editor");
  const toast = useToast();
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-warning/40 bg-warning/15 px-4 py-2 text-xs">
      <AlertTriangle className="size-4 text-warning" aria-hidden="true" />
      <span>{t("missing.body", { n: items.length })}</span>
      <label className="cursor-pointer rounded-pill bg-surface/15 px-2.5 py-1 font-semibold hover:bg-surface/25">
        {t("missing.findAll")}
        <input
          type="file"
          multiple
          className="hidden"
          onChange={async (e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            if (!files.length) return;
            const { linked, rejected } = await relinkFiles(items, files);
            linked.forEach(onDone);
            if (rejected.length) toast({ tone: "error", title: t("missing.mismatch", { n: rejected.length }), description: rejected.slice(0, 3).join(", ") });
            const p = useEditor.getState().project;
            if (p && linked.length) getPlayer()?.setProject({ ...p });
          }}
        />
      </label>
      {items.slice(0, 4).map((m) => (
        <span key={m.id} className="rounded-pill border border-surface/30 px-2.5 py-1" title={m.name}>
          {m.name.length > 28 ? `${m.name.slice(0, 26)}…` : m.name}
        </span>
      ))}
      {items.length > 4 ? <span className="text-surface/60">+{items.length - 4}</span> : null}
    </div>
  );
}
