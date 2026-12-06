"use client";

import { AudioLines, AudioWaveform, Crosshair, Loader2, Music2, ScanFace, Scissors, Smartphone, UserRound, Vibrate, Volume1 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { seek } from "@/editor/actions";
import {
  addBeatMarkers,
  cancelDenoise,
  cancelSmart,
  DUCK_LEVELS,
  duckUnderSpeech,
  setNoiseReduction,
  type DuckLevel,
  clearPreview,
  cutMainToBeat,
  findClipBeats,
  findPauses,
  findScenes,
  removePauses,
  splitAtScenes,
  thin,
  type BeatResult,
  type PauseResult,
  type SmartError,
} from "@/editor/smart";
import { pickTrackBox } from "@/editor/motion-track";
import { cancelStabilize, removeStabilization, stabilizeClip, type StabilizeError } from "@/editor/stabilize";
import { useEditor } from "@/editor/store";
import { blurFaces, cancelVision, reframeVertical, toggleCutout, visionModelsReady, type VisionError } from "@/editor/vision";
import { VISION_DOWNLOAD_MB } from "@/engine/ml/models";
import type { SceneSensitivity, SilencePreset } from "@/engine/analysis";
import { getMedia, mainTrack } from "@/engine/timeline";
import { DENOISE_STRENGTHS, type DenoiseStrength, type MediaClip, type Project, type StabilizeStrength, type Us } from "@/engine/types";
import { Chips, Section, SmallButton } from "./controls";

const secs = (us: number) => `${(us / 1_000_000).toFixed(1)}s`;

/**
 * Smart tools for one media clip: remove pauses (anything with sound), find beats (sound), split at scene changes
 * (video). Each tool first shows what it found on the timeline, then applies it in one undoable step.
 */
export function SmartSection({ clip, project }: { clip: MediaClip; project: Project }) {
  const t = useTranslations("editor.smart");
  const toast = useToast();
  const media = getMedia(project, clip.mediaId);
  const busy = useEditor((s) => s.busy);
  const [working, setWorking] = useState<null | "pauses" | "beats" | "scenes" | "noise" | "duck" | "cutout" | "faces" | "reframe" | "stabilize">(null);
  const [trackKind, setTrackKind] = useState<"blur" | "text" | "sticker">("blur");
  const picking = useEditor((s) => s.trackPick?.clipId === clip.id);
  const [stabStrength, setStabStrength] = useState<StabilizeStrength>(clip.stabilize?.strength ?? "medium");
  const [faceFx, setFaceFx] = useState<"blur" | "pixelate">("blur");
  const [duck, setDuck] = useState<DuckLevel>("medium");
  const [preset, setPreset] = useState<SilencePreset>("normal");
  const [pauses, setPauses] = useState<PauseResult | null>(null);
  const [beats, setBeats] = useState<BeatResult | null>(null);
  const [every, setEvery] = useState("1");
  const [sensitivity, setSensitivity] = useState<SceneSensitivity>("normal");
  const [scenes, setScenes] = useState<Us[] | null>(null);
  // Opened from the stabilize or motion tracking page: bring that tool into view once.
  const task = useEditor((s) => s.tool);
  useEffect(() => {
    const id = task === "stabilize" ? "stabilize" : task === "motion-track" ? "track" : null;
    if (!id) return;
    const timer = setTimeout(() => document.querySelector(`[data-smart-tool="${id}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 300);
    return () => clearTimeout(timer);
  }, [task, clip.id]);

  // The preview belongs to this clip as it is now: drop it when the clip changes or the section goes away.
  useEffect(() => () => {
    if (useEditor.getState().smartPreview?.clipId === clip.id) clearPreview();
  }, [clip.id]);

  if (!media || media.kind === "image") return null;
  const hasSound = media.hasAudio && !(media.kind === "video" && clip.audioMuted);
  const hasVideo = media.kind === "video";
  const main = mainTrack(project);
  const mainCount = project.clips.filter((c) => c.trackId === main.id).length;
  const onMain = clip.trackId === main.id;

  const isMusicTrack = project.tracks.find((tr) => tr.id === clip.trackId)?.kind === "audio";
  const others = project.clips.some((c) => c.id !== clip.id && c.type === "media" && c.mediaId !== clip.mediaId && !c.audioMuted && project.media.find((m) => m.id === c.mediaId)?.hasAudio);
  const ducked = (clip.keyframes.volume?.length ?? 0) > 0;
  const noise = clip.audioFx.denoise?.strength ?? "off";

  const visionBusy = working === "cutout" || working === "faces" || working === "reframe";
  // Shown next to the tool that runs, so progress and Cancel stay in view.
  const workingBlock = working ? (
        <div className="flex items-center gap-2 rounded-card border border-night-border bg-ink px-3 py-2 text-xs">
          <Loader2 className="size-3.5 animate-spin" />
          <span className="flex-1">{t(`working.${working}`)}{busy?.progress != null ? ` ${Math.round(busy.progress * 100)}%` : ""}</span>
          <button type="button" className="text-surface/60 hover:text-surface" onClick={working === "noise" ? cancelDenoise : working === "stabilize" ? cancelStabilize : working === "cutout" || working === "faces" || working === "reframe" ? cancelVision : cancelSmart}>
            {t("cancel")}
          </button>
        </div>
  ) : null;
  const cutoutOn = Boolean(clip.cutout);
  const visionNote = visionModelsReady() ? null : t("vision.firstUse", { mb: VISION_DOWNLOAD_MB });
  const vision = async <T,>(kind: "cutout" | "faces" | "reframe", job: () => Promise<T | VisionError>, done: (v: T) => void) => {
    reset();
    setWorking(kind);
    const r = await job();
    setWorking(null);
    if (typeof r === "string" && ["no-video", "model", "codec", "read", "canceled", "missing"].includes(r)) {
      if (r !== "canceled") toast({ tone: "error", title: t(`vision.error.${r as VisionError}`) });
    } else done(r as T);
  };

  const fail = (e: SmartError | "no-beat" | "codec") => {
    if (e !== "canceled") toast({ tone: "error", title: t(`error.${e}`) });
  };
  const reset = () => {
    setPauses(null);
    setBeats(null);
    setScenes(null);
    clearPreview();
  };
  const go = async <T,>(kind: "pauses" | "beats" | "scenes", job: () => Promise<T | SmartError | "no-beat">, done: (v: T) => void) => {
    reset();
    setWorking(kind);
    const r = await job();
    setWorking(null);
    if (typeof r === "string") fail(r as SmartError | "no-beat");
    else done(r);
  };

  return (
    <Section title={t("title")}>
      {working && !visionBusy ? workingBlock : null}

      {hasSound ? (
        <div className="grid gap-2 border-b border-night-border pb-3" data-smart-tool="noise">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-surface/80">
            <AudioLines className="size-3.5" aria-hidden="true" />
            {t("noise.title")}
          </p>
          <p className="text-[11px] leading-relaxed text-surface/50">{t("noise.hint")}</p>
          <Chips
            label={t("noise.title")}
            value={noise}
            columns={3}
            onChange={async (v) => {
              if (working || v === noise) return;
              setWorking("noise");
              const r = await setNoiseReduction(clip.id, v === "off" ? null : (v as DenoiseStrength), t("working.noise"));
              setWorking(null);
              if (r === "on") toast({ tone: "success", title: t("noise.done") });
              else if (r !== "off") fail(r);
            }}
            options={[{ value: "off", label: t("noise.off") }, ...DENOISE_STRENGTHS.map((x) => ({ value: x, label: t(`noise.${x}`) }))]}
          />
        </div>
      ) : null}

      {hasSound && isMusicTrack ? (
        <div className="grid gap-2 border-b border-night-border pb-3" data-smart-tool="duck">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-surface/80">
            <Volume1 className="size-3.5" aria-hidden="true" />
            {t("duck.title")}
          </p>
          <p className="text-[11px] leading-relaxed text-surface/50">{others ? t("duck.hint") : t("duck.noVoice")}</p>
          <Chips label={t("duck.level")} value={duck} onChange={setDuck} columns={3} options={(Object.keys(DUCK_LEVELS) as DuckLevel[]).map((l) => ({ value: l, label: t(`duck.${l}`) }))} />
          <div className="flex flex-wrap gap-2">
            <SmallButton
              disabled={working != null || !others}
              onClick={async () => {
                setWorking("duck");
                const r = await duckUnderSpeech(clip.id, duck, t("working.duck"));
                setWorking(null);
                if (typeof r === "string") fail(r);
                else toast({ tone: r ? "success" : "info", title: r ? t("duck.done", { n: r }) : t("duck.none") });
              }}
            >
              <Volume1 className="size-3.5" />
              {t("duck.apply")}
            </SmallButton>
            {ducked ? (
              <SmallButton onClick={() => useEditor.getState().update((d) => void delete d.clips.find((x) => x.id === clip.id)!.keyframes.volume)}>{t("duck.remove")}</SmallButton>
            ) : null}
          </div>
        </div>
      ) : null}

      {hasSound ? (
        <div className="grid gap-2" data-smart-tool="pauses">
          <p className="text-xs font-semibold text-surface/80">{t("pauses.title")}</p>
          <p className="text-[11px] leading-relaxed text-surface/50">{t("pauses.hint")}</p>
          <Chips value={preset} onChange={(v) => (setPreset(v), setPauses(null), clearPreview())} columns={3} options={(["gentle", "normal", "tight"] as const).map((p) => ({ value: p, label: t(`pauses.${p}`) }))} />
          {pauses ? (
            pauses.spans.length ? (
              <div className="grid gap-2 rounded-card bg-error/10 p-2">
                <p className="text-xs" data-smart-result>{t("pauses.found", { n: pauses.spans.length, s: secs(pauses.total) })}</p>
                <div className="flex gap-2">
                  <SmallButton
                    tone="accent"
                    onClick={() => {
                      const removed = removePauses(clip.id, pauses.spans);
                      setPauses(null);
                      if (removed) toast({ tone: "success", title: t("pauses.done", { s: secs(removed) }) });
                    }}
                  >
                    <Scissors className="size-3.5" />
                    {t("pauses.apply")}
                  </SmallButton>
                  <SmallButton onClick={reset}>{t("clear")}</SmallButton>
                </div>
              </div>
            ) : (
              <p className="text-xs text-surface/70" data-smart-result>{t("pauses.none")}</p>
            )
          ) : (
            <SmallButton disabled={working != null} onClick={() => go("pauses", () => findPauses(clip.id, preset, t("working.pauses")), setPauses)}>
              <AudioWaveform className="size-3.5" />
              {t("pauses.find")}
            </SmallButton>
          )}
        </div>
      ) : null}

      {hasSound ? (
        <div className="grid gap-2 border-t border-night-border pt-3" data-smart-tool="beats">
          <p className="text-xs font-semibold text-surface/80">{t("beats.title")}</p>
          <p className="text-[11px] leading-relaxed text-surface/50">{t("beats.hint")}</p>
          {beats ? (
            <div className="grid gap-2 rounded-card bg-success/10 p-2">
              <p className="text-xs" data-smart-result>{t("beats.found", { bpm: Math.round(beats.bpm), n: beats.times.length })}</p>
              <div className="grid gap-1 text-[11px] text-surface/70">
                {t("beats.every")}
                <Chips label={t("beats.every")} value={every} onChange={setEvery} columns={3} options={["1", "2", "4"].map((v) => ({ value: v, label: t(`beats.every${v}`) }))} />
              </div>
              <div className="flex flex-wrap gap-2">
                <SmallButton
                  onClick={() => {
                    const n = addBeatMarkers(beats.times, Number(every));
                    setBeats(null);
                    toast({ tone: "success", title: t("beats.markersDone", { n }) });
                  }}
                >
                  {t("beats.markers")}
                </SmallButton>
                <SmallButton
                  tone="accent"
                  disabled={onMain || mainCount === 0}
                  onClick={() => {
                    const n = cutMainToBeat(beats.times, Number(every));
                    setBeats(null);
                    toast({ tone: n ? "success" : "error", title: n ? t("beats.cutDone", { n }) : t("beats.cutNone") });
                  }}
                >
                  <Scissors className="size-3.5" />
                  {t("beats.cut")}
                </SmallButton>
                <SmallButton onClick={reset}>{t("clear")}</SmallButton>
              </div>
              <p className="text-[11px] leading-relaxed text-surface/50">
                {onMain ? t("beats.onMain") : mainCount === 0 ? t("beats.emptyMain") : t("beats.cutHint", { n: mainCount, every: thin(beats.times, Number(every)).length })}
              </p>
            </div>
          ) : (
            <SmallButton disabled={working != null} onClick={() => go("beats", () => findClipBeats(clip.id, t("working.beats")), setBeats)}>
              <Music2 className="size-3.5" />
              {t("beats.find")}
            </SmallButton>
          )}
        </div>
      ) : null}

      {hasVideo ? (
        <div className={hasSound ? "grid gap-2 border-t border-night-border pt-3" : "grid gap-2"} data-smart-tool="scenes">
          <p className="text-xs font-semibold text-surface/80">{t("scenes.title")}</p>
          <p className="text-[11px] leading-relaxed text-surface/50">{t("scenes.hint")}</p>
          <Chips value={sensitivity} onChange={(v) => (setSensitivity(v), setScenes(null), clearPreview())} columns={3} options={(["low", "normal", "high"] as const).map((p) => ({ value: p, label: t(`scenes.${p}`) }))} />
          {scenes ? (
            scenes.length ? (
              <div className="grid gap-2 rounded-card bg-sunset-1/10 p-2">
                <p className="text-xs" data-smart-result>{t("scenes.found", { n: scenes.length })}</p>
                <div className="flex flex-wrap gap-1">
                  {scenes.slice(0, 24).map((s) => (
                    <button key={s} type="button" onClick={() => seek(s)} className="rounded bg-ink px-1.5 py-0.5 text-[11px] tabular-nums hover:bg-surface/10" dir="ltr">
                      {secs(s)}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <SmallButton
                    tone="accent"
                    onClick={() => {
                      const n = splitAtScenes(clip.id, scenes);
                      setScenes(null);
                      if (n) toast({ tone: "success", title: t("scenes.done", { n: n + 1 }) });
                    }}
                  >
                    <Scissors className="size-3.5" />
                    {t("scenes.apply")}
                  </SmallButton>
                  <SmallButton onClick={reset}>{t("clear")}</SmallButton>
                </div>
              </div>
            ) : (
              <p className="text-xs text-surface/70" data-smart-result>{t("scenes.none")}</p>
            )
          ) : (
            <SmallButton disabled={working != null} onClick={() => go("scenes", () => findScenes(clip.id, sensitivity, t("working.scenes")), setScenes)}>
              <Scissors className="size-3.5" />
              {t("scenes.find")}
            </SmallButton>
          )}
        </div>
      ) : null}

      {hasVideo ? (
        <div className="grid gap-2 border-t border-night-border pt-3" data-smart-tool="stabilize">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-surface/80">
            <Vibrate className="size-3.5" aria-hidden="true" />
            {t("stabilize.title")}
          </p>
          <p className="text-[11px] leading-relaxed text-surface/50">{clip.reversed || clip.cutout ? t("stabilize.reversed") : t("stabilize.hint")}</p>
          <Chips
            label={t("stabilize.strength")}
            value={stabStrength}
            onChange={setStabStrength}
            options={(["light", "medium", "strong"] as const).map((v) => ({ value: v, label: t(`stabilize.${v}`) }))}
          />
          {working === "stabilize" ? workingBlock : null}
          <div className="flex gap-2">
            <SmallButton
              tone="accent"
              disabled={working != null || Boolean(clip.reversed || clip.cutout) || clip.stabilize?.strength === stabStrength}
              onClick={async () => {
                reset();
                setWorking("stabilize");
                const r = await stabilizeClip(clip.id, stabStrength, t("working.stabilize"));
                setWorking(null);
                if (r === "done") toast({ tone: "success", title: t("stabilize.done") });
                else if (r !== "canceled") toast({ tone: "error", title: t(`stabilize.error.${r as Exclude<StabilizeError, "canceled">}`) });
              }}
            >
              <Vibrate className="size-3.5" />
              {clip.stabilize ? t("stabilize.update") : t("stabilize.apply")}
            </SmallButton>
            {clip.stabilize ? (
              <SmallButton disabled={working != null} onClick={() => removeStabilization(clip.id)}>
                {t("stabilize.off")}
              </SmallButton>
            ) : null}
          </div>
        </div>
      ) : null}

      {hasVideo ? (
        <div className="grid gap-2 border-t border-night-border pt-3" data-smart-tool="track">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-surface/80">
            <Crosshair className="size-3.5" aria-hidden="true" />
            {t("track.title")}
          </p>
          <p className="text-[11px] leading-relaxed text-surface/50">{t("track.hint")}</p>
          <Chips label={t("track.attach")} value={trackKind} onChange={setTrackKind} options={(["blur", "text", "sticker"] as const).map((v) => ({ value: v, label: t(`track.kind.${v}`) }))} />
          <SmallButton
            tone={picking ? "plain" : "accent"}
            disabled={working != null || busy != null}
            onClick={() => {
              if (picking) return pickTrackBox(null);
              // The box is drawn on the frame at the playhead: bring the playhead onto this clip first.
              const { time } = useEditor.getState();
              if (time < clip.start || time >= clip.start + clip.duration) seek(clip.start);
              pickTrackBox(clip.id, trackKind);
            }}
          >
            <Crosshair className="size-3.5" />
            {picking ? t("track.cancel") : t("track.pick")}
          </SmallButton>
        </div>
      ) : null}

      {hasVideo ? (
        <div className="grid gap-3 border-t border-night-border pt-3" data-smart-tool="vision">
          {visionNote ? <p className="text-[11px] leading-relaxed text-surface/50">{visionNote}</p> : null}
          {visionBusy ? workingBlock : null}
          <div className="grid gap-2" data-smart-tool="cutout">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-surface/80">
              <UserRound className="size-3.5" aria-hidden="true" />
              {t("cutout.title")}
            </p>
            <p className="text-[11px] leading-relaxed text-surface/50">{clip.reversed ? t("cutout.reversed") : t("cutout.hint")}</p>
            <SmallButton
              tone={cutoutOn ? "plain" : "accent"}
              disabled={working != null || (!cutoutOn && Boolean(clip.reversed))}
              onClick={() =>
                vision("cutout", () => toggleCutout(clip.id, t("working.cutout")), (r) => {
                  if (r === "on") toast({ tone: "success", title: t("cutout.done") });
                })
              }
            >
              <UserRound className="size-3.5" />
              {cutoutOn ? t("cutout.off") : t("cutout.on")}
            </SmallButton>
          </div>
          <div className="grid gap-2" data-smart-tool="faces">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-surface/80">
              <ScanFace className="size-3.5" aria-hidden="true" />
              {t("faces.title")}
            </p>
            <p className="text-[11px] leading-relaxed text-surface/50">{t("faces.hint")}</p>
            <Chips label={t("faces.style")} value={faceFx} onChange={setFaceFx} columns={2} options={(["blur", "pixelate"] as const).map((v) => ({ value: v, label: t(`faces.${v}`) }))} />
            <SmallButton
              disabled={working != null}
              onClick={() =>
                vision("faces", () => blurFaces(clip.id, faceFx, t("working.faces")), (n) => toast({ tone: n ? "success" : "info", title: n ? t("faces.done", { n }) : t("faces.none") }))
              }
            >
              <ScanFace className="size-3.5" />
              {t("faces.apply")}
            </SmallButton>
          </div>
          <div className="grid gap-2" data-smart-tool="reframe">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-surface/80">
              <Smartphone className="size-3.5" aria-hidden="true" />
              {t("reframe.title")}
            </p>
            <p className="text-[11px] leading-relaxed text-surface/50">{t("reframe.hint")}</p>
            <SmallButton
              disabled={working != null}
              onClick={() =>
                vision("reframe", () => reframeVertical(clip.id, t("working.reframe")), (ok) => toast({ tone: ok ? "success" : "info", title: ok ? t("reframe.done") : t("reframe.none") }))
              }
            >
              <Smartphone className="size-3.5" />
              {t("reframe.apply")}
            </SmallButton>
          </div>
        </div>
      ) : null}
    </Section>
  );
}
