"use client";

import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronLeft,
  ChevronRight,
  FlipHorizontal2,
  FlipVertical2,
  Highlighter,
  Italic,
  Loader2,
  Palette as PaletteIcon,
  Repeat,
  RotateCcw,
  RotateCw,
  Snowflake,
  Trash2,
  Undo2,
  Upload,
  X,
  SquareStack,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { Draft } from "immer";
import { useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { needsProxy, setProxies } from "@/editor/proxy";
import { DEFAULT_BACKGROUND, KEY_BLUE, KEY_GREEN, TEMPLATE_ACCENT } from "@/config/video-palette";
import { breakApartSelected, jumpKeyframe, loopSelected, mergeCaption, seek, setCanvas, splitCaptionAtPlayhead } from "@/editor/actions";
import { freezeFrame, importFont, importLut, normaliseClip, toggleReverse } from "@/editor/session";
import { useEditor, useSelectedClip } from "@/editor/store";
import { easingAt, isKeyAt, removeKeyframe, setEasingAt, setKeyframe, setValue, valueOf } from "@/engine/keyframes";
import { DEFAULT_ADJUST, DEFAULT_CHROMA, DEFAULT_MASK, FONTS, FPS_OPTIONS, LOUDNESS_TARGETS, PLATFORMS, RATIOS, RESOLUTIONS, SPEED_RAMPS } from "@/engine/presets";
import { applySpeedCurve, MAX_SPEED, MIN_SPEED } from "@/engine/speed";
import { getMedia, previousTouching, removeMarker, uid } from "@/engine/timeline";
import {
  ANIM_IN,
  ANIM_LOOP,
  ANIM_OUT,
  BLEND_MODES,
  EASINGS,
  EFFECT_IDS,
  EQ_PRESETS,
  FILTER_IDS,
  MASK_SHAPES,
  SHAPE_KINDS,
  STICKER_IDS,
  TEXT_ANIM_IN,
  TEXT_ANIM_OUT,
  TRANSITION_IDS,
  VOICE_IDS,
  type Adjust,
  type AdjustmentClip,
  type BlendMode,
  type CaptionClip,
  type Clip,
  type Direction,
  type EasingId,
  type EffectId,
  type ElementClip,
  type FilterId,
  type MediaClip,
  type Project,
  type ShapeClip,
  type SpeedPoint,
  type TextClip,
  type TransitionId,
} from "@/engine/types";
import { trackVideo } from "@/lib/analytics";
import { SmartSection } from "./smart-tools";
import { BezierEditor, GradeSection } from "./grade-tools";
import { Chips, ColorField, IconButton, KeyButton, NumberField, Section, Select, SliderRow, SmallButton, Toggle } from "./controls";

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
const deg = (v: number) => `${Math.round(v)}°`;
/** Analytics values can't contain dots. */
const propName = (path: string) => (path.startsWith("fx:") ? "effect" : path.replace(/\./g, "_"));

/** Playhead time inside the clip (µs), clamped. */
function useLocal(clip: Clip) {
  const time = useEditor((s) => s.time);
  return Math.min(Math.max(0, time - clip.start), clip.duration);
}

/**
 * A slider for a keyframable property. Without keys it edits the value; once it has keys, editing sets a key at the
 * playhead. The diamond adds or removes the key at the playhead.
 */
function Keyed({
  clip,
  path,
  label,
  min,
  max,
  step,
  format,
}: {
  clip: Clip;
  path: string;
  label: string;
  min: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
}) {
  const t = useTranslations("editor");
  const local = useLocal(clip);
  const up = useClipUpdater<Clip>(clip.id);
  const value = valueOf(clip, path, local) ?? 0;
  const animated = (clip.keyframes[path]?.length ?? 0) > 0;
  const here = isKeyAt(clip, path, local);
  return (
    <SliderRow
      label={label}
      value={Math.min(max, Math.max(min, value))}
      min={min}
      max={max}
      step={step}
      format={format}
      onStart={begin}
      onEnd={end}
      onChange={(v) =>
        up((c) => {
          if (animated) setKeyframe(c as Clip, path, local, v);
          else setValue(c as Clip, path, v);
        }, { history: false })
      }
      extra={
        <KeyButton
          state={here ? "key" : animated ? "animated" : "none"}
          label={here ? t("keys.remove") : t("keys.add")}
          onClick={() => {
            up((c) => {
              if (here) removeKeyframe(c as Clip, path, local);
              else setKeyframe(c as Clip, path, local, value);
            });
            if (!here) trackVideo("video_keyframe_added", { property: propName(path) });
          }}
        />
      }
    />
  );
}

export function Inspector() {
  const t = useTranslations("editor");
  return (
    <aside aria-label={t("inspector.label")} className="hidden w-80 shrink-0 overflow-y-auto border-s border-night-border bg-night-raised lg:block">
      <InspectorBody />
    </aside>
  );
}

/** What the inspector shows: the selected clip, several clips, or the project settings. Also used in the sheet on phones and tablets. */
export function InspectorBody() {
  const selection = useEditor((s) => s.selection);
  const clip = useSelectedClip();
  const project = useEditor((s) => s.project);
  if (!project) return null;
  return selection.length > 1 ? <ManyInspector count={selection.length} /> : clip ? <ClipInspector key={clip.id} clip={clip} project={project} /> : <ProjectInspector project={project} />;
}

function ManyInspector({ count }: { count: number }) {
  const t = useTranslations("editor");
  return (
    <div className="grid gap-3 p-4 text-sm text-surface/70">
      <p>{t("inspector.many", { n: count })}</p>
      <p className="text-[11px] leading-relaxed text-surface/50">{t("inspector.manyHint")}</p>
    </div>
  );
}

// Project ------------------------------------------------------------------------------------------

function ProjectInspector({ project }: { project: Project }) {
  const t = useTranslations("editor");
  const s = project.settings;
  const bg = s.background;
  const setBg = (b: Project["settings"]["background"]) => useEditor.getState().update((d) => void (d.settings.background = b));
  const images = project.media.filter((m) => m.kind === "image");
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
          columns={2}
          value={bg.kind}
          onChange={(k) =>
            setBg(
              k === "color"
                ? { kind: "color", color: bg.kind === "color" ? bg.color : DEFAULT_BACKGROUND }
                : k === "blur"
                  ? { kind: "blur", amount: 0.6 }
                  : k === "gradient"
                    ? { kind: "gradient", from: TEMPLATE_ACCENT, to: DEFAULT_BACKGROUND, angle: 90 }
                    : { kind: "image", mediaId: images[0]?.id ?? "", blur: 0 },
            )
          }
          options={[
            { value: "color", label: t("canvas.bgColor") },
            { value: "blur", label: t("canvas.bgBlur") },
            { value: "gradient", label: t("canvas.bgGradient") },
            { value: "image", label: t("canvas.bgImage") },
          ]}
        />
        {bg.kind === "color" ? <ColorField label={t("canvas.bgColor")} value={bg.color} onChange={(c) => setBg({ kind: "color", color: c })} /> : null}
        {bg.kind === "blur" ? <SliderRow label={t("canvas.blurAmount")} value={bg.amount} min={0} max={1} onChange={(v) => setBg({ kind: "blur", amount: v })} format={pct} onStart={begin} onEnd={end} /> : null}
        {bg.kind === "gradient" ? (
          <>
            <ColorField label={t("canvas.gradientFrom")} value={bg.from} onChange={(c) => setBg({ ...bg, from: c })} />
            <ColorField label={t("canvas.gradientTo")} value={bg.to} onChange={(c) => setBg({ ...bg, to: c })} />
            <SliderRow label={t("canvas.angle")} value={bg.angle} min={0} max={360} step={1} onChange={(v) => setBg({ ...bg, angle: v })} format={deg} onStart={begin} onEnd={end} />
          </>
        ) : null}
        {bg.kind === "image" ? (
          images.length ? (
            <>
              <Select label={t("canvas.bgImage")} value={bg.mediaId} onChange={(v) => setBg({ ...bg, mediaId: v })} options={images.map((m) => ({ value: m.id, label: m.name }))} />
              <SliderRow label={t("canvas.blurAmount")} value={bg.blur} min={0} max={1} onChange={(v) => setBg({ ...bg, blur: v })} format={pct} onStart={begin} onEnd={end} />
            </>
          ) : (
            <p className="text-[11px] text-surface/50">{t("canvas.bgImageEmpty")}</p>
          )
        ) : null}
        <p className="text-[11px] leading-relaxed text-surface/50">{t("canvas.bgHint")}</p>
      </Section>
      <Section title={t("inspector.sound")}>
        <Toggle label={t("inspector.limiter")} checked={s.limiter !== false} onChange={(v) => useEditor.getState().update((d) => void (d.settings.limiter = v))} />
        <p className="text-[11px] leading-relaxed text-surface/50">{t("inspector.limiterHint")}</p>
      </Section>
      <ProxySection project={project} />
      <MarkersSection project={project} />
      <p className="p-4 text-[11px] leading-relaxed text-surface/50">{t("inspector.nothingSelected")}</p>
    </>
  );
}

function MarkersSection({ project }: { project: Project }) {
  const t = useTranslations("editor");
  if (!project.markers.length) return null;
  return (
    <Section title={t("markers.title")}>
      <ul className="grid gap-2">
        {project.markers.map((m) => (
          <li key={m.id} className="flex items-center gap-2">
            <button
              type="button"
              className="size-3 shrink-0 rotate-45 rounded-[2px]"
              style={{ background: m.color }}
              aria-label={t("markers.jump")}
              onClick={() => seek(m.t)}
            />
            <span className="w-12 shrink-0 text-[11px] text-surface/50 tabular-nums" dir="ltr">
              {sec(m.t)}
            </span>
            <input
              value={m.label}
              placeholder={t("markers.label")}
              onKeyDown={(e) => e.stopPropagation()}
              onChange={(e) => useEditor.getState().update((d) => void (d.markers.find((x) => x.id === m.id)!.label = e.target.value.slice(0, 80)))}
              className="min-w-0 flex-1 rounded-card border border-night-border bg-ink px-2 py-1 text-xs text-surface"
            />
            <IconButton icon={Trash2} label={t("markers.remove")} size="sm" onClick={() => useEditor.getState().update((d) => removeMarker(d as Project, m.id))} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

// Clip -----------------------------------------------------------------------------------------------

function ClipInspector({ clip, project }: { clip: Clip; project: Project }) {
  const t = useTranslations("editor");
  const media = clip.type === "media" ? getMedia(project, clip.mediaId) : undefined;
  const isAudio = media?.kind === "audio";
  const isSeq = media?.kind === "sequence";
  const visual = !isAudio && clip.type !== "caption";
  const track = project.tracks.find((x) => x.id === clip.trackId);
  return (
    <>
      {track?.locked ? <p className="border-b border-night-border bg-warning/15 px-4 py-2 text-[11px]">{t("inspector.locked")}</p> : null}
      <KeysSection clip={clip} />
      {clip.type === "text" ? <TextSection clip={clip} project={project} /> : null}
      {clip.type === "caption" ? <CaptionClipSection clip={clip} /> : null}
      {clip.type === "shape" ? <ShapeSection clip={clip} /> : null}
      {clip.type === "element" ? <ElementSection clip={clip} /> : null}
      {clip.type === "adjustment" ? <AdjustmentSection clip={clip} /> : null}
      {visual && clip.type !== "adjustment" ? <TransformSection clip={clip} /> : null}
      {clip.type === "adjustment" ? <RegionSection clip={clip} /> : null}
      {clip.type === "media" && !isAudio ? <FrameSection clip={clip} /> : null}
      {isSeq ? <CompoundSection /> : null}
      {clip.type === "media" && !isSeq ? <SpeedSection clip={clip} project={project} /> : null}
      {clip.type === "media" && !isSeq ? <SmartSection key={`${clip.id}:${clip.in}:${clip.duration}:${clip.speed}:${clip.start}`} clip={clip} project={project} /> : null}
      {clip.type === "media" && (isAudio || (media?.hasAudio && (media.kind === "video" || isSeq))) ? <AudioSection clip={clip} /> : null}
      {clip.type === "media" && !isAudio ? <ChromaSection clip={clip} /> : null}
      {clip.type === "media" && !isAudio ? <ColorSection clip={clip} project={project} /> : null}
      {(clip.type === "media" && !isAudio) || clip.type === "adjustment" ? <GradeSection clip={clip} /> : null}
      {visual ? <EffectsSection clip={clip} /> : null}
      {visual && clip.type !== "adjustment" ? <MaskSection clip={clip} /> : null}
      {visual && clip.type !== "adjustment" ? <BlendSection clip={clip} /> : null}
      {visual ? <AnimationSection clip={clip} /> : null}
      {visual && previousTouching(project, clip) ? <TransitionSection clip={clip} /> : null}
    </>
  );
}

function CompoundSection() {
  const t = useTranslations("editor.compound");
  return (
    <Section title={t("title")}>
      <p className="text-[11px] leading-relaxed text-surface/50">{t("about")}</p>
      <SmallButton onClick={breakApartSelected}>
        <SquareStack className="size-3.5" />
        {t("breakApart")}
      </SmallButton>
    </Section>
  );
}

function KeysSection({ clip }: { clip: Clip }) {
  const t = useTranslations("editor");
  const local = useLocal(clip);
  const up = useClipUpdater<Clip>(clip.id);
  const count = Object.values(clip.keyframes).reduce((n, k) => n + k.length, 0);
  if (!count) return null;
  const easing = easingAt(clip, local);
  const easingId = easing ? (typeof easing === "object" ? "custom" : easing) : null;
  return (
    <Section
      title={t("keys.title")}
      action={
        <button type="button" className="text-[11px] text-surface/60 hover:text-surface" onClick={() => up((c) => void (c.keyframes = {}))}>
          {t("keys.clear")}
        </button>
      }
    >
      <div className="flex items-center gap-1">
        <IconButton icon={ChevronLeft} label={t("keys.prev")} onClick={() => jumpKeyframe(-1)} size="sm" shortcut="Alt+←" />
        <span className="flex-1 text-center text-[11px] text-surface/60">{t("keys.count", { n: count })}</span>
        <IconButton icon={ChevronRight} label={t("keys.next")} onClick={() => jumpKeyframe(1)} size="sm" shortcut="Alt+→" />
      </div>
      {easingId ? (
        <>
          <Select<EasingId | "custom">
            label={t("keys.easing")}
            value={easingId}
            onChange={(v) => {
              if (v === "custom") up((c) => setEasingAt(c as Clip, local, { bezier: [0.42, 0, 0.58, 1] }));
              else up((c) => setEasingAt(c as Clip, local, v));
            }}
            options={[...EASINGS.map((e) => ({ value: e, label: t(`easing.${e}`) })), { value: "custom" as const, label: t("easing.custom") }]}
          />
          {easingId === "custom" && easing && typeof easing === "object" ? (
            <BezierEditor value={easing.bezier} onChange={(v, final) => up((c) => setEasingAt(c as Clip, local, { bezier: v }), { history: final })} />
          ) : null}
        </>
      ) : (
        <p className="text-[11px] leading-relaxed text-surface/50">{t("keys.hint")}</p>
      )}
    </Section>
  );
}

function TransformSection({ clip }: { clip: Clip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<Clip>(clip.id);
  return (
    <Section
      title={t("inspector.transform")}
      action={
        <button
          type="button"
          className="text-[11px] text-surface/60 hover:text-surface"
          onClick={() =>
            up((c) => {
              Object.assign(c.transform, { x: 0.5, y: 0.5, scale: 1, rotation: 0, opacity: 1 });
              for (const k of ["x", "y", "scale", "rotation", "opacity"]) delete c.keyframes[k];
            })
          }
        >
          {t("inspector.reset")}
        </button>
      }
    >
      <Keyed clip={clip} path="x" label="X" min={-0.5} max={1.5} format={pct} />
      <Keyed clip={clip} path="y" label="Y" min={-0.5} max={1.5} format={pct} />
      <Keyed clip={clip} path="scale" label={t("inspector.scale")} min={0.05} max={4} format={pct} />
      <Keyed clip={clip} path="rotation" label={t("inspector.rotation")} min={-180} max={180} step={1} format={deg} />
      <Keyed clip={clip} path="opacity" label={t("inspector.opacity")} min={0} max={1} format={pct} />
    </Section>
  );
}

function FrameSection({ clip }: { clip: MediaClip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<MediaClip>(clip.id);
  const used = (tool: string) => trackVideo("video_tool_used", { tool });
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
        <button
          type="button"
          className="text-[11px] text-surface/60 hover:text-surface"
          onClick={() =>
            up((c) => {
              c.crop = { left: 0, top: 0, right: 0, bottom: 0 };
              for (const k of ["left", "top", "right", "bottom"]) delete c.keyframes[`crop.${k}`];
            })
          }
        >
          {t("inspector.reset")}
        </button>
      </div>
      {(["left", "right", "top", "bottom"] as const).map((k) => (
        <Keyed key={k} clip={clip} path={`crop.${k}`} label={t(`inspector.crop_${k}`)} min={0} max={0.9} format={pct} />
      ))}
    </Section>
  );
}

const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 4];
const RAMP_IDS = Object.keys(SPEED_RAMPS) as (keyof typeof SPEED_RAMPS)[];

function SpeedSection({ clip, project }: { clip: MediaClip; project: Project }) {
  const t = useTranslations("editor");
  const toast = useToast();
  const time = useEditor((s) => s.time);
  const [busy, setBusy] = useState<number | null>(null);
  const [freezeS, setFreezeS] = useState(2);
  const media = getMedia(project, clip.mediaId);
  const up = useClipUpdater<MediaClip>(clip.id);
  const fitNext = (d: Draft<Project>, c: Draft<MediaClip>) => {
    const next = d.clips.filter((o) => o.trackId === c.trackId && o.id !== c.id && o.start >= c.start + 1).sort((a, b) => a.start - b.start)[0];
    if (next) c.duration = Math.min(c.duration, next.start - c.start);
  };
  const setSpeed = (v: number) => {
    const speed = Math.min(MAX_SPEED, Math.max(MIN_SPEED, v));
    useEditor.getState().update((d) => {
      const c = d.clips.find((x) => x.id === clip.id) as Draft<MediaClip> | undefined;
      if (!c || c.type !== "media") return;
      // Keep the same source range: length on the timeline changes with speed.
      const source = c.duration * c.speed;
      c.speedCurve = null;
      c.speed = speed;
      c.duration = Math.max(100_000, Math.round(source / speed));
      fitNext(d, c);
    });
    trackVideo("video_tool_used", { tool: "speed" });
  };
  const setCurve = (curve: SpeedPoint[] | null, preset: string) => {
    useEditor.getState().update((d) => {
      const c = d.clips.find((x) => x.id === clip.id) as Draft<MediaClip> | undefined;
      if (!c || c.type !== "media") return;
      applySpeedCurve(c as MediaClip, curve);
      fitNext(d, c);
    });
    trackVideo("video_tool_used", { tool: "speed_ramp", preset });
  };
  if (media?.kind === "image") return null;
  const isVideo = media?.kind === "video";
  const inside = time > clip.start && time < clip.start + clip.duration;
  return (
    <Section title={t("inspector.speed")}>
      <Chips value={clip.speedCurve ? "" : String(clip.speed)} onChange={(v) => setSpeed(Number(v))} columns={6} options={SPEEDS.map((s) => ({ value: String(s), label: `${s}x` }))} />
      {!clip.speedCurve ? <NumberField label={t("inspector.speed")} value={clip.speed} min={MIN_SPEED} max={MAX_SPEED} step={0.1} suffix="x" onChange={setSpeed} /> : null}
      <p className="text-xs text-surface/60">{t("speed.ramp")}</p>
      <Chips
        columns={3}
        value={clip.speedCurve ? "custom" : "none"}
        onChange={(v) => {
          if (v === "none") setCurve(null, "none");
          else if (v === "custom") setCurve(clip.speedCurve ?? [{ u: 0, v: clip.speed }, { u: 0.5, v: clip.speed }, { u: 1, v: clip.speed }], "custom");
          else setCurve(SPEED_RAMPS[v as keyof typeof SPEED_RAMPS], v);
        }}
        options={[{ value: "none", label: t("speed.none") }, ...RAMP_IDS.map((id) => ({ value: id, label: t(`speed.${id}`) })), { value: "custom", label: t("speed.custom") }]}
      />
      {clip.speedCurve ? <CurveEditor points={clip.speedCurve} onChange={(pts, final) => up((c) => void applySpeedCurve(c as MediaClip, pts), { history: final })} /> : null}
      {media?.hasAudio ? <Toggle label={t("speed.keepPitch")} checked={clip.keepPitch} onChange={(v) => up((c) => void (c.keepPitch = v))} /> : null}
      <p className="text-[11px] leading-relaxed text-surface/50">{clip.keepPitch ? t("speed.keepPitchHint") : t("inspector.speedHint")}</p>
      {isVideo ? (
        <div className="grid gap-2 border-t border-night-border pt-3">
          <SmallButton
            disabled={busy != null || Boolean(clip.cutout)}
            onClick={async () => {
              setBusy(0);
              useEditor.setState({ busy: { label: t("reverse.working"), progress: 0 } });
              const r = await toggleReverse(clip.id, (f) => {
                setBusy(f);
                useEditor.setState({ busy: { label: t("reverse.working"), progress: f } });
              });
              setBusy(null);
              useEditor.setState({ busy: null });
              if (r === "error") toast({ tone: "error", title: t("reverse.failed") });
            }}
          >
            {busy != null ? <Loader2 className="size-3.5 animate-spin" /> : <Undo2 className="size-3.5" />}
            {busy != null ? t("reverse.progress", { n: Math.round(busy * 100) }) : clip.reversed ? t("reverse.off") : t("reverse.on")}
          </SmallButton>
          <div className="flex items-center gap-2">
            <NumberField label={t("freeze.seconds")} value={freezeS} min={0.2} max={30} step={0.5} suffix="s" onChange={setFreezeS} />
            <SmallButton
              disabled={!inside}
              onClick={async () => {
                const ok = await freezeFrame(clip.id, useEditor.getState().time, freezeS);
                if (!ok) toast({ tone: "error", title: t("freeze.failed") });
              }}
            >
              <Snowflake className="size-3.5" />
              {t("freeze.button")}
            </SmallButton>
          </div>
          {!inside ? <p className="text-[11px] text-surface/50">{t("freeze.hint")}</p> : null}
        </div>
      ) : null}
      <div className="flex items-center gap-2 border-t border-night-border pt-3">
        <span className="text-xs text-surface/75">{t("loop.label")}</span>
        {[2, 3, 4, 6].map((n) => (
          <SmallButton key={n} onClick={() => loopSelected(n)}>
            <Repeat className="size-3" />
            {n}×
          </SmallButton>
        ))}
      </div>
    </Section>
  );
}

/** Small speed curve editor: drag points, double-click to add, Alt-click to remove. Log scale 0.1x - 16x. */
function CurveEditor({ points, onChange }: { points: SpeedPoint[]; onChange: (pts: SpeedPoint[], final: boolean) => void }) {
  const t = useTranslations("editor");
  const ref = useRef<SVGSVGElement>(null);
  const W = 260;
  const H = 90;
  const lo = Math.log(MIN_SPEED);
  const hi = Math.log(MAX_SPEED);
  const toY = (v: number) => H - ((Math.log(v) - lo) / (hi - lo)) * H;
  const fromY = (y: number) => Math.exp(lo + ((H - y) / H) * (hi - lo));
  const at = (e: { clientX: number; clientY: number }) => {
    const r = ref.current!.getBoundingClientRect();
    return { u: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), v: Math.min(MAX_SPEED, Math.max(MIN_SPEED, fromY(((e.clientY - r.top) / r.height) * H))) };
  };
  const path = points.map((p, i) => `${i ? "L" : "M"}${p.u * W},${toY(p.v)}`).join(" ");
  return (
    <div>
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        className="h-24 w-full cursor-crosshair rounded-card border border-night-border bg-ink"
        onDoubleClick={(e) => {
          const p = at(e);
          onChange([...points, p].sort((a, b) => a.u - b.u), true);
        }}
        aria-label={t("speed.curve")}
        role="img"
      >
        <line x1={0} x2={W} y1={toY(1)} y2={toY(1)} className="stroke-surface/20" strokeDasharray="3 3" />
        <path d={path} fill="none" className="stroke-sunset-1" strokeWidth={2} />
        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.u * W}
            cy={toY(p.v)}
            r={5}
            className="cursor-grab fill-sunset-2 stroke-surface"
            onPointerDown={(e) => {
              e.stopPropagation();
              if (e.altKey && points.length > 2) {
                onChange(points.filter((_, j) => j !== i), true);
                return;
              }
              const edge = i === 0 || i === points.length - 1;
              const move = (ev: PointerEvent) => {
                const q = at(ev);
                const next = points.map((x, j) => (j === i ? { u: edge ? x.u : q.u, v: q.v } : x)).sort((a, b) => a.u - b.u);
                onChange(next, false);
              };
              begin();
              const stop = () => {
                window.removeEventListener("pointermove", move);
                window.removeEventListener("pointerup", stop);
                end();
              };
              window.addEventListener("pointermove", move);
              window.addEventListener("pointerup", stop);
            }}
          />
        ))}
      </svg>
      <p className="mt-1 text-[11px] text-surface/50">{t("speed.curveHint")}</p>
    </div>
  );
}

function AudioSection({ clip }: { clip: MediaClip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<MediaClip>(clip.id);
  const [target, setTarget] = useState<number>(clip.audioFx.normalize?.target ?? -14);
  const [measuring, setMeasuring] = useState(false);
  const maxFade = Math.min(10_000_000, clip.duration / 2);
  const fx = clip.audioFx;
  const used = (tool: string) => trackVideo("video_tool_used", { tool });
  return (
    <Section title={t("inspector.audio")}>
      <Toggle label={t("inspector.mute")} checked={clip.audioMuted} onChange={(v) => (up((c) => void (c.audioMuted = v)), used("mute"))} />
      <Keyed clip={clip} path="volume" label={t("inspector.volume")} min={0} max={4} format={pct} />
      <Keyed clip={clip} path="pan" label={t("audio.pan")} min={-1} max={1} format={(v) => (Math.abs(v) < 0.01 ? t("audio.centre") : v < 0 ? `L ${Math.round(-v * 100)}` : `R ${Math.round(v * 100)}`)} />
      <SliderRow label={t("inspector.fadeIn")} value={clip.fadeIn} min={0} max={maxFade} step={100_000} onChange={(v) => up((c) => void (c.fadeIn = v), { history: false })} onStart={begin} onEnd={end} format={sec} />
      <SliderRow label={t("inspector.fadeOut")} value={clip.fadeOut} min={0} max={maxFade} step={100_000} onChange={(v) => up((c) => void (c.fadeOut = v), { history: false })} onStart={begin} onEnd={end} format={sec} />
      <Select label={t("audio.eq")} value={fx.eq} onChange={(v) => (up((c) => void (c.audioFx.eq = v)), used(`eq_${v}`))} options={EQ_PRESETS.map((e) => ({ value: e, label: t(`audio.eqPreset.${e}`) }))} />
      <Select label={t("audio.voice")} value={fx.voice} onChange={(v) => (up((c) => void (c.audioFx.voice = v)), used(`voice_${v}`))} options={VOICE_IDS.map((e) => ({ value: e, label: t(`audio.voicePreset.${e}`) }))} />
      <SliderRow label={t("audio.pitch")} value={fx.pitch} min={-12} max={12} step={1} onChange={(v) => up((c) => void (c.audioFx.pitch = v), { history: false })} onStart={begin} onEnd={() => (end(), used("pitch"))} format={(v) => `${v > 0 ? "+" : ""}${v}`} />
      <SliderRow label={t("audio.compressor")} value={fx.compressor} min={0} max={1} onChange={(v) => up((c) => void (c.audioFx.compressor = v), { history: false })} onStart={begin} onEnd={() => (end(), used("compressor"))} format={pct} />
      <SliderRow label={t("audio.echo")} value={fx.echo} min={0} max={1} onChange={(v) => up((c) => void (c.audioFx.echo = v), { history: false })} onStart={begin} onEnd={() => (end(), used("echo"))} format={pct} />
      <SliderRow label={t("audio.reverb")} value={fx.reverb} min={0} max={1} onChange={(v) => up((c) => void (c.audioFx.reverb = v), { history: false })} onStart={begin} onEnd={() => (end(), used("reverb"))} format={pct} />
      <div className="grid gap-2 border-t border-night-border pt-3">
        <Select
          label={t("audio.normalize")}
          value={String(target)}
          onChange={(v) => setTarget(Number(v))}
          options={LOUDNESS_TARGETS.map((x) => ({ value: String(x.lufs), label: t(`audio.loudness.${x.id}`, { n: x.lufs }) }))}
        />
        <div className="flex items-center gap-2">
          <SmallButton
            disabled={measuring}
            onClick={async () => {
              setMeasuring(true);
              await normaliseClip(clip.id, target);
              setMeasuring(false);
            }}
          >
            {measuring ? <Loader2 className="size-3.5 animate-spin" /> : null}
            {t("audio.normalizeButton")}
          </SmallButton>
          {fx.normalize ? (
            <>
              <span className="text-[11px] text-surface/60" dir="ltr">
                {fx.normalize.gain > 0 ? "+" : ""}
                {fx.normalize.gain.toFixed(1)} dB
              </span>
              <IconButton icon={X} size="sm" label={t("audio.normalizeOff")} onClick={() => up((c) => void (c.audioFx.normalize = null))} />
            </>
          ) : null}
        </div>
      </div>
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

function AdjustSliders({ clip }: { clip: MediaClip | AdjustmentClip }) {
  const t = useTranslations("editor");
  return (
    <>
      {(Object.keys(ADJUST_RANGES) as (keyof Adjust)[]).map((k) => {
        const [min, max, step] = ADJUST_RANGES[k];
        return <Keyed key={k} clip={clip} path={`adjust.${k}`} label={t(`adjust.${k}`)} min={min} max={max} step={step} format={(v) => (k === "hue" ? deg(v) : v.toFixed(2))} />;
      })}
    </>
  );
}

function ColorSection({ clip, project }: { clip: MediaClip; project: Project }) {
  const t = useTranslations("editor");
  const toast = useToast();
  const up = useClipUpdater<MediaClip>(clip.id);
  const lutInput = useRef<HTMLInputElement>(null);
  return (
    <Section
      title={t("inspector.color")}
      action={
        <button
          type="button"
          className="text-[11px] text-surface/60 hover:text-surface"
          onClick={() =>
            up((c) => {
              c.adjust = { ...DEFAULT_ADJUST };
              c.filter = "none";
              c.lut = null;
              for (const k of Object.keys(c.keyframes)) if (k.startsWith("adjust.") || k === "filterAmount") delete c.keyframes[k];
            })
          }
        >
          {t("inspector.reset")}
        </button>
      }
    >
      <Select<FilterId> label={t("panels.filters")} value={clip.filter} onChange={(v) => (up((c) => void (c.filter = v)), trackVideo("video_effect_added", { effect: `filter-${v}` }))} options={FILTER_IDS.map((id) => ({ value: id, label: t(`filters.${id}`) }))} />
      {clip.filter !== "none" ? <Keyed clip={clip} path="filterAmount" label={t("inspector.filterAmount", { name: t(`filters.${clip.filter}`) })} min={0} max={1} format={pct} /> : null}
      <div className="grid gap-2 rounded-card border border-night-border p-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-surface/70">{t("lut.title")}</span>
          <SmallButton onClick={() => lutInput.current?.click()}>
            <Upload className="size-3" />
            {t("lut.import")}
          </SmallButton>
        </div>
        {project.luts.length ? (
          <Select
            label={t("lut.pick")}
            value={clip.lut?.id ?? ""}
            onChange={(v) => {
              up((c) => void (c.lut = v ? { id: v, amount: c.lut?.amount ?? 1 } : null));
              if (v) trackVideo("video_effect_added", { effect: "lut" });
            }}
            options={[{ value: "", label: t("lut.none") }, ...project.luts.map((l) => ({ value: l.id, label: l.name }))]}
          />
        ) : (
          <p className="text-[11px] text-surface/50">{t("lut.hint")}</p>
        )}
        {clip.lut ? <SliderRow label={t("lut.amount")} value={clip.lut.amount} min={0} max={1} onChange={(v) => up((c) => void (c.lut && (c.lut.amount = v)), { history: false })} onStart={begin} onEnd={end} format={pct} /> : null}
        <input
          ref={lutInput}
          type="file"
          accept=".cube"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            const item = await importLut(f);
            if (!item) return toast({ tone: "error", title: t("lut.failed") });
            up((c) => void (c.lut = { id: item.id, amount: 1 }));
            trackVideo("video_effect_added", { effect: "lut" });
          }}
        />
      </div>
      <AdjustSliders clip={clip} />
    </Section>
  );
}

function ChromaSection({ clip }: { clip: MediaClip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<MediaClip>(clip.id);
  const k = clip.chroma;
  return (
    <Section title={t("chroma.title")}>
      <Toggle
        label={t("chroma.on")}
        checked={Boolean(k)}
        onChange={(v) => {
          up((c) => void (c.chroma = v ? { ...DEFAULT_CHROMA, color: KEY_GREEN } : null));
          if (v) trackVideo("video_tool_used", { tool: "chroma_key" });
        }}
      />
      {k ? (
        <>
          <div className="flex gap-2">
            <SmallButton onClick={() => up((c) => void (c.chroma && (c.chroma.color = KEY_GREEN)))}>{t("chroma.green")}</SmallButton>
            <SmallButton onClick={() => up((c) => void (c.chroma && (c.chroma.color = KEY_BLUE)))}>{t("chroma.blue")}</SmallButton>
          </div>
          <ColorField label={t("chroma.color")} value={k.color} onChange={(v) => up((c) => void (c.chroma && (c.chroma.color = v)))} />
          <Keyed clip={clip} path="chroma.similarity" label={t("chroma.similarity")} min={0} max={1} format={pct} />
          <SliderRow label={t("chroma.smoothness")} value={k.smoothness} min={0} max={1} onChange={(v) => up((c) => void (c.chroma && (c.chroma.smoothness = v)), { history: false })} onStart={begin} onEnd={end} format={pct} />
          <SliderRow label={t("chroma.spill")} value={k.spill} min={0} max={1} onChange={(v) => up((c) => void (c.chroma && (c.chroma.spill = v)), { history: false })} onStart={begin} onEnd={end} format={pct} />
          <p className="text-[11px] leading-relaxed text-surface/50">{t("chroma.hint")}</p>
        </>
      ) : null}
    </Section>
  );
}

function EffectsSection({ clip }: { clip: Clip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<Clip>(clip.id);
  const free = EFFECT_IDS.filter((id) => !clip.effects.some((e) => e.type === id));
  return (
    <Section title={t("effects.title")}>
      {clip.effects.map((e) => (
        <div key={e.id} className="grid gap-1 rounded-card border border-night-border p-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-surface/80">{t(`effects.${e.type}`)}</span>
            <IconButton
              icon={X}
              size="sm"
              label={t("effects.remove")}
              onClick={() =>
                up((c) => {
                  c.effects = c.effects.filter((x) => x.id !== e.id);
                  delete c.keyframes[`fx:${e.id}`];
                })
              }
            />
          </div>
          <Keyed clip={clip} path={`fx:${e.id}`} label={t("effects.amount")} min={0} max={1} format={pct} />
        </div>
      ))}
      {free.length ? (
        <label className="grid gap-1 text-xs text-surface/75">
          {t("effects.add")}
          <select
            value=""
            onChange={(ev) => {
              const type = ev.target.value as EffectId;
              if (!type) return;
              up((c) => void c.effects.push({ id: uid("e_"), type, amount: 0.5 }));
              trackVideo("video_effect_added", { effect: type });
            }}
            className="rounded-card border border-night-border bg-ink px-2.5 py-2 text-sm text-surface"
          >
            <option value="">{t("effects.pick")}</option>
            {free.map((id) => (
              <option key={id} value={id}>
                {t(`effects.${id}`)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </Section>
  );
}

function MaskSection({ clip }: { clip: Clip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<Clip>(clip.id);
  const m = clip.mask;
  return (
    <Section title={t("mask.title")}>
      <Toggle
        label={t("mask.on")}
        checked={Boolean(m)}
        onChange={(v) => {
          up((c) => {
            c.mask = v ? { ...DEFAULT_MASK } : null;
            if (!v) for (const k of Object.keys(c.keyframes)) if (k.startsWith("mask.")) delete c.keyframes[k];
          });
          if (v) trackVideo("video_tool_used", { tool: "mask" });
        }}
      />
      {m ? (
        <>
          <Chips columns={3} value={m.shape} onChange={(v) => up((c) => void (c.mask && (c.mask.shape = v)))} options={MASK_SHAPES.map((s) => ({ value: s, label: t(`mask.${s}`) }))} />
          <Keyed clip={clip} path="mask.x" label="X" min={0} max={1} format={pct} />
          <Keyed clip={clip} path="mask.y" label="Y" min={0} max={1} format={pct} />
          <Keyed clip={clip} path="mask.w" label={t("inspector.width")} min={0.02} max={2} format={pct} />
          <Keyed clip={clip} path="mask.h" label={t("inspector.height")} min={0.02} max={2} format={pct} />
          <Keyed clip={clip} path="mask.rotation" label={t("inspector.rotation")} min={-180} max={180} step={1} format={deg} />
          <Keyed clip={clip} path="mask.feather" label={t("mask.feather")} min={0} max={0.5} format={pct} />
          <Toggle label={t("mask.invert")} checked={m.invert} onChange={(v) => up((c) => void (c.mask && (c.mask.invert = v)))} />
        </>
      ) : null}
    </Section>
  );
}

function BlendSection({ clip }: { clip: Clip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<Clip>(clip.id);
  return (
    <Section title={t("blend.title")}>
      <Select<BlendMode>
        label={t("blend.mode")}
        value={clip.blend}
        onChange={(v) => {
          up((c) => void (c.blend = v));
          if (v !== "normal") trackVideo("video_tool_used", { tool: "blend", preset: v });
        }}
        options={BLEND_MODES.map((b) => ({ value: b, label: t(`blend.${b}`) }))}
      />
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
      <Select label={t("anim.in")} value={a.in} onChange={(v) => (up((c) => void (c.animation.in = v)), trackVideo("video_effect_added", { effect: `in-${v}` }))} options={ANIM_IN.map((v) => ({ value: v, label: t(`anim.${v}`) }))} />
      {a.in !== "none" ? <SliderRow label={t("anim.duration")} value={a.inDuration} min={100_000} max={maxD} step={100_000} onChange={(v) => up((c) => void (c.animation.inDuration = v), { history: false })} onStart={begin} onEnd={end} format={sec} /> : null}
      <Select label={t("anim.out")} value={a.out} onChange={(v) => (up((c) => void (c.animation.out = v)), trackVideo("video_effect_added", { effect: `out-${v}` }))} options={ANIM_OUT.map((v) => ({ value: v, label: t(`anim.${v}`) }))} />
      {a.out !== "none" ? <SliderRow label={t("anim.duration")} value={a.outDuration} min={100_000} max={maxD} step={100_000} onChange={(v) => up((c) => void (c.animation.outDuration = v), { history: false })} onStart={begin} onEnd={end} format={sec} /> : null}
      <Select label={t("anim.loop")} value={a.loop} onChange={(v) => (up((c) => void (c.animation.loop = v)), trackVideo("video_effect_added", { effect: v }))} options={ANIM_LOOP.map((v) => ({ value: v, label: t(`anim.${v}`) }))} />
    </Section>
  );
}

const DIRECTIONAL = new Set<TransitionId>(["wipe", "slide", "push", "whip", "cube", "blinds", "wind", "warp", "window-slice", "barn-door", "rgb-split"]);

function TransitionSection({ clip }: { clip: Clip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<Clip>(clip.id);
  const tr = clip.transitionIn;
  return (
    <Section title={t("inspector.transitionIn")}>
      <Select<TransitionId | "none">
        label={t("panels.transitions")}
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
          {DIRECTIONAL.has(tr.type) ? (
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

// Text ------------------------------------------------------------------------------------------------

function wrapSelection(el: HTMLTextAreaElement | null, before: string, after: string, apply: (text: string) => void) {
  if (!el) return;
  const { selectionStart: a, selectionEnd: b, value } = el;
  if (a === b) return;
  apply(value.slice(0, a) + before + value.slice(a, b) + after + value.slice(b));
}

function TextSection({ clip, project }: { clip: TextClip; project: Project }) {
  const t = useTranslations("editor");
  const toast = useToast();
  const up = useClipUpdater<TextClip>(clip.id);
  const area = useRef<HTMLTextAreaElement>(null);
  const fontInput = useRef<HTMLInputElement>(null);
  const [richColor, setRichColor] = useState<string>(TEMPLATE_ACCENT);
  const s = clip.style;
  const a = clip.textAnim;
  const maxD = Math.max(100_000, Math.min(5_000_000, clip.duration / 2));
  const setText = (v: string) => up((c) => void (c.text = v));
  return (
    <>
      <Section title={t("inspector.text")}>
        <textarea
          ref={area}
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
        <Toggle label={t("text.rich")} checked={s.rich} onChange={(v) => up((c) => void (c.style.rich = v))} />
        {s.rich ? (
          <div className="grid gap-2">
            <div className="flex items-center gap-1">
              <IconButton icon={Bold} size="sm" label={t("text.richBold")} onClick={() => wrapSelection(area.current, "**", "**", setText)} />
              <IconButton icon={Italic} size="sm" label={t("text.richItalic")} onClick={() => wrapSelection(area.current, "*", "*", setText)} />
              <IconButton icon={Highlighter} size="sm" label={t("text.richHighlight")} onClick={() => wrapSelection(area.current, "==", "==", setText)} />
              <IconButton icon={PaletteIcon} size="sm" label={t("text.richColor")} onClick={() => wrapSelection(area.current, "[", `]{${richColor}}`, setText)} />
              <label className="relative ms-1 size-6 cursor-pointer overflow-hidden rounded-pill border border-night-border" style={{ background: richColor }}>
                <span className="sr-only">{t("text.richColor")}</span>
                <input type="color" value={richColor} onChange={(e) => setRichColor(e.target.value)} className="absolute inset-0 opacity-0" />
              </label>
            </div>
            <p className="text-[11px] leading-relaxed text-surface/50">{t("text.richHint")}</p>
            <ColorField label={t("text.highlightColor")} value={s.highlightColor} onChange={(v) => up((c) => void (c.style.highlightColor = v))} />
          </div>
        ) : null}
        <label className="grid gap-1 text-xs text-surface/75">
          {t("inspector.font")}
          <select value={s.font} onChange={(e) => up((c) => void (c.style.font = e.target.value))} className="rounded-card border border-night-border bg-ink px-2.5 py-2 text-sm text-surface" style={{ fontFamily: `"${s.font}"` }}>
            {project.fonts.map((f) => (
              <option key={f.id} value={f.family} style={{ fontFamily: `"${f.family}"` }}>
                {f.family}
              </option>
            ))}
            {FONTS.map((f) => (
              <option key={f} value={f} style={{ fontFamily: `"${f}"` }}>
                {f}
              </option>
            ))}
          </select>
        </label>
        <SmallButton onClick={() => fontInput.current?.click()}>
          <Upload className="size-3" />
          {t("text.uploadFont")}
        </SmallButton>
        <input
          ref={fontInput}
          type="file"
          accept=".ttf,.otf,.woff,.woff2"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            const family = await importFont(f);
            if (!family) return toast({ tone: "error", title: t("text.fontFailed") });
            up((c) => void (c.style.font = family));
          }}
        />
        <Keyed clip={clip} path="text.size" label={t("inspector.size")} min={12} max={400} step={1} format={(v) => `${Math.round(v)}`} />
        <div className="flex gap-1">
          <IconButton icon={Bold} label={t("inspector.bold")} active={s.bold} onClick={() => up((c) => void (c.style.bold = !c.style.bold))} />
          <IconButton icon={Italic} label={t("inspector.italic")} active={s.italic} onClick={() => up((c) => void (c.style.italic = !c.style.italic))} />
          <span className="mx-1 w-px bg-night-border" />
          <IconButton icon={AlignLeft} label={t("inspector.alignLeft")} active={s.align === "left"} onClick={() => up((c) => void (c.style.align = "left"))} />
          <IconButton icon={AlignCenter} label={t("inspector.alignCenter")} active={s.align === "center"} onClick={() => up((c) => void (c.style.align = "center"))} />
          <IconButton icon={AlignRight} label={t("inspector.alignRight")} active={s.align === "right"} onClick={() => up((c) => void (c.style.align = "right"))} />
        </div>
        <Toggle label={t("text.gradient")} checked={Boolean(s.gradient)} onChange={(v) => up((c) => void (c.style.gradient = v ? { from: c.style.color, to: TEMPLATE_ACCENT, angle: 0 } : null))} />
        {s.gradient ? (
          <>
            <ColorField label={t("canvas.gradientFrom")} value={s.gradient.from} onChange={(v) => up((c) => void (c.style.gradient && (c.style.gradient.from = v)))} />
            <ColorField label={t("canvas.gradientTo")} value={s.gradient.to} onChange={(v) => up((c) => void (c.style.gradient && (c.style.gradient.to = v)))} />
            <SliderRow label={t("canvas.angle")} value={s.gradient.angle} min={0} max={360} step={1} onChange={(v) => up((c) => void (c.style.gradient && (c.style.gradient.angle = v)), { history: false })} onStart={begin} onEnd={end} format={deg} />
          </>
        ) : (
          <ColorField label={t("inspector.textColor")} value={s.color} onChange={(v) => up((c) => void (c.style.color = v))} />
        )}
        <Keyed clip={clip} path="text.letterSpacing" label={t("inspector.letterSpacing")} min={-0.1} max={0.5} />
        <SliderRow label={t("inspector.lineHeight")} value={s.lineHeight} min={0.8} max={2.5} onChange={(v) => up((c) => void (c.style.lineHeight = v), { history: false })} onStart={begin} onEnd={end} />
        <Keyed clip={clip} path="text.curve" label={t("text.curve")} min={-1} max={1} format={(v) => v.toFixed(2)} />
        <SliderRow label={t("inspector.outline")} value={s.outlineWidth} min={0} max={20} step={0.5} onChange={(v) => up((c) => void (c.style.outlineWidth = v), { history: false })} onStart={begin} onEnd={end} format={(v) => `${v}`} />
        {s.outlineWidth > 0 ? <ColorField label={t("inspector.outlineColor")} value={s.outlineColor} onChange={(v) => up((c) => void (c.style.outlineColor = v))} /> : null}
        <Toggle label={t("inspector.shadow")} checked={s.shadow} onChange={(v) => up((c) => void (c.style.shadow = v))} />
        <Toggle label={t("text.glow")} checked={Boolean(s.glow)} onChange={(v) => up((c) => void (c.style.glow = v ? { color: c.style.color === "white" ? TEMPLATE_ACCENT : c.style.color, amount: 0.6 } : null))} />
        {s.glow ? (
          <>
            <ColorField label={t("text.glowColor")} value={s.glow.color} onChange={(v) => up((c) => void (c.style.glow && (c.style.glow.color = v)))} />
            <SliderRow label={t("text.glowAmount")} value={s.glow.amount} min={0} max={1} onChange={(v) => up((c) => void (c.style.glow && (c.style.glow.amount = v)), { history: false })} onStart={begin} onEnd={end} format={pct} />
          </>
        ) : null}
        <Toggle label={t("inspector.box")} checked={s.box} onChange={(v) => up((c) => void (c.style.box = v))} />
        {s.box ? (
          <>
            <ColorField label={t("inspector.boxColor")} value={s.boxColor} onChange={(v) => up((c) => void (c.style.boxColor = v))} />
            <SliderRow label={t("inspector.boxOpacity")} value={s.boxOpacity} min={0} max={1} onChange={(v) => up((c) => void (c.style.boxOpacity = v), { history: false })} onStart={begin} onEnd={end} format={pct} />
          </>
        ) : null}
      </Section>
      <Section title={t("text.animation")}>
        <Select label={t("anim.in")} value={a.in} onChange={(v) => (up((c) => void (c.textAnim.in = v)), trackVideo("video_effect_added", { effect: `text-in-${v}` }))} options={TEXT_ANIM_IN.map((v) => ({ value: v, label: t(`textAnim.${v}`) }))} />
        {a.in !== "none" ? <SliderRow label={t("anim.duration")} value={a.inDuration} min={100_000} max={maxD} step={100_000} onChange={(v) => up((c) => void (c.textAnim.inDuration = v), { history: false })} onStart={begin} onEnd={end} format={sec} /> : null}
        <Select label={t("anim.out")} value={a.out} onChange={(v) => (up((c) => void (c.textAnim.out = v)), trackVideo("video_effect_added", { effect: `text-out-${v}` }))} options={TEXT_ANIM_OUT.map((v) => ({ value: v, label: t(`textAnim.${v}`) }))} />
        {a.out !== "none" ? <SliderRow label={t("anim.duration")} value={a.outDuration} min={100_000} max={maxD} step={100_000} onChange={(v) => up((c) => void (c.textAnim.outDuration = v), { history: false })} onStart={begin} onEnd={end} format={sec} /> : null}
      </Section>
    </>
  );
}

function CaptionClipSection({ clip }: { clip: CaptionClip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<CaptionClip>(clip.id);
  return (
    <Section title={t("captions.line")}>
      <textarea
        value={clip.text}
        rows={3}
        dir="auto"
        aria-label={t("captions.line")}
        onFocus={begin}
        onBlur={end}
        onKeyDown={(e) => e.stopPropagation()}
        onChange={(e) =>
          up((c) => {
            c.text = e.target.value;
            c.words = null;
          }, { history: false })
        }
        className="w-full resize-y rounded-card border border-night-border bg-ink px-3 py-2 text-sm text-surface outline-none focus:border-sunset-2/60"
      />
      <div className="flex flex-wrap gap-2">
        <SmallButton onClick={splitCaptionAtPlayhead}>{t("captions.split")}</SmallButton>
        <SmallButton onClick={() => mergeCaption(clip.id)}>{t("captions.merge")}</SmallButton>
      </div>
      <p className="text-[11px] leading-relaxed text-surface/50">{t("captions.styleHint")}</p>
    </Section>
  );
}

// Shapes, elements, adjustment ------------------------------------------------------------------------

function ShapeSection({ clip }: { clip: ShapeClip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<ShapeClip>(clip.id);
  const frame = clip.shape === "frame" || clip.shape === "frame-rounded";
  return (
    <Section title={t(`shapes.${clip.shape}`)}>
      <Select label={t("shapes.kind")} value={clip.shape} onChange={(v) => up((c) => void (c.shape = v))} options={SHAPE_KINDS.map((s) => ({ value: s, label: t(`shapes.${s}`) }))} />
      <ColorField label={t("inspector.fill")} value={clip.fill} onChange={(v) => up((c) => void (c.fill = v))} />
      <Keyed clip={clip} path="shape.width" label={t("inspector.width")} min={0.01} max={1.5} format={pct} />
      <Keyed clip={clip} path="shape.height" label={t("inspector.height")} min={0.005} max={1.5} format={pct} />
      <SliderRow label={frame ? t("shapes.thickness") : t("inspector.outline")} value={clip.strokeWidth} min={0} max={60} step={1} onChange={(v) => up((c) => void (c.strokeWidth = v), { history: false })} onStart={begin} onEnd={end} format={(v) => `${v}`} />
      {clip.strokeWidth > 0 && !frame ? <ColorField label={t("inspector.outlineColor")} value={clip.stroke} onChange={(v) => up((c) => void (c.stroke = v))} /> : null}
    </Section>
  );
}

function ElementSection({ clip }: { clip: ElementClip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<ElementClip>(clip.id);
  const el = clip.element;
  const title = el.kind === "emoji" ? t("elements.emoji") : el.kind === "icon" ? t("elements.icons") : t(`elements.${el.kind}`);
  return (
    <Section title={title}>
      <Keyed clip={clip} path="element.size" label={el.kind === "progress" && el.style !== "ring" ? t("elements.thickness") : t("inspector.size")} min={0.004} max={1} format={pct} />
      {el.kind === "icon" ? <ColorField label={t("inspector.fill")} value={el.color} onChange={(v) => up((c) => void (c.element.kind === "icon" && (c.element.color = v)))} /> : null}
      {el.kind === "sticker" ? (
        <>
          <Select label={t("elements.sticker")} value={el.id} onChange={(v) => up((c) => void (c.element.kind === "sticker" && (c.element.id = v)))} options={STICKER_IDS.map((s) => ({ value: s, label: t(`stickers.${s}`) }))} />
          <label className="grid gap-1 text-xs text-surface/75">
            {t("inspector.text")}
            <input
              value={el.text}
              dir="auto"
              onKeyDown={(e) => e.stopPropagation()}
              onFocus={begin}
              onBlur={end}
              onChange={(e) => up((c) => void (c.element.kind === "sticker" && (c.element.text = e.target.value.slice(0, 40))), { history: false })}
              className="rounded-card border border-night-border bg-ink px-2.5 py-1.5 text-sm text-surface"
            />
          </label>
          <ColorField label={t("inspector.fill")} value={el.color} onChange={(v) => up((c) => void (c.element.kind === "sticker" && (c.element.color = v)))} />
        </>
      ) : null}
      {el.kind === "progress" ? (
        <>
          <Chips columns={3} value={el.style} onChange={(v) => up((c) => void (c.element.kind === "progress" && (c.element.style = v)))} options={(["bar", "line", "ring"] as const).map((s) => ({ value: s, label: t(`elements.progress_${s}`) }))} />
          <ColorField label={t("inspector.fill")} value={el.color} onChange={(v) => up((c) => void (c.element.kind === "progress" && (c.element.color = v)))} />
          <ColorField label={t("elements.track")} value={el.back} onChange={(v) => up((c) => void (c.element.kind === "progress" && (c.element.back = v)))} />
          <p className="text-[11px] leading-relaxed text-surface/50">{t("elements.progressHint")}</p>
        </>
      ) : null}
      {el.kind === "countdown" ? (
        <>
          <NumberField label={t("elements.from")} value={el.from} min={1} max={99} step={1} onChange={(v) => up((c) => void (c.element.kind === "countdown" && (c.element.from = Math.round(v))))} />
          <ColorField label={t("inspector.fill")} value={el.color} onChange={(v) => up((c) => void (c.element.kind === "countdown" && (c.element.color = v)))} />
          <p className="text-[11px] leading-relaxed text-surface/50">{t("elements.countdownHint")}</p>
        </>
      ) : null}
    </Section>
  );
}

function AdjustmentSection({ clip }: { clip: AdjustmentClip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<AdjustmentClip>(clip.id);
  return (
    <Section title={t("adjustment.title")}>
      <p className="text-[11px] leading-relaxed text-surface/50">{t("adjustment.hint")}</p>
      <Keyed clip={clip} path="opacity" label={t("adjustment.strength")} min={0} max={1} format={pct} />
      <Select<FilterId> label={t("panels.filters")} value={clip.filter} onChange={(v) => up((c) => void (c.filter = v))} options={FILTER_IDS.map((id) => ({ value: id, label: t(`filters.${id}`) }))} />
      {clip.filter !== "none" ? <Keyed clip={clip} path="filterAmount" label={t("inspector.filterAmount", { name: t(`filters.${clip.filter}`) })} min={0} max={1} format={pct} /> : null}
      <AdjustSliders clip={clip} />
    </Section>
  );
}

function RegionSection({ clip }: { clip: AdjustmentClip }) {
  const t = useTranslations("editor");
  const up = useClipUpdater<AdjustmentClip>(clip.id);
  const r = clip.region;
  return (
    <Section title={t("adjustment.region")}>
      <Chips
        columns={3}
        value={r.shape}
        onChange={(v) =>
          up((c) => {
            c.region.shape = v;
            if (v !== "full" && c.region.w >= 1) {
              c.region.w = 0.3;
              c.region.h = 0.3;
              c.region.feather = 0.15;
            }
          })
        }
        options={(["full", "rect", "ellipse"] as const).map((s) => ({ value: s, label: t(`adjustment.${s}`) }))}
      />
      {r.shape !== "full" ? (
        <>
          <Keyed clip={clip} path="x" label="X" min={0} max={1} format={pct} />
          <Keyed clip={clip} path="y" label="Y" min={0} max={1} format={pct} />
          <Keyed clip={clip} path="region.w" label={t("inspector.width")} min={0.02} max={1.5} format={pct} />
          <Keyed clip={clip} path="region.h" label={t("inspector.height")} min={0.02} max={1.5} format={pct} />
          <Keyed clip={clip} path="rotation" label={t("inspector.rotation")} min={-180} max={180} step={1} format={deg} />
          <SliderRow label={t("mask.feather")} value={r.feather} min={0} max={0.8} onChange={(v) => up((c) => void (c.region.feather = v), { history: false })} onStart={begin} onEnd={end} format={pct} />
          <p className="text-[11px] leading-relaxed text-surface/50">{t("adjustment.regionHint")}</p>
        </>
      ) : null}
    </Section>
  );
}

/** Smooth editing for big videos: light copies for the preview. Shown when the project has a big video. */
function ProxySection({ project }: { project: Project }) {
  const t = useTranslations("editor");
  const on = useEditor((s) => s.proxies);
  const job = useEditor((s) => s.proxyJob);
  const big = project.media.filter(needsProxy);
  if (!big.length) return null;
  const ready = big.filter((m) => project.media.some((x) => x.derived?.kind === "proxy" && x.derived.from === m.id)).length;
  return (
    <Section title={t("proxy.title")}>
      <div data-proxy-toggle>
        <Toggle label={t("proxy.toggle")} checked={on} onChange={setProxies} />
      </div>
      <p className="text-[11px] leading-relaxed text-surface/50">{t("proxy.hint")}</p>
      {on ? (
        <p className="text-xs text-surface/75 tabular-nums" data-proxy-status>
          {job ? t("proxy.making", { percent: Math.round(job.progress * 100), left: job.queued }) : t("proxy.ready", { ready, total: big.length })}
        </p>
      ) : null}
    </Section>
  );
}
