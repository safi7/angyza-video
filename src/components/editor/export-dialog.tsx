"use client";

import { Download, FileAudio, Film, ImageIcon, Loader2, X, Clapperboard } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { getPlayer } from "@/editor/player-ref";
import { getRuntime } from "@/editor/session";
import { useEditor } from "@/editor/store";
import { audibleClips } from "@/engine/audio/envelope";
import { estimateBytes, ExportCanceled, ExportError, Exporter, type AudioFormat, type ExportSettings, type Quality, type VideoFormat } from "@/engine/export/export";
import { projectDuration } from "@/engine/timeline";
import { durationBucket, sizeBucket, speedBucket, trackVideo } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { Chips, NumberField, Toggle } from "./controls";

type Kind = "video" | "gif" | "audio" | "frame";

function evenSize(w: number, h: number, short: number) {
  const k = short / Math.min(w, h);
  return { width: Math.max(16, Math.round((w * k) / 2) * 2), height: Math.max(16, Math.round((h * k) / 2) * 2) };
}

function fileName(title: string, ext: string) {
  const base = title.replace(/[\\/:*?"<>|]+/g, "").trim().slice(0, 80) || "angcut-video";
  return `${base}.${ext}`;
}

function formatBytes(b: number) {
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / 1024 / 1024).toFixed(1)} MB`;
  return `${(b / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export function ExportDialog() {
  const t = useTranslations("editor");
  const open = useEditor((s) => s.exportOpen);
  const preset = useEditor((s) => s.exportPreset);
  const project = useEditor((s) => s.project);
  const inPoint = useEditor((s) => s.inPoint);
  const outPoint = useEditor((s) => s.outPoint);
  const time = useEditor((s) => s.time);

  const [kind, setKind] = useState<Kind>("video");
  const [format, setFormat] = useState<VideoFormat>("mp4");
  const [audioFormat, setAudioFormat] = useState<AudioFormat>("mp3");
  const [frameFormat, setFrameFormat] = useState<"png" | "jpg">("png");
  const [quality, setQuality] = useState<Quality>("balanced");
  const [short, setShort] = useState(1080);
  const [fps, setFps] = useState(30);
  const [compress, setCompress] = useState(false);
  const [targetMB, setTargetMB] = useState(25);
  const [gifWidth, setGifWidth] = useState(480);
  const [gifFps, setGifFps] = useState(12);
  const [useRange, setUseRange] = useState(false);
  const [state, setState] = useState<{ phase: "idle" | "running" | "done" | "error"; progress: number; message?: string; url?: string; name?: string; size?: number }>({ phase: "idle", progress: 0 });
  const exporter = useRef<Exporter | null>(null);

  // Apply the preset a task page or menu asked for, each time the dialog opens.
  useEffect(() => {
    if (!open || !project) return;
    getPlayer()?.pause();
    /* eslint-disable react-hooks/set-state-in-effect */
    setKind(preset.kind ?? "video");
    if (preset.kind === "audio" && preset.format) setAudioFormat(preset.format as AudioFormat);
    if (preset.kind === "video" && preset.format) setFormat(preset.format as VideoFormat);
    setCompress(Boolean(preset.compress));
    setShort(Math.min(project.settings.width, project.settings.height));
    setFps(project.settings.fps);
    setUseRange(inPoint != null || outPoint != null);
    setState((s) => (s.phase === "running" ? s : { phase: "idle", progress: 0 }));
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const duration = project ? projectDuration(project) : 0;
  const from = useRange ? (inPoint ?? 0) : 0;
  const to = useRange ? Math.min(outPoint ?? duration, duration) : duration;
  const hasAudio = project ? audibleClips(project).length > 0 : false;

  const settings: ExportSettings | null = useMemo(() => {
    if (!project) return null;
    const s = project.settings;
    if (kind === "video") {
      const size = evenSize(s.width, s.height, short);
      return { kind, format, quality, fps, from, to, ...size, targetMB: compress ? targetMB : undefined };
    }
    if (kind === "gif") return { kind, width: Math.min(gifWidth, s.width), fps: gifFps, from, to };
    if (kind === "audio") return { kind, format: audioFormat, from, to };
    return { kind, format: frameFormat, width: s.width, height: s.height, at: Math.min(time, Math.max(0, duration - 1000)) };
  }, [project, kind, format, quality, fps, from, to, short, compress, targetMB, gifWidth, gifFps, audioFormat, frameFormat, time, duration]);

  if (!open || !project || !settings) return null;

  const close = () => {
    if (state.phase === "running") return;
    if (state.url) URL.revokeObjectURL(state.url);
    setState({ phase: "idle", progress: 0 });
    useEditor.setState({ exportOpen: false, exportPreset: {} });
  };

  const run = async () => {
    if (!project || !settings) return;
    const ex = new Exporter(getRuntime());
    exporter.current = ex;
    setState({ phase: "running", progress: 0 });
    const fmt = settings.kind === "video" ? settings.format : settings.kind === "audio" ? settings.format : settings.kind === "frame" ? settings.format : "gif";
    const common = { format: fmt, duration_bucket: durationBucket(to - from), ratio: project.settings.ratioId };
    trackVideo("video_export_started", { ...common, resolution: settings.kind === "video" ? short : undefined, fps: settings.kind === "video" ? fps : undefined, engine: "webcodecs" });
    const started = performance.now();
    try {
      const res = await ex.run(project, settings, (p) => setState((s) => (s.phase === "running" ? { ...s, progress: p } : s)));
      const url = URL.createObjectURL(res.blob);
      const name = fileName(project.title, res.extension);
      setState({ phase: "done", progress: 1, url, name, size: res.blob.size });
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      const seconds = (performance.now() - started) / 1000;
      trackVideo("video_export_completed", { ...common, engine: res.engine, size_bucket: sizeBucket(res.blob.size), speed_ratio_bucket: speedBucket((to - from) / 1_000_000 / Math.max(0.1, seconds)) });
      if (settings.kind === "audio") trackVideo("video_audio_extracted", { format: settings.format });
    } catch (e) {
      if (e instanceof ExportCanceled) {
        setState({ phase: "idle", progress: 0 });
        trackVideo("video_export_cancelled", { format: fmt });
        return;
      }
      const reason = e instanceof ExportError ? e.reason : "unknown";
      console.error(e);
      setState({ phase: "error", progress: 0, message: t(`export.errors.${reason}`) });
      trackVideo("video_export_failed", { format: fmt, reason });
    } finally {
      exporter.current = null;
    }
  };

  const maxShort = Math.min(project.settings.width, project.settings.height);
  const resolutions = [480, 720, 1080, 1440, 2160].filter((r) => r <= Math.max(maxShort, 480));
  if (!resolutions.includes(maxShort)) resolutions.push(maxShort);
  const estimate = estimateBytes(settings, hasAudio);
  const running = state.phase === "running";
  const noAudio = kind === "audio" && !hasAudio;

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-overlay p-4" role="dialog" aria-modal="true" aria-labelledby="export-title" onKeyDown={(e) => e.key === "Escape" && close()}>
      <div className="w-full max-w-lg overflow-hidden rounded-[20px] border border-night-border bg-night-raised text-surface shadow-float">
        <div className="flex items-center justify-between border-b border-night-border px-5 py-4">
          <h2 id="export-title" className="text-lg font-semibold">
            {t("export.title")}
          </h2>
          <button type="button" onClick={close} disabled={running} aria-label={t("common.close")} className="grid size-8 place-items-center rounded-pill hover:bg-surface/10 disabled:opacity-30">
            <X className="size-4" />
          </button>
        </div>
        <div className="grid gap-4 px-5 py-4">
          <div className="grid grid-cols-4 gap-2" role="tablist">
            {([
              ["video", Film],
              ["gif", Clapperboard],
              ["audio", FileAudio],
              ["frame", ImageIcon],
            ] as const).map(([k, Icon]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={kind === k}
                disabled={running}
                onClick={() => setKind(k)}
                className={cn("flex flex-col items-center gap-1 rounded-card border py-2.5 text-xs font-medium", kind === k ? "border-sunset-2 bg-brand/30" : "border-night-border hover:bg-surface/10")}
              >
                <Icon className="size-5" aria-hidden="true" />
                {t(`export.kind.${k}`)}
              </button>
            ))}
          </div>

          {kind === "video" ? (
            <>
              <Row label={t("export.format")}>
                <Chips value={format} onChange={setFormat} options={[{ value: "mp4", label: "MP4" }, { value: "webm", label: "WebM" }]} />
              </Row>
              <Row label={t("export.resolution")}>
                <Chips value={String(short)} onChange={(v) => setShort(Number(v))} options={resolutions.sort((a, b) => a - b).map((r) => ({ value: String(r), label: r === 2160 ? "4K" : `${r}p` }))} />
              </Row>
              <Row label={t("export.fps")}>
                <Chips value={String(fps)} onChange={(v) => setFps(Number(v))} options={[24, 25, 30, 50, 60].map((f) => ({ value: String(f), label: String(f) }))} />
              </Row>
              <Toggle label={t("export.compress")} checked={compress} onChange={setCompress} />
              {compress ? (
                <NumberField label={t("export.targetSize")} value={targetMB} min={1} max={4000} step={1} suffix="MB" onChange={setTargetMB} />
              ) : (
                <Row label={t("export.quality")}>
                  <Chips value={quality} onChange={setQuality} options={(["small", "balanced", "high"] as const).map((q) => ({ value: q, label: t(`export.q.${q}`) }))} />
                </Row>
              )}
            </>
          ) : null}

          {kind === "gif" ? (
            <>
              <Row label={t("export.width")}>
                <Chips value={String(gifWidth)} onChange={(v) => setGifWidth(Number(v))} options={[320, 480, 640, 800].map((w) => ({ value: String(w), label: `${w}px` }))} />
              </Row>
              <Row label={t("export.fps")}>
                <Chips value={String(gifFps)} onChange={(v) => setGifFps(Number(v))} options={[8, 10, 12, 15, 20, 25].map((f) => ({ value: String(f), label: String(f) }))} />
              </Row>
              {to - from > 15_000_000 ? <p className="rounded-card bg-warning/20 px-3 py-2 text-xs text-surface/90">{t("export.gifLong")}</p> : null}
            </>
          ) : null}

          {kind === "audio" ? (
            <Row label={t("export.format")}>
              <Chips
                value={audioFormat}
                onChange={setAudioFormat}
                options={[
                  { value: "mp3", label: "MP3" },
                  { value: "wav", label: "WAV" },
                  { value: "m4a", label: "M4A" },
                  { value: "ogg", label: "OGG" },
                ]}
              />
            </Row>
          ) : null}

          {kind === "frame" ? (
            <Row label={t("export.format")}>
              <Chips value={frameFormat} onChange={setFrameFormat} options={[{ value: "png", label: "PNG" }, { value: "jpg", label: "JPG" }]} />
            </Row>
          ) : null}

          {kind !== "frame" ? (
            <div className="rounded-card border border-night-border px-3 py-2.5">
              <Toggle label={t("export.rangeOnly")} checked={useRange} onChange={setUseRange} />
              <p className="mt-1 text-[11px] text-surface/50">{useRange ? t("export.rangeInfo", { from: (from / 1_000_000).toFixed(1), to: (to / 1_000_000).toFixed(1) }) : t("export.rangeHint")}</p>
            </div>
          ) : (
            <p className="text-xs text-surface/60">{t("export.frameHint")}</p>
          )}

          {noAudio ? <p className="rounded-card bg-warning/20 px-3 py-2 text-xs">{t("export.noAudio")}</p> : null}

          {state.phase === "running" ? (
            <div>
              <div className="h-2 overflow-hidden rounded-pill bg-surface/10">
                <div className="bg-sunset h-full transition-[width]" style={{ width: `${Math.round(state.progress * 100)}%` }} />
              </div>
              <p className="mt-2 text-xs text-surface/70">{t("export.progress", { n: Math.round(state.progress * 100) })}</p>
            </div>
          ) : null}
          {state.phase === "done" ? (
            <p className="rounded-card bg-success/20 px-3 py-2 text-sm">
              {t("export.done", { size: formatBytes(state.size ?? 0) })}{" "}
              <a href={state.url} download={state.name} className="font-semibold underline">
                {t("export.downloadAgain")}
              </a>
            </p>
          ) : null}
          {state.phase === "error" ? <p className="rounded-card bg-error/25 px-3 py-2 text-sm">{state.message}</p> : null}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-night-border px-5 py-4">
          <span className="text-xs text-surface/60">{kind !== "frame" ? t("export.estimate", { size: formatBytes(estimate), duration: ((to - from) / 1_000_000).toFixed(1) }) : null}</span>
          {running ? (
            <button type="button" onClick={() => exporter.current?.cancel()} className="rounded-pill border border-night-border px-5 py-2.5 text-sm font-semibold hover:bg-surface/10">
              {t("export.cancel")}
            </button>
          ) : (
            <button
              type="button"
              onClick={run}
              disabled={duration <= 0 || to <= from || noAudio}
              className="bg-sunset-deep inline-flex items-center gap-2 rounded-pill px-5 py-2.5 text-sm font-semibold text-surface shadow-brand disabled:opacity-40"
            >
              {state.phase === "running" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              {t("export.start")}
            </button>
          )}
        </div>
        <p className="px-5 pb-4 text-[11px] text-surface/45">{t("export.privacy")}</p>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <span className="text-xs text-surface/60">{label}</span>
      {children}
    </div>
  );
}
