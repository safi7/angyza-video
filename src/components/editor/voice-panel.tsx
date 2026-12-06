"use client";

import { AudioLines, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { cancelVoice, isVoiceCached, speakToTimeline, type VoiceState } from "@/editor/voice";
import { TTS_MODEL, TTS_VOICES, type TtsVoiceId } from "@/engine/ml/models";
import { Select, SliderRow, SmallButton } from "./controls";

const MAX_CHARS = 3000;

/** Text to speech, in the Audio panel: type, pick a voice, and the speech lands on the timeline at the playhead. */
export function VoiceFromText() {
  const t = useTranslations("editor.voice");
  const toast = useToast();
  const [text, setText] = useState("");
  const [voice, setVoice] = useState<TtsVoiceId>("af_heart");
  const [speed, setSpeed] = useState(1);
  const [state, setState] = useState<VoiceState | null>(null);
  const [cached, setCached] = useState(true);
  useEffect(() => {
    void isVoiceCached().then(setCached);
  }, []);

  const run = async () => {
    setState({ phase: "speaking", progress: 0 });
    const r = await speakToTimeline(text, voice, speed, `${t("fileName")}.wav`, setState);
    setState(null);
    if (r === "canceled") return;
    if (typeof r === "string") return toast({ tone: "error", title: t(`error.${r}`) });
    setCached(true);
    toast({ tone: "success", title: t("done", { s: r.toFixed(1) }) });
  };

  const busy = state !== null;
  const pct = state ? Math.round(100 * (state.phase === "downloading" ? state.loaded / Math.max(1, state.total) : state.progress)) : 0;
  return (
    <section className="grid gap-2 border-t border-night-border p-4" data-voice-panel>
      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-surface/80">
        <AudioLines className="size-3.5 text-sunset-1" aria-hidden="true" />
        {t("title")}
      </h3>
      <p className="text-[11px] leading-relaxed text-surface/60">{t("hint")}</p>
      <label className="grid gap-1">
        <span className="sr-only">{t("textLabel")}</span>
        <textarea
          value={text}
          dir="ltr"
          lang="en"
          maxLength={MAX_CHARS}
          rows={4}
          placeholder={t("placeholder")}
          disabled={busy}
          onKeyDown={(e) => e.stopPropagation()}
          onChange={(e) => setText(e.target.value)}
          className="resize-y rounded-[8px] border border-night-border bg-ink px-2 py-1.5 text-xs text-surface placeholder:text-surface/60"
        />
        <span className="text-end text-[10px] text-surface/60 tabular-nums">
          {text.length} / {MAX_CHARS}
        </span>
      </label>
      <Select label={t("voiceLabel")} value={voice} onChange={setVoice} options={TTS_VOICES.map((v) => ({ value: v.id, label: t(`voices.${v.id}`) }))} />
      <SliderRow label={t("speed")} value={speed} min={0.7} max={1.4} step={0.05} onChange={setSpeed} format={(v) => `${v.toFixed(2)}×`} />
      {busy ? (
        <div className="grid gap-1.5" role="status" aria-live="polite">
          <div className="flex items-center justify-between text-[11px] text-surface/75">
            <span>{state.phase === "downloading" ? t("downloading", { mb: Math.round(state.total / 1_000_000) }) : t("speaking")}</span>
            <span className="tabular-nums">{pct}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-pill bg-surface/10">
            <div className="bg-sunset-deep h-full transition-[width]" style={{ width: `${pct}%` }} />
          </div>
          <SmallButton onClick={cancelVoice}>
            <X className="size-3.5" />
            {t("cancel")}
          </SmallButton>
        </div>
      ) : (
        <>
          <SmallButton tone="accent" disabled={!text.trim()} onClick={() => void run()}>
            <AudioLines className="size-3.5" />
            {t("make")}
          </SmallButton>
          {!cached ? <p className="text-[11px] leading-relaxed text-surface/60">{t("firstTime", { mb: TTS_MODEL.mb })}</p> : null}
        </>
      )}
    </section>
  );
}
