"use client";

import { Loader2, Sparkles } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { autoCaptions, cancelAutoCaptions, isModelCached, type CaptionJobState } from "@/editor/auto-captions";
import { useEditor } from "@/editor/store";
import { CAPTION_LANGUAGES, WHISPER_MODELS, type CaptionLanguage, type WhisperModelId } from "@/engine/ml/models";
import { Chips, Select, SmallButton } from "./controls";

const mb = (bytes: number) => `${Math.round(bytes / 1_000_000)} MB`;

/** "Make captions": speech to text for the whole timeline, in the browser. */
export function AutoCaptions({ hasLines }: { hasLines: boolean }) {
  const t = useTranslations("editor.autoCaptions");
  const toast = useToast();
  const locale = useLocale();
  const hasSound = useEditor((s) => Boolean(s.project?.clips.some((c) => c.type === "media" && s.project?.media.find((m) => m.id === c.mediaId)?.hasAudio)));
  const [language, setLanguage] = useState<CaptionLanguage>("auto");
  const [model, setModel] = useState<WhisperModelId>("fast");
  const [cached, setCached] = useState<Record<WhisperModelId, boolean>>({ fast: false, accurate: false });
  const [state, setState] = useState<CaptionJobState | null>(null);

  useEffect(() => {
    void Promise.all([isModelCached("fast"), isModelCached("accurate")]).then(([fast, accurate]) => setCached({ fast, accurate }));
  }, [state]);

  // Pashto and Dari need the bigger model to be usable.
  const pick = (l: CaptionLanguage) => {
    setLanguage(l);
    if (l === "ps" || l === "fa") setModel("accurate");
  };

  const run = async () => {
    setState({ phase: "mixing", progress: 0 });
    const r = await autoCaptions({ language, model }, setState);
    setState(null);
    if ("error" in r) {
      if (r.error !== "canceled") toast({ tone: "error", title: t(`error.${r.error}`) });
    } else {
      const d = r.detected;
      let known: string | null = null;
      if (d && (CAPTION_LANGUAGES as readonly string[]).includes(d)) known = t(`lang.${d as CaptionLanguage}`);
      else if (d) {
        try {
          known = new Intl.DisplayNames([locale], { type: "language" }).of(d) ?? d;
        } catch {
          known = d;
        }
      }
      toast({ tone: "success", title: t("done", { n: r.lines }), description: known ? t("detected", { language: known }) : undefined });
    }
  };

  const status = !state
    ? null
    : state.phase === "mixing"
      ? { label: t("state.mixing"), value: state.progress }
      : state.phase === "downloading"
        ? { label: t("state.downloading", { loaded: mb(state.loaded), total: mb(state.total) }), value: state.loaded / Math.max(1, state.total) }
        : state.phase === "loading"
          ? { label: t("state.loading"), value: null }
          : { label: t("state.listening", { n: state.words }), value: state.progress };

  return (
    <div className="grid gap-2 rounded-card border border-night-border bg-ink/60 p-3" data-auto-captions>
      <p className="flex items-center gap-1.5 text-xs font-semibold text-surface">
        <Sparkles className="size-3.5 text-sunset-1" aria-hidden="true" />
        {t("title")}
      </p>
      <p className="text-[11px] leading-relaxed text-surface/50">{t("hint")}</p>
      <Select label={t("language")} value={language} onChange={pick} options={CAPTION_LANGUAGES.map((l) => ({ value: l, label: t(`lang.${l}`) }))} />
      <Chips
        label={t("model")}
        value={model}
        onChange={setModel}
        columns={2}
        options={(["fast", "accurate"] as const).map((m) => ({ value: m, label: `${t(`models.${m}`)} · ${cached[m] ? t("downloaded") : `${WHISPER_MODELS[m].mb} MB`}` }))}
      />
      <p className="text-[11px] leading-relaxed text-surface/50">{cached[model] ? t(`models.${model}Hint`) : t("firstUse", { mb: WHISPER_MODELS[model].mb })}</p>
      {status ? (
        <div className="grid gap-1.5" role="status" data-auto-captions-status>
          <div className="h-1.5 overflow-hidden rounded-pill bg-surface/10">
            <div className={status.value == null ? "bg-sunset h-full w-1/3 animate-pulse" : "bg-sunset h-full transition-[width]"} style={status.value == null ? undefined : { width: `${Math.round(status.value * 100)}%` }} />
          </div>
          <div className="flex items-center gap-2 text-[11px] text-surface/70">
            <Loader2 className="size-3 animate-spin" aria-hidden="true" />
            <span className="flex-1">{status.label}</span>
            <button type="button" className="text-surface/60 hover:text-surface" onClick={cancelAutoCaptions}>
              {t("cancel")}
            </button>
          </div>
        </div>
      ) : (
        <>
          <SmallButton tone="accent" disabled={!hasSound} onClick={run}>
            <Sparkles className="size-3.5" />
            {t("button")}
          </SmallButton>
          {!hasSound ? <p className="text-[11px] text-surface/50">{t("noSound")}</p> : hasLines ? <p className="text-[11px] text-surface/50">{t("replaces")}</p> : null}
        </>
      )}
    </div>
  );
}
