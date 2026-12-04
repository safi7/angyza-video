"use client";

import { AlignCenter, AlignLeft, AlignRight, Bold, FlipHorizontal2, FlipVertical2, Italic, RotateCcw, RotateCw } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Draft } from "immer";
import { setCanvas } from "@/editor/actions";
import { useEditor, useSelectedClip } from "@/editor/store";
import { DEFAULT_ADJUST, FONTS, FPS_OPTIONS, PLATFORMS, RATIOS, RESOLUTIONS } from "@/engine/presets";
import { getMedia, maxEndExtension, previousTouching } from "@/engine/timeline";
import { ANIM_IN, ANIM_LOOP, ANIM_OUT, TRANSITION_IDS, type Adjust, type Clip, type Direction, type ElementClip, type MediaClip, type Project, type ShapeClip, type TextClip } from "@/engine/types";
import { trackVideo } from "@/lib/analytics";
import { DEFAULT_BACKGROUND } from "@/config/video-palette";
import { Chips, ColorField, IconButton, NumberField, Section, SliderRow, Toggle } from "./controls";

type Updater<T extends Clip> = (fn: (c: Draft<T>) => void, opts?: { history?: boolean }) => void;

function useClipUpdater<T extends Clip>(id: string): Updater<T> {
  return (fn, opts) =>
    useEditor.getState().update((d) => {
      const c = d.clips.find((x) => x.id === id) as Draft<T> | undefined;
      if (c) fn(c);
    }, opts);
}

const begin = () => useEditor.getState().beginGesture();
const end = () => useEditor.getState().endGesture();
const pct = (v: number) => `${Math.round(v * 100)}%`;
const sec = (us: number) => `${(us / 1_000_000).toFixed(1)}s`;

export function Inspector() {
  const t = useTranslations("editor");
  const selection = useEditor((s) => s.selection);
  const clip = useSelectedClip();
  const project = useEditor((s) => s.project);
  if (!project) return null;
  return (
    <aside aria-label={t("inspector.label")} className="hidden w-80 shrink-0 overflow-y-auto border-s border-night-border bg-night-raised lg:block">
      {selection.length > 1 ? (
        <p className="p-4 text-sm text-surface/70">{t("inspector.many", { n: selection.length })}</p>
      ) : clip ? (
        <ClipInspector key={clip.id} clip={clip} project={project} />
      ) : (
        <ProjectInspector project={project} />
      )}
    </aside>
  );
}

function ProjectInspector({ project }: { project: Project }) {
  const t = useTranslations("editor");
  const s = project.settings;
  const bg = s.background;
  const setBg = (b: Project["settings"]["background"]) => useEditor.getState().update((d) => void (d.settings.background = b));
  return (
    <>
      <Section title={t("canvas.title")}>
        <Chips
          label={t("canvas.ratio")}
          columns={3}
          value={s.ratioId}
          onChange={(id) => setCanvas({ ratioId: id })}
          options={RATIOS.map((r) => ({ value: r.id, label: r.label, title: t(`ratioHint.${r.hint}`) }))}
        />
        <label className="grid gap-1 text-xs text-surface/75">
          {t("canvas.platform")}
          <select
            value=""
            onChange={(e) => e.target.value && setCanvas({ platform: e.target.value })}
            className="rounded-card border border-night-border bg-ink px-2.5 py-2 text-sm text-surface"
          >
            <option value="">{t("canvas.pickPlatform")}</option>
            {PLATFORMS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.ratio}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <NumberField label={t("canvas.width")} value={s.width} min={16} max={4096} step={2} onChange={(v) => setCanvas({ width: v, height: s.height })} suffix="px" />
          <NumberField label={t("canvas.height")} value={s.height} min={16} max={4096} step={2} onChange={(v) => setCanvas({ width: s.width, height: v })} suffix="px" />
        </div>
        <p className="text-xs text-surface/60">{t("canvas.resolution")}</p>
        <Chips
          columns={5}
          value={String(Math.min(s.width, s.height))}
          onChange={(v) => setCanvas({ resolution: Number(v) })}
          options={RESOLUTIONS.map((r) => ({ value: String(r), label: r === 2160 ? "4K" : `${r}p` }))}
        />
        <p className="text-xs text-surface/60">{t("canvas.fps")}</p>
        <Chips columns={5} value={String(s.fps)} onChange={(v) => setCanvas({ fps: Number(v) })} options={FPS_OPTIONS.map((f) => ({ value: String(f), label: String(f) }))} />
      </Section>
      <Section title={t("canvas.background")}>
        <Chips
          value={bg.kind}
          onChange={(k) => setBg(k === "color" ? { kind: "color", color: bg.kind === "color" ? bg.color : DEFAULT_BACKGROUND } : { kind: "blur", amount: 0.6 })}
          options={[
            { value: "color", label: t("canvas.bgColor") },
            { value: "blur", label: t("canvas.bgBlur") },
          ]}
        />
        {bg.kind === "color" ? <ColorField label={t("canvas.bgColor")} value={bg.color} onChange={(c) => setBg({ kind: "color", color: c })} /> : null}
        {bg.kind === "blur" ? <SliderRow label={t("canvas.blurAmount")} value={bg.amount} min={0} max={1} onChange={(v) => setBg({ kind: "blur", amount: v })} format={pct} onStart={begin} onEnd={end} /> : null}
        <p className="text-[11px] leading-relaxed text-surface/50">{t("canvas.bgHint")}</p>
      </Section>
      <p className="p-4 text-[11px] leading-relaxed text-surface/50">{t("inspector.nothingSelected")}</p>
    </>
  );
}

function ClipInspector({ clip, project }: { clip: Clip; project: Project }) {
  const media = clip.type === "media" ? getMedia(project, clip.mediaId) : undefined;
  const isAudio = media?.kind === "audio";
  return (
    <>
      {clip.type === "text" ? <TextSection clip={clip} /> : null}
      {clip.type === "shape" ? <ShapeSection clip={clip} /> : null}
      {clip.type === "element" ? <ElementSection clip={clip} /> : null}
      {!isAudio ? <TransformSection clip={clip} /> : null}
      {clip.type === "media" && !isAudio ? <FrameSection clip={clip} /> : null}
      {clip.type === "media" ? <SpeedSection clip={clip} project={project} /> : null}
      {clip.type === "media" && (isAudio || (media?.hasAudio && media.kind === "video")) ? <AudioSection clip={clip} /> : null}
      {clip.type === "media" && !isAudio ? <ColorSection clip={clip} /> : null}
      {!isAudio ? <AnimationSection clip={clip} /> : null}
      {!isAudio && previousTouching(project, clip) ? <TransitionSection clip={clip} /> : null}
    </>
  );
}

function TransformSection({ clip }: { clip: Clip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<Clip>(clip.id);
  const tr = clip.transform;
  return (
    <Section
      title={t("inspector.transform")}
      action={
        <button type="button" className="text-[11px] text-surface/60 hover:text-surface" onClick={() => up((c) => void Object.assign(c.transform, { x: 0.5, y: 0.5, scale: 1, rotation: 0, opacity: 1 }))}>
          {t("inspector.reset")}
        </button>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        <NumberField label="X" value={tr.x * 100} step={1} suffix="%" onChange={(v) => up((c) => void (c.transform.x = v / 100))} />
        <NumberField label="Y" value={tr.y * 100} step={1} suffix="%" onChange={(v) => up((c) => void (c.transform.y = v / 100))} />
      </div>
      <SliderRow label={t("inspector.scale")} value={tr.scale} min={0.05} max={4} onChange={(v) => up((c) => void (c.transform.scale = v), { history: false })} onStart={begin} onEnd={end} format={pct} />
      <SliderRow label={t("inspector.rotation")} value={tr.rotation} min={-180} max={180} step={1} onChange={(v) => up((c) => void (c.transform.rotation = v), { history: false })} onStart={begin} onEnd={end} format={(v) => `${Math.round(v)}°`} />
      <SliderRow label={t("inspector.opacity")} value={tr.opacity} min={0} max={1} onChange={(v) => up((c) => void (c.transform.opacity = v), { history: false })} onStart={begin} onEnd={end} format={pct} />
    </Section>
  );
}

function FrameSection({ clip }: { clip: MediaClip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<MediaClip>(clip.id);
  const used = (tool: string) => trackVideo("video_tool_used", { tool });
  const crop = clip.crop;
  const setCrop = (k: keyof typeof crop, v: number) =>
    up((c) => {
      const opposite = { left: "right", right: "left", top: "bottom", bottom: "top" } as const;
      c.crop[k] = Math.min(v, 0.95 - c.crop[opposite[k]]);
    }, { history: false });
  return (
    <Section title={t("inspector.frame")}>
      <Chips
        value={clip.fit}
        onChange={(v) => {
          up((c) => void (c.fit = v));
          used(`fit-${v}`);
        }}
        options={[
          { value: "fit", label: t("inspector.fit") },
          { value: "fill", label: t("inspector.fill") },
          { value: "stretch", label: t("inspector.stretch") },
        ]}
      />
      <div className="flex gap-1">
        <IconButton icon={RotateCcw} label={t("inspector.rotateLeft")} onClick={() => (up((c) => void (c.rotate90 = (c.rotate90 + 270) % 360)), used("rotate"))} />
        <IconButton icon={RotateCw} label={t("inspector.rotateRight")} onClick={() => (up((c) => void (c.rotate90 = (c.rotate90 + 90) % 360)), used("rotate"))} />
        <IconButton icon={FlipHorizontal2} label={t("inspector.flipH")} active={clip.flipH} onClick={() => (up((c) => void (c.flipH = !c.flipH)), used("flip"))} />
        <IconButton icon={FlipVertical2} label={t("inspector.flipV")} active={clip.flipV} onClick={() => (up((c) => void (c.flipV = !c.flipV)), used("flip"))} />
      </div>
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-surface/70">{t("inspector.crop")}</p>
        <button type="button" className="text-[11px] text-surface/60 hover:text-surface" onClick={() => up((c) => void (c.crop = { left: 0, top: 0, right: 0, bottom: 0 }))}>
          {t("inspector.reset")}
        </button>
      </div>
      {(["left", "right", "top", "bottom"] as const).map((k) => (
        <SliderRow
          key={k}
          label={t(`inspector.crop_${k}`)}
          value={crop[k]}
          min={0}
          max={0.9}
          onChange={(v) => setCrop(k, v)}
          onStart={begin}
          onEnd={() => {
            end();
            used("crop");
          }}
          format={pct}
        />
      ))}
    </Section>
  );
}

const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 4];

function SpeedSection({ clip, project }: { clip: MediaClip; project: Project }) {
  const t = useTranslations("editor");
  const media = getMedia(project, clip.mediaId);
  const setSpeed = (v: number) => {
    const speed = Math.min(16, Math.max(0.1, v));
    useEditor.getState().update((d) => {
      const c = d.clips.find((x) => x.id === clip.id) as Draft<MediaClip> | undefined;
      if (!c || c.type !== "media") return;
      // Keep the same source range: length on the timeline changes with speed.
      const source = c.duration * c.speed;
      c.speed = speed;
      let dur = source / speed;
      // Don't overlap the next clip on the track.
      const next = d.clips.filter((o) => o.trackId === c.trackId && o.id !== c.id && o.start >= c.start + 1).sort((a, b) => a.start - b.start)[0];
      if (next) dur = Math.min(dur, next.start - c.start);
      c.duration = Math.max(100_000, Math.round(dur));
      void maxEndExtension;
    });
    trackVideo("video_tool_used", { tool: "speed" });
  };
  if (media?.kind === "image") return null;
  return (
    <Section title={t("inspector.speed")}>
      <Chips value={String(clip.speed)} onChange={(v) => setSpeed(Number(v))} columns={6} options={SPEEDS.map((s) => ({ value: String(s), label: `${s}x` }))} />
      <NumberField label={t("inspector.speed")} value={clip.speed} min={0.1} max={16} step={0.1} suffix="x" onChange={setSpeed} />
      <p className="text-[11px] leading-relaxed text-surface/50">{t("inspector.speedHint")}</p>
    </Section>
  );
}

function AudioSection({ clip }: { clip: MediaClip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<MediaClip>(clip.id);
  const maxFade = Math.min(10_000_000, clip.duration / 2);
  return (
    <Section title={t("inspector.audio")}>
      <Toggle label={t("inspector.mute")} checked={clip.audioMuted} onChange={(v) => (up((c) => void (c.audioMuted = v)), trackVideo("video_tool_used", { tool: "mute" }))} />
      <SliderRow label={t("inspector.volume")} value={clip.volume} min={0} max={4} onChange={(v) => up((c) => void (c.volume = v), { history: false })} onStart={begin} onEnd={end} format={pct} />
      <SliderRow label={t("inspector.fadeIn")} value={clip.fadeIn} min={0} max={maxFade} step={100_000} onChange={(v) => up((c) => void (c.fadeIn = v), { history: false })} onStart={begin} onEnd={end} format={sec} />
      <SliderRow label={t("inspector.fadeOut")} value={clip.fadeOut} min={0} max={maxFade} step={100_000} onChange={(v) => up((c) => void (c.fadeOut = v), { history: false })} onStart={begin} onEnd={end} format={sec} />
    </Section>
  );
}

const ADJUST_RANGES: Record<keyof Adjust, [number, number, number]> = {
  brightness: [-1, 1, 0.01],
  contrast: [-1, 1, 0.01],
  saturation: [-1, 1, 0.01],
  exposure: [-2, 2, 0.01],
  temperature: [-1, 1, 0.01],
  tint: [-1, 1, 0.01],
  hue: [-180, 180, 1],
  vignette: [0, 1, 0.01],
};

function ColorSection({ clip }: { clip: MediaClip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<MediaClip>(clip.id);
  return (
    <Section
      title={t("inspector.color")}
      action={
        <button type="button" className="text-[11px] text-surface/60 hover:text-surface" onClick={() => up((c) => void ((c.adjust = { ...DEFAULT_ADJUST }), (c.filter = "none")))}>
          {t("inspector.reset")}
        </button>
      }
    >
      {clip.filter !== "none" ? (
        <SliderRow label={t("inspector.filterAmount", { name: t(`filters.${clip.filter}`) })} value={clip.filterAmount} min={0} max={1} onChange={(v) => up((c) => void (c.filterAmount = v), { history: false })} onStart={begin} onEnd={end} format={pct} />
      ) : null}
      {(Object.keys(ADJUST_RANGES) as (keyof Adjust)[]).map((k) => {
        const [min, max, step] = ADJUST_RANGES[k];
        return (
          <SliderRow
            key={k}
            label={t(`adjust.${k}`)}
            value={clip.adjust[k]}
            min={min}
            max={max}
            step={step}
            onChange={(v) => up((c) => void (c.adjust[k] = v), { history: false })}
            onStart={begin}
            onEnd={() => {
              end();
              trackVideo("video_effect_added", { effect: k });
            }}
            format={(v) => (k === "hue" ? `${Math.round(v)}°` : v.toFixed(2))}
          />
        );
      })}
    </Section>
  );
}

function AnimationSection({ clip }: { clip: Clip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<Clip>(clip.id);
  const a = clip.animation;
  const maxD = Math.max(100_000, Math.min(5_000_000, clip.duration / 2));
  return (
    <Section title={t("inspector.animation")}>
      <p className="text-xs text-surface/60">{t("anim.in")}</p>
      <Chips value={a.in} columns={2} onChange={(v) => (up((c) => void (c.animation.in = v)), trackVideo("video_effect_added", { effect: `in-${v}` }))} options={ANIM_IN.map((v) => ({ value: v, label: t(`anim.${v}`) }))} />
      {a.in !== "none" ? <SliderRow label={t("anim.duration")} value={a.inDuration} min={100_000} max={maxD} step={100_000} onChange={(v) => up((c) => void (c.animation.inDuration = v), { history: false })} onStart={begin} onEnd={end} format={sec} /> : null}
      <p className="text-xs text-surface/60">{t("anim.out")}</p>
      <Chips value={a.out} columns={2} onChange={(v) => (up((c) => void (c.animation.out = v)), trackVideo("video_effect_added", { effect: `out-${v}` }))} options={ANIM_OUT.map((v) => ({ value: v, label: t(`anim.${v}`) }))} />
      {a.out !== "none" ? <SliderRow label={t("anim.duration")} value={a.outDuration} min={100_000} max={maxD} step={100_000} onChange={(v) => up((c) => void (c.animation.outDuration = v), { history: false })} onStart={begin} onEnd={end} format={sec} /> : null}
      <p className="text-xs text-surface/60">{t("anim.loop")}</p>
      <Chips value={a.loop} onChange={(v) => (up((c) => void (c.animation.loop = v)), trackVideo("video_effect_added", { effect: v }))} options={ANIM_LOOP.map((v) => ({ value: v, label: t(`anim.${v}`) }))} />
    </Section>
  );
}

function TransitionSection({ clip }: { clip: Clip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<Clip>(clip.id);
  const tr = clip.transitionIn;
  return (
    <Section title={t("inspector.transitionIn")}>
      <Chips
        columns={2}
        value={tr?.type ?? "none"}
        onChange={(v) => {
          up((c) => void (c.transitionIn = v === "none" ? null : { type: v, duration: c.transitionIn?.duration ?? 600_000, direction: c.transitionIn?.direction ?? "left" }));
          if (v !== "none") trackVideo("video_transition_added", { transition: v, count: 1 });
        }}
        options={[{ value: "none" as const, label: t("transitions.none") }, ...TRANSITION_IDS.map((id) => ({ value: id, label: t(`transitions.${id}`) }))]}
      />
      {tr ? (
        <>
          <SliderRow label={t("anim.duration")} value={tr.duration} min={100_000} max={Math.min(3_000_000, clip.duration)} step={100_000} onChange={(v) => up((c) => void (c.transitionIn && (c.transitionIn.duration = v)), { history: false })} onStart={begin} onEnd={end} format={sec} />
          {tr.type === "wipe" || tr.type === "slide" || tr.type === "push" ? (
            <Chips<Direction>
              columns={4}
              value={tr.direction}
              onChange={(v) => up((c) => void (c.transitionIn && (c.transitionIn.direction = v)))}
              options={(["left", "right", "up", "down"] as const).map((d) => ({ value: d, label: t(`dir.${d}`) }))}
            />
          ) : null}
        </>
      ) : null}
    </Section>
  );
}

function TextSection({ clip }: { clip: TextClip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<TextClip>(clip.id);
  const s = clip.style;
  return (
    <Section title={t("inspector.text")}>
      <textarea
        value={clip.text}
        rows={3}
        dir="auto"
        aria-label={t("inspector.text")}
        onFocus={begin}
        onBlur={end}
        onKeyDown={(e) => e.stopPropagation()}
        onChange={(e) => up((c) => void (c.text = e.target.value), { history: false })}
        className="w-full resize-y rounded-card border border-night-border bg-ink px-3 py-2 text-sm text-surface outline-none focus:border-sunset-2/60"
      />
      <label className="grid gap-1 text-xs text-surface/75">
        {t("inspector.font")}
        <select value={s.font} onChange={(e) => up((c) => void (c.style.font = e.target.value))} className="rounded-card border border-night-border bg-ink px-2.5 py-2 text-sm text-surface" style={{ fontFamily: `"${s.font}"` }}>
          {FONTS.map((f) => (
            <option key={f} value={f} style={{ fontFamily: `"${f}"` }}>
              {f}
            </option>
          ))}
        </select>
      </label>
      <SliderRow label={t("inspector.size")} value={s.size} min={12} max={400} step={1} onChange={(v) => up((c) => void (c.style.size = v), { history: false })} onStart={begin} onEnd={end} format={(v) => `${Math.round(v)}`} />
      <div className="flex gap-1">
        <IconButton icon={Bold} label={t("inspector.bold")} active={s.bold} onClick={() => up((c) => void (c.style.bold = !c.style.bold))} />
        <IconButton icon={Italic} label={t("inspector.italic")} active={s.italic} onClick={() => up((c) => void (c.style.italic = !c.style.italic))} />
        <span className="mx-1 w-px bg-night-border" />
        <IconButton icon={AlignLeft} label={t("inspector.alignLeft")} active={s.align === "left"} onClick={() => up((c) => void (c.style.align = "left"))} />
        <IconButton icon={AlignCenter} label={t("inspector.alignCenter")} active={s.align === "center"} onClick={() => up((c) => void (c.style.align = "center"))} />
        <IconButton icon={AlignRight} label={t("inspector.alignRight")} active={s.align === "right"} onClick={() => up((c) => void (c.style.align = "right"))} />
      </div>
      <ColorField label={t("inspector.textColor")} value={s.color} onChange={(v) => up((c) => void (c.style.color = v))} />
      <SliderRow label={t("inspector.letterSpacing")} value={s.letterSpacing} min={-0.1} max={0.5} onChange={(v) => up((c) => void (c.style.letterSpacing = v), { history: false })} onStart={begin} onEnd={end} />
      <SliderRow label={t("inspector.lineHeight")} value={s.lineHeight} min={0.8} max={2.5} onChange={(v) => up((c) => void (c.style.lineHeight = v), { history: false })} onStart={begin} onEnd={end} />
      <SliderRow label={t("inspector.outline")} value={s.outlineWidth} min={0} max={20} step={0.5} onChange={(v) => up((c) => void (c.style.outlineWidth = v), { history: false })} onStart={begin} onEnd={end} format={(v) => `${v}`} />
      {s.outlineWidth > 0 ? <ColorField label={t("inspector.outlineColor")} value={s.outlineColor} onChange={(v) => up((c) => void (c.style.outlineColor = v))} /> : null}
      <Toggle label={t("inspector.shadow")} checked={s.shadow} onChange={(v) => up((c) => void (c.style.shadow = v))} />
      <Toggle label={t("inspector.box")} checked={s.box} onChange={(v) => up((c) => void (c.style.box = v))} />
      {s.box ? (
        <>
          <ColorField label={t("inspector.boxColor")} value={s.boxColor} onChange={(v) => up((c) => void (c.style.boxColor = v))} />
          <SliderRow label={t("inspector.boxOpacity")} value={s.boxOpacity} min={0} max={1} onChange={(v) => up((c) => void (c.style.boxOpacity = v), { history: false })} onStart={begin} onEnd={end} format={pct} />
        </>
      ) : null}
    </Section>
  );
}

function ShapeSection({ clip }: { clip: ShapeClip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<ShapeClip>(clip.id);
  return (
    <Section title={t(`shapes.${clip.shape}`)}>
      <ColorField label={t("inspector.fill")} value={clip.fill} onChange={(v) => up((c) => void (c.fill = v))} />
      <SliderRow label={t("inspector.width")} value={clip.width} min={0.01} max={1.5} onChange={(v) => up((c) => void (c.width = v), { history: false })} onStart={begin} onEnd={end} format={pct} />
      <SliderRow label={t("inspector.height")} value={clip.height} min={0.005} max={1.5} onChange={(v) => up((c) => void (c.height = v), { history: false })} onStart={begin} onEnd={end} format={pct} />
      <SliderRow label={t("inspector.outline")} value={clip.strokeWidth} min={0} max={40} step={1} onChange={(v) => up((c) => void (c.strokeWidth = v), { history: false })} onStart={begin} onEnd={end} format={(v) => `${v}`} />
      {clip.strokeWidth > 0 ? <ColorField label={t("inspector.outlineColor")} value={clip.stroke} onChange={(v) => up((c) => void (c.stroke = v))} /> : null}
    </Section>
  );
}

function ElementSection({ clip }: { clip: ElementClip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<ElementClip>(clip.id);
  return (
    <Section title={clip.element.kind === "emoji" ? t("elements.emoji") : t("elements.icons")}>
      <SliderRow label={t("inspector.size")} value={clip.size} min={0.02} max={1} onChange={(v) => up((c) => void (c.size = v), { history: false })} onStart={begin} onEnd={end} format={pct} />
      {clip.element.kind === "icon" ? (
        <ColorField label={t("inspector.fill")} value={clip.element.color} onChange={(v) => up((c) => void (c.element.kind === "icon" && (c.element.color = v)))} />
      ) : null}
    </Section>
  );
}
