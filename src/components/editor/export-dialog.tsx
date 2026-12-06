"use client";

import { Clapperboard, Download, FileAudio, Film, ImageIcon, Loader2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { askNotify, cancelExport, clearExportJob, formatBytes, startExport } from "@/editor/export-job";
import { getPlayer } from "@/editor/player-ref";
import { useEditor } from "@/editor/store";
import { audibleClips } from "@/engine/audio/envelope";
import { captionTracks } from "@/engine/captions";
import { CONTAINER_CODECS, encodableCodecs, estimateBytes, type AudioFormat, type ExportSettings, type Quality, type VideoCodecChoice, type VideoFormat } from "@/engine/export/export";
import { projectDuration } from "@/engine/timeline";
import { cn } from "@/lib/utils";
import { Chips, NumberField, Toggle } from "./controls";

type Kind = "video" | "gif" | "audio" | "frame";

function evenSize(w: number, h: number, short: number) {
  const k = short / Math.min(w, h);
  return { width: Math.max(16, Math.round((w * k) / 2) * 2), height: Math.max(16, Math.round((h * k) / 2) * 2) };
}

const CODEC_LABEL: Record<VideoCodecChoice, string> = { auto: "", avc: "H.264", hevc: "HEVC (H.265)", vp9: "VP9", av1: "AV1" };

export function ExportDialog() {
  const t = useTranslations("editor");
  const open = useEditor((s) => s.exportOpen);
  const preset = useEditor((s) => s.exportPreset);
  const project = useEditor((s) => s.project);
  const inPoint = useEditor((s) => s.inPoint);
  const outPoint = useEditor((s) => s.outPoint);
  const time = useEditor((s) => s.time);
  const job = useEditor((s) => s.exportJob);

  const [kind, setKind] = useState<Kind>("video");
  const [format, setFormat] = useState<VideoFormat>("mp4");
  const [codec, setCodec] = useState<VideoCodecChoice>("auto");
  const [available, setAvailable] = useState<VideoCodecChoice[]>([]);
  const [audioFormat, setAudioFormat] = useState<AudioFormat>("mp3");
  const [frameFormat, setFrameFormat] = useState<"png" | "jpg">("png");
  const [frameMode, setFrameMode] = useState<"one" | "sequence">("one");
  const [seqFps, setSeqFps] = useState(24);
  const [transparent, setTransparent] = useState(false);
  const [quality, setQuality] = useState<Quality>("balanced");
  const [short, setShort] = useState(1080);
  const [fps, setFps] = useState(30);
  const [compress, setCompress] = useState(false);
  const [targetMB, setTargetMB] = useState(25);
  const [gifWidth, setGifWidth] = useState(480);
  const [gifFps, setGifFps] = useState(12);
  const [useRange, setUseRange] = useState(false);
  const [burn, setBurn] = useState(true);
  const [captionFile, setCaptionFile] = useState<"none" | "srt" | "vtt">("none");

  // Apply the preset a task page or menu asked for, each time the dialog opens.
  useEffect(() => {
    if (!open || !project) return;
    getPlayer()?.pause();
    /* eslint-disable react-hooks/set-state-in-effect */
    if (useEditor.getState().exportJob?.phase === "running") return;
    setKind(preset.kind ?? "video");
    if (preset.kind === "audio" && preset.format) setAudioFormat(preset.format as AudioFormat);
    if (preset.kind === "video" && preset.format) setFormat(preset.format as VideoFormat);
    setCompress(Boolean(preset.compress));
    setShort(Math.min(project.settings.width, project.settings.height));
    setFps(project.settings.fps);
    setUseRange(inPoint != null || outPoint != null);
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const duration = project ? projectDuration(project) : 0;
  const from = useRange ? (inPoint ?? 0) : 0;
  const to = useRange ? Math.min(outPoint ?? duration, duration) : duration;
  const hasAudio = project ? audibleClips(project).length > 0 : false;
  const hasCaptions = project ? captionTracks(project).length > 0 && project.clips.some((c) => c.type === "caption") : false;

  const size = project ? evenSize(project.settings.width, project.settings.height, short) : { width: 0, height: 0 };
  useEffect(() => {
    if (!open || !size.width) return;
    let alive = true;
    void encodableCodecs(size.width, size.height).then((list) => alive && setAvailable(list));
    return () => {
      alive = false;
    };
  }, [open, size.width, size.height]);

  const settings: ExportSettings | null = useMemo(() => {
    if (!project) return null;
    const s = project.settings;
    if (kind === "video") {
      const sz = evenSize(s.width, s.height, short);
      return { kind, format, codec, quality, fps, from, to, ...sz, targetMB: compress ? targetMB : undefined, burnCaptions: burn, transparent: format === "webm" && transparent };
    }
    if (kind === "gif") return { kind, width: Math.min(gifWidth, s.width), fps: gifFps, from, to };
    if (kind === "audio") return { kind, format: audioFormat, from, to };
    if (frameMode === "sequence") return { kind: "frames", width: s.width, height: s.height, fps: seqFps, from, to, transparent };
    return { kind, format: frameFormat, width: s.width, height: s.height, at: Math.min(time, Math.max(0, duration - 1000)) };
  }, [project, kind, format, codec, quality, fps, from, to, short, compress, targetMB, gifWidth, gifFps, audioFormat, frameFormat, time, duration, burn, frameMode, seqFps, transparent]);

  if (!open || !project || !settings) return null;

  const running = job?.phase === "running";
  const close = () => {
    if (running) {
      // Keep exporting in the background.
      useEditor.setState((s) => ({ exportOpen: false, exportPreset: {}, exportJob: s.exportJob ? { ...s.exportJob, background: true } : null }));
      return;
    }
    clearExportJob();
    useEditor.setState({ exportOpen: false, exportPreset: {} });
  };

  const run = () => {
    const msg = {
      doneTitle: t("export.notifyTitle"),
      done: (size: string) => t("export.done", { size }),
      error: (reason: string) => t(`export.errors.${["codec", "media-missing", "memory"].includes(reason) ? reason : "unknown"}`),
    };
    void startExport(project, settings, t(`export.kind.${kind}`), msg, kind === "video" && hasCaptions ? captionFile : "none");
  };

  const maxShort = Math.min(project.settings.width, project.settings.height);
  const resolutions = [480, 720, 1080, 1440, 2160].filter((r) => r <= Math.max(maxShort, 480));
  if (!resolutions.includes(maxShort)) resolutions.push(maxShort);
  const estimate = estimateBytes(settings, hasAudio);
  const noAudio = kind === "audio" && !hasAudio;
  const codecOptions = (["auto", ...CONTAINER_CODECS[format].filter((c) => c !== "vp8")] as VideoCodecChoice[]).filter((c) => c === "auto" || available.includes(c));

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-overlay p-4" role="dialog" aria-modal="true" aria-labelledby="export-title" onKeyDown={(e) => e.key === "Escape" && close()}>
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[20px] border border-night-border bg-night-raised text-surface shadow-float">
        <div className="flex items-center justify-between border-b border-night-border px-5 py-4">
          <h2 id="export-title" className="text-lg font-semibold">
            {t("export.title")}
          </h2>
          <button type="button" onClick={close} aria-label={running ? t("export.keepEditing") : t("common.close")} className="grid size-8 place-items-center rounded-pill hover:bg-surface/10">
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
                <Chips
                  value={format}
                  onChange={(f) => {
                    setFormat(f);
                    setCodec("auto");
                  }}
                  options={[
                    { value: "mp4", label: "MP4" },
                    { value: "webm", label: "WebM" },
                  ]}
                />
              </Row>
              {format === "webm" ? (
                <div className="grid gap-1 rounded-card border border-night-border px-3 py-2.5" data-export-transparent>
                  <Toggle label={t("export.transparent")} checked={transparent} onChange={setTransparent} />
                  <p className="text-[11px] leading-relaxed text-surface/50">{t("export.transparentHint")}</p>
                </div>
              ) : null}
              {codecOptions.length > 2 && !(format === "webm" && transparent) ? (
                <Row label={t("export.codec")}>
                  <Chips value={codec} onChange={setCodec} options={codecOptions.map((c) => ({ value: c, label: c === "auto" ? t("export.codecAuto") : CODEC_LABEL[c] }))} />
                </Row>
              ) : null}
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
              {hasCaptions ? (
                <div className="grid gap-2 rounded-card border border-night-border px-3 py-2.5">
                  <Toggle label={t("export.burnCaptions")} checked={burn} onChange={setBurn} />
                  <Row label={t("export.captionFile")}>
                    <Chips
                      value={captionFile}
                      onChange={setCaptionFile}
                      options={[
                        { value: "none", label: t("export.captionNone") },
                        { value: "srt", label: "SRT" },
                        { value: "vtt", label: "VTT" },
                      ]}
                    />
                  </Row>
                </div>
              ) : null}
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
            <>
              <Row label={t("export.frameMode")}>
                <Chips
                  value={frameMode}
                  onChange={setFrameMode}
                  options={[
                    { value: "one", label: t("export.frameOne") },
                    { value: "sequence", label: t("export.frameSequence") },
                  ]}
                />
              </Row>
              {frameMode === "one" ? (
                <Row label={t("export.format")}>
                  <Chips
                    value={frameFormat}
                    onChange={setFrameFormat}
                    options={[
                      { value: "png", label: "PNG" },
                      { value: "jpg", label: "JPG" },
                    ]}
                  />
                </Row>
              ) : (
                <>
                  <Row label={t("export.fps")}>
                    <Chips value={String(seqFps)} onChange={(v) => setSeqFps(Number(v))} options={[12, 24, 25, 30].map((f) => ({ value: String(f), label: String(f) }))} />
                  </Row>
                  <Toggle label={t("export.transparent")} checked={transparent} onChange={setTransparent} />
                  <p className="text-[11px] leading-relaxed text-surface/50">{t("export.sequenceHint", { n: Math.max(1, Math.round(((to - from) / 1_000_000) * seqFps)) })}</p>
                </>
              )}
            </>
          ) : null}

          {kind !== "frame" || frameMode === "sequence" ? (
            <div className="rounded-card border border-night-border px-3 py-2.5">
              <Toggle label={t("export.rangeOnly")} checked={useRange} onChange={setUseRange} />
              <p className="mt-1 text-[11px] text-surface/50">{useRange ? t("export.rangeInfo", { from: (from / 1_000_000).toFixed(1), to: (to / 1_000_000).toFixed(1) }) : t("export.rangeHint")}</p>
            </div>
          ) : (
            <p className="text-xs text-surface/60">{t("export.frameHint")}</p>
          )}

          {noAudio ? <p className="rounded-card bg-warning/20 px-3 py-2 text-xs">{t("export.noAudio")}</p> : null}

          {running ? (
            <div>
              <div className="h-2 overflow-hidden rounded-pill bg-surface/10">
                <div className="bg-sunset h-full transition-[width]" style={{ width: `${Math.round((job?.progress ?? 0) * 100)}%` }} />
              </div>
              <p className="mt-2 text-xs text-surface/70">{t("export.progress", { n: Math.round((job?.progress ?? 0) * 100) })}</p>
              <p className="mt-1 text-[11px] text-surface/50">{t("export.backgroundHint")}</p>
            </div>
          ) : null}
          {job?.phase === "done" ? (
            <p className="rounded-card bg-success/20 px-3 py-2 text-sm">
              {t("export.done", { size: formatBytes(job.size ?? 0) })}{" "}
              <a href={job.url} download={job.name} className="font-semibold underline">
                {t("export.downloadAgain")}
              </a>
            </p>
          ) : null}
          {job?.phase === "error" ? <p className="rounded-card bg-error/25 px-3 py-2 text-sm">{job.message}</p> : null}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-night-border px-5 py-4">
          <span className="text-xs text-surface/60">{kind !== "frame" || frameMode === "sequence" ? t("export.estimate", { size: formatBytes(estimate), duration: ((to - from) / 1_000_000).toFixed(1) }) : null}</span>
          {running ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  void askNotify();
                  close();
                }}
                className="rounded-pill border border-night-border px-4 py-2.5 text-sm font-semibold hover:bg-surface/10"
              >
                {t("export.keepEditing")}
              </button>
              <button type="button" onClick={cancelExport} className="rounded-pill border border-night-border px-4 py-2.5 text-sm font-semibold hover:bg-surface/10">
                {t("export.cancel")}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={run}
              disabled={duration <= 0 || to <= from || noAudio}
              className="bg-sunset-deep inline-flex items-center gap-2 rounded-pill px-5 py-2.5 text-sm font-semibold text-surface shadow-brand disabled:opacity-40"
            >
              {running ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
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
