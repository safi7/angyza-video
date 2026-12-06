"use client";

/**
 * One export at a time, kept outside the dialog so it keeps running when the dialog closes ("keep editing").
 * The export works on a snapshot of the project, so edits made meanwhile don't change the file being written.
 */
import { cuesOf, toSrt, toVtt } from "@/engine/captions";
import { ExportCanceled, ExportError, Exporter, type ExportSettings } from "@/engine/export/export";
import type { Project } from "@/engine/types";
import { deviceClass, durationBucket, firstTime, sizeBucket, speedBucket, trackVideo } from "@/lib/analytics";
import { getRuntime } from "./session";
import { useEditor } from "./store";

let current: Exporter | null = null;

export function fileName(title: string, ext: string) {
  const base = title.replace(/[\\/:*?"<>|]+/g, "").trim().slice(0, 80) || "angcut-video";
  return `${base}.${ext}`;
}

export function download(url: string, name: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
}

function notify(title: string, body: string) {
  try {
    if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.visibilityState === "hidden") new Notification(title, { body, icon: "/brand/icon-192.png" });
  } catch {
    /* not available */
  }
}

/** Ask once for permission to say when a background export is done. */
export async function askNotify() {
  try {
    if (typeof Notification !== "undefined" && Notification.permission === "default") await Notification.requestPermission();
  } catch {
    /* ignore */
  }
}

export function isExporting() {
  return Boolean(current);
}

export type ExportMessages = { done: (size: string) => string; doneTitle: string; error: (reason: string) => string };

function formatBytes(b: number) {
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / 1024 / 1024).toFixed(1)} MB`;
  return `${(b / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export { formatBytes };

/**
 * Start an export. `captionFile` also downloads the captions as SRT or VTT. Resolves when it finishes, fails or is
 * cancelled; progress and the result live in the store (`exportJob`).
 */
export async function startExport(project: Project, settings: ExportSettings, label: string, msg: ExportMessages, captionFile: "none" | "srt" | "vtt" = "none") {
  if (current) return;
  const ex = new Exporter(getRuntime());
  current = ex;
  const set = (job: Partial<NonNullable<ReturnType<typeof useEditor.getState>["exportJob"]>>) =>
    useEditor.setState((s) => ({ exportJob: { phase: "running", progress: 0, label, background: false, ...s.exportJob, ...job } }));
  useEditor.setState({ exportJob: { phase: "running", progress: 0, label, background: false } });
  const from = "from" in settings ? settings.from : settings.at;
  const to = "to" in settings ? settings.to : settings.at;
  const fmt = settings.kind === "video" ? settings.format : settings.kind === "audio" ? settings.format : settings.kind === "frame" ? settings.format : settings.kind === "frames" ? "png_sequence" : "gif";
  const common = { format: fmt, duration_bucket: durationBucket(to - from), ratio: project.settings.ratioId };
  trackVideo("video_export_started", {
    ...common,
    resolution: settings.kind === "video" ? Math.min(settings.width, settings.height) : undefined,
    fps: settings.kind === "video" ? settings.fps : undefined,
    engine: "webcodecs",
    tool: settings.kind === "video" ? (settings.transparent && settings.format === "webm" ? "transparent" : settings.codec) : undefined,
  });
  const started = performance.now();
  try {
    const res = await ex.run(project, settings, (p) => set({ progress: p }));
    const url = URL.createObjectURL(res.blob);
    const name = fileName(project.title, res.extension);
    set({ phase: "done", progress: 1, url, name, size: res.blob.size });
    download(url, name);
    if (captionFile !== "none") {
      const cues = cuesOf(project);
      if (cues.length) {
        const text = captionFile === "srt" ? toSrt(cues) : toVtt(cues);
        const curl = URL.createObjectURL(new Blob([text], { type: captionFile === "srt" ? "application/x-subrip" : "text/vtt" }));
        download(curl, fileName(project.title, captionFile));
        setTimeout(() => URL.revokeObjectURL(curl), 10_000);
        trackVideo("video_captions", { method: "export", format: captionFile, count: cues.length, status: "done" });
      }
    }
    notify(msg.doneTitle, msg.done(formatBytes(res.blob.size)));
    const seconds = (performance.now() - started) / 1000;
    const ratio = (to - from) / 1_000_000 / Math.max(0.1, seconds);
    trackVideo("video_export_completed", {
      ...common,
      resolution: settings.kind === "video" ? Math.min(settings.width, settings.height) : undefined,
      engine: res.engine,
      size_bucket: sizeBucket(res.blob.size),
      speed_ratio_bucket: speedBucket(ratio),
      speed_ratio: Math.round(ratio * 100) / 100,
      device: deviceClass(),
      first: firstTime("export"),
    });
    if (settings.kind === "audio") trackVideo("video_audio_extracted", { format: settings.format });
  } catch (e) {
    if (e instanceof ExportCanceled) {
      useEditor.setState({ exportJob: null });
      trackVideo("video_export_cancelled", { format: fmt });
      return;
    }
    const reason = e instanceof ExportError ? e.reason : "unknown";
    console.error(e);
    set({ phase: "error", progress: 0, message: msg.error(reason) });
    trackVideo("video_export_failed", { format: fmt, reason });
  } finally {
    current = null;
  }
}

export function cancelExport() {
  current?.cancel();
}

/** Forget a finished job (and its download link). */
export function clearExportJob() {
  const job = useEditor.getState().exportJob;
  if (job?.phase === "running") return;
  if (job?.url) URL.revokeObjectURL(job.url);
  useEditor.setState({ exportJob: null });
}
