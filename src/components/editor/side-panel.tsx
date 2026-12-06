"use client";

import {
  Library,
  Blend,
  Captions,
  Circle,
  Download,
  Film,
  Image as ImageIcon,
  LayoutGrid,
  LayoutTemplate,
  Mic,
  Monitor,
  Music,
  Palette,
  Plus,
  Replace,
  Search,
  Shapes,
  Shuffle,
  Sparkles,
  Square,
  Trash2,
  Type,
  Upload,
  Video,
  Wand2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { DEFAULT_DARK, DEFAULT_LIGHT, TEMPLATE_ACCENT, VIDEO_SWATCHES } from "@/config/video-palette";
import {
  addAdjustment,
  addCaptionAtPlayhead,
  addEffect,
  addElement,
  addShape,
  addTemplate,
  addText,
  applyTransition,
  applyTransitionToAll,
  captionFile,
  importCaptionText,
  layoutSelected,
  placeLogo,
  removeCaptions,
  replaceSelected,
  seek,
  setCaptionPreset,
  splitCaptionAtPlayhead,
} from "@/editor/actions";
import { download, fileName } from "@/editor/export-job";
import { canRecordScreen, inputLevel, isRecordingSupported, recordingSeconds, startRecording, stopRecording, type RecordKind } from "@/editor/recording";
import { getRuntime, importLut } from "@/editor/session";
import { useEditor, type PanelId } from "@/editor/store";
import { captionLines, captionTracks } from "@/engine/captions";
import { CAPTION_STYLES, FONTS, LAYOUT_IDS, LAYOUTS, TEXT_PRESETS } from "@/engine/presets";
import { TEMPLATE_IDS, type TemplateId } from "@/engine/templates";
import { addMediaToTimeline, previousTouching } from "@/engine/timeline";
import {
  CAPTION_PRESETS,
  EFFECT_IDS,
  FILTER_IDS,
  SHAPE_KINDS,
  STICKER_IDS,
  TRANSITION_IDS,
  type CaptionStyle,
  type FilterId,
  type MediaClip,
  type MediaItem,
  type Project,
  type TransitionId,
} from "@/engine/types";
import { trackVideo } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { AutoCaptions, LibraryPanel, StockSounds, VoiceFromText } from "./lazy";
import { ColorField, formatTime, PanelTitle, Select, SliderRow, SmallButton, Toggle } from "./controls";
import { MEDIA_DRAG_TYPE } from "./timeline";

const TABS: { id: PanelId; icon: typeof Film }[] = [
  { id: "media", icon: Film },
  { id: "text", icon: Type },
  { id: "elements", icon: Shapes },
  { id: "audio", icon: Music },
  { id: "captions", icon: Captions },
  { id: "record", icon: Mic },
  { id: "transitions", icon: Blend },
  { id: "filters", icon: Palette },
  { id: "effects", icon: Wand2 },
  { id: "templates", icon: LayoutTemplate },
  { id: "library", icon: Library },
];

export const ICON_CHOICES = [
  "Heart", "Star", "ThumbsUp", "Smile", "Sparkles", "Flame", "Zap", "Sun", "Moon", "Cloud", "Music", "Camera",
  "Video", "Mic", "Play", "Pause", "Check", "X", "ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "ChevronRight", "MousePointerClick",
  "Bell", "MessageCircle", "Share2", "Bookmark", "MapPin", "Phone", "Mail", "Globe", "ShoppingCart", "Gift", "Tag", "Clock",
  "Calendar", "Trophy", "Crown", "Rocket", "Lightbulb", "Coffee", "Pizza", "Plane", "Car", "Home", "Users", "Hash",
] as const;

export const EMOJI_CHOICES = [
  "😀", "😂", "🥹", "😍", "🤩", "😎", "🤔", "😮", "😢", "😡", "🥳", "😴", "👍", "👏", "🙌", "🙏", "💪", "👀", "✨", "🔥",
  "💯", "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "⭐", "🌟", "⚡", "🎉", "🎁", "🎵", "🎬", "📸", "📣", "💡", "✅", "❌",
  "⚠️", "➡️", "⬅️", "⬆️", "⬇️", "📍", "🕒", "🌍", "☀️", "🌙", "🌈", "🍕", "☕", "🚀", "🏆", "👑", "💰", "🛒", "📱", "💻",
];

export function SidePanel({ onPickFiles, onPickAudio }: { onPickFiles: () => void; onPickAudio: () => void }) {
  const t = useTranslations("editor");
  const panel = useEditor((s) => s.panel);
  return (
    <div className="hidden min-h-0 shrink-0 border-e border-night-border bg-night-raised md:flex">
      <nav aria-label={t("panels.label")} className="flex w-16 shrink-0 flex-col items-center gap-0.5 overflow-y-auto border-e border-night-border py-2">
        {TABS.map(({ id, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={panel === id ? "page" : undefined}
            onClick={() => openPanel(id)}
            className={cn(
              "flex w-14 shrink-0 flex-col items-center gap-1 rounded-card py-1.5 text-[10px] font-medium transition-colors",
              panel === id ? "bg-brand/30 text-surface" : "text-surface/60 hover:bg-surface/10 hover:text-surface",
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
            {t(`panels.${id}`)}
          </button>
        ))}
      </nav>
      <div className="flex w-64 min-w-0 flex-col overflow-y-auto xl:w-72">
        <PanelBody panel={panel} onPickFiles={onPickFiles} onPickAudio={onPickAudio} />
      </div>
    </div>
  );
}

export const PANEL_TABS = TABS;

export function openPanel(id: PanelId) {
  useEditor.setState({ panel: id });
  trackVideo("video_panel_opened", { panel: id });
}

/** The contents of one side panel (also shown in the phone's bottom sheet). */
export function PanelBody({ panel, onPickFiles, onPickAudio }: { panel: PanelId; onPickFiles: () => void; onPickAudio: () => void }) {
  return (
    <>
      {panel === "media" ? <MediaPanel onPickFiles={onPickFiles} /> : null}
      {panel === "text" ? <TextPanel /> : null}
      {panel === "elements" ? <ElementsPanel /> : null}
      {panel === "audio" ? <AudioPanel onPickAudio={onPickAudio} /> : null}
      {panel === "captions" ? <CaptionsPanel /> : null}
      {panel === "record" ? <RecordPanel /> : null}
      {panel === "transitions" ? <TransitionsPanel /> : null}
      {panel === "filters" ? <FiltersPanel /> : null}
      {panel === "effects" ? <EffectsPanel /> : null}
      {panel === "templates" ? <TemplatesPanel /> : null}
      {panel === "library" ? <LibraryPanel /> : null}
    </>
  );
}

function useThumb(media: MediaItem | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (!media || media.kind === "audio") return;
    void getRuntime()
      .thumbnails(media, 1)
      .then((u) => alive && setUrl(u[0] ?? null));
    return () => {
      alive = false;
    };
  }, [media]);
  return url;
}

/** The selected media clip, when exactly one is selected. */
function useSelectedMediaClip(): MediaClip | null {
  return useEditor((s) => {
    if (s.selection.length !== 1) return null;
    const c = s.project?.clips.find((x) => x.id === s.selection[0]);
    return c?.type === "media" ? c : null;
  });
}

function MediaCard({ media, used }: { media: MediaItem; used: boolean }) {
  const t = useTranslations("editor");
  const toast = useToast();
  const thumb = useThumb(media);
  const tool = useEditor((s) => s.tool);
  const selected = useSelectedMediaClip();
  const selectedMedia = useEditor((s) => (selected ? s.project?.media.find((m) => m.id === selected.mediaId) : undefined));
  const canReplace = Boolean(selected && selectedMedia && selectedMedia.id !== media.id && (selectedMedia.kind === "audio") === (media.kind === "audio"));
  const add = () =>
    useEditor.getState().update((d) => {
      addMediaToTimeline(d as Project, media);
    });
  const remove = () =>
    useEditor.getState().update((d) => {
      d.media = d.media.filter((m) => m.id !== media.id && m.derived?.from !== media.id);
    });
  const Icon = media.kind === "audio" ? Music : media.kind === "image" ? ImageIcon : Film;
  return (
    <li
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(MEDIA_DRAG_TYPE, media.id);
        e.dataTransfer.effectAllowed = "copy";
      }}
      className="group relative overflow-hidden rounded-card border border-night-border bg-surface/5"
    >
      <div className="relative aspect-video bg-ink">
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt="" className="size-full object-cover" draggable={false} />
        ) : (
          <div className="grid size-full place-items-center text-surface/40">
            <Icon className="size-6" aria-hidden="true" />
          </div>
        )}
        {media.duration > 0 ? <span className="absolute end-1 bottom-1 rounded bg-ink/80 px-1 text-[10px] text-surface tabular-nums">{formatTime(media.duration)}</span> : null}
        {used ? <span className="absolute start-1 top-1 size-2 rounded-pill bg-success" title={t("media.used")} /> : null}
      </div>
      <p className="truncate px-2 py-1.5 text-[11px] text-surface/80" title={media.name}>
        {media.name}
      </p>
      <div className="absolute end-1 top-1 flex gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
        <button type="button" onClick={add} className="grid size-7 place-items-center rounded-pill bg-sunset-2 text-surface shadow-brand" aria-label={t("media.addToTimeline")} title={t("media.addToTimeline")}>
          <Plus className="size-4" />
        </button>
        {canReplace ? (
          <button
            type="button"
            onClick={() => {
              if (!replaceSelected(media.id)) toast({ tone: "error", title: t("media.replaceFailed") });
            }}
            className="grid size-7 place-items-center rounded-pill bg-ink/80 text-surface"
            aria-label={t("media.replace")}
            title={t("media.replace")}
          >
            <Replace className="size-3.5" />
          </button>
        ) : null}
        {tool === "add-logo" && media.kind === "image" ? (
          <button type="button" onClick={() => placeLogo(media.id)} className="grid size-7 place-items-center rounded-pill bg-ink/80 text-surface" aria-label={t("media.useAsLogo")} title={t("media.useAsLogo")}>
            <Sparkles className="size-3.5" />
          </button>
        ) : null}
        {!used ? (
          <button type="button" onClick={remove} className="grid size-7 place-items-center rounded-pill bg-ink/80 text-surface" aria-label={t("media.remove")} title={t("media.remove")}>
            <Trash2 className="size-3.5" />
          </button>
        ) : null}
      </div>
    </li>
  );
}

function MediaPanel({ onPickFiles }: { onPickFiles: () => void }) {
  const t = useTranslations("editor");
  const project = useEditor((s) => s.project);
  const importing = useEditor((s) => s.importing);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "unused">("all");
  const [sort, setSort] = useState<"new" | "name" | "length">("new");
  // Clips inside compound clips count as used too.
  const used = useMemo(() => {
    const all = [...(project?.clips ?? []), ...(project?.media.flatMap((m) => m.sequence?.clips ?? []) ?? [])];
    return new Set(all.flatMap((c) => (c.type === "media" ? [c.mediaId] : [])));
  }, [project]);
  const usedOriginal = (m: MediaItem) => used.has(m.id) || Boolean(project?.media.some((x) => x.derived?.from === m.id && used.has(x.id)));
  const items = (project?.media ?? [])
    .filter((m) => m.kind !== "audio" && m.kind !== "sequence" && !m.derived)
    .filter((m) => !q || m.name.toLowerCase().includes(q.toLowerCase()))
    .filter((m) => filter === "all" || !usedOriginal(m))
    .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : sort === "length" ? b.duration - a.duration : b.addedAt - a.addedAt));
  return (
    <>
      <PanelTitle>{t("panels.media")}</PanelTitle>
      <div className="grid gap-2 px-4">
        <button type="button" onClick={onPickFiles} className="bg-sunset-deep flex items-center justify-center gap-2 rounded-pill px-4 py-2.5 text-sm font-semibold text-surface shadow-brand">
          <Upload className="size-4" aria-hidden="true" />
          {t("media.add")}
        </button>
        <p className="text-[11px] leading-relaxed text-surface/50">{t("media.hint")}</p>
        {importing > 0 ? <p className="animate-pulse text-xs text-sunset-1">{t("media.importing", { n: importing })}</p> : null}
        <div className="flex items-center gap-2 rounded-card border border-night-border bg-surface/5 px-2.5">
          <Search className="size-3.5 text-surface/40" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.stopPropagation()} placeholder={t("media.search")} aria-label={t("media.search")} className="w-full bg-transparent py-1.5 text-xs text-surface outline-none placeholder:text-surface/60" />
        </div>
        <div className="flex items-center gap-1 text-[11px]">
          {(["all", "unused"] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={cn("rounded-pill px-2.5 py-1", filter === f ? "bg-surface/15 text-surface" : "text-surface/60 hover:text-surface")}>
              {t(`media.filter.${f}`)}
            </button>
          ))}
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label={t("media.sort")} className="ms-auto rounded-card border border-night-border bg-ink px-1.5 py-1 text-[11px] text-surface">
            {(["new", "name", "length"] as const).map((s) => (
              <option key={s} value={s}>
                {t(`media.sortBy.${s}`)}
              </option>
            ))}
          </select>
        </div>
      </div>
      {items.length ? (
        <ul className="grid grid-cols-2 gap-2 p-4">
          {items.map((m) => (
            <MediaCard key={m.id} media={m} used={usedOriginal(m)} />
          ))}
        </ul>
      ) : (
        <p className="px-4 py-8 text-center text-xs text-surface/50">{t("media.empty")}</p>
      )}
    </>
  );
}

function templateWords(t: ReturnType<typeof useTranslations>, id: TemplateId) {
  return { title: t(`templates.${id}.title`), subtitle: t(`templates.${id}.subtitle`), extra: t(`templates.${id}.extra`), button: t(`templates.${id}.button`) };
}

function TextPanel() {
  const t = useTranslations("editor");
  return (
    <>
      <PanelTitle>{t("panels.text")}</PanelTitle>
      <div className="grid gap-2 px-4 pb-4">
        {TEXT_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => addText(p.id, t(`text.sample.${p.id}`))}
            className="rounded-card border border-night-border bg-surface/5 px-4 py-3 text-start text-surface transition-colors hover:border-sunset-2/60 hover:bg-surface/10"
            style={{ fontFamily: `"${p.style.font}", var(--font-sans)`, fontWeight: p.style.bold ? 700 : 400 }}
          >
            <span className={cn("block", p.id === "title" ? "text-2xl" : p.id === "subtitle" ? "text-lg" : "text-sm")}>{t(`text.sample.${p.id}`)}</span>
            <span className="mt-1 block font-sans text-[11px] font-normal text-surface/50">{t(`text.preset.${p.id}`)}</span>
          </button>
        ))}
        <h3 className="pt-3 text-xs font-semibold text-surface/70">{t("text.titles")}</h3>
        <div className="grid grid-cols-2 gap-2">
          {(["title-card", "lower-third", "intro", "quote"] as const).map((id) => (
            <button key={id} type="button" onClick={() => addTemplate(id, templateWords(t, id))} className="rounded-card border border-night-border bg-surface/5 px-3 py-3 text-start text-xs text-surface hover:bg-surface/10">
              <span className="block font-semibold">{t(`templates.${id}.name`)}</span>
              <span className="mt-0.5 block text-[10px] text-surface/50">{t(`templates.${id}.hint`)}</span>
            </button>
          ))}
        </div>
        <p className="pt-2 text-[11px] leading-relaxed text-surface/50">{t("text.hint")}</p>
      </div>
    </>
  );
}

function ElementsPanel() {
  const t = useTranslations("editor");
  const [color, setColor] = useState<string>(DEFAULT_LIGHT);
  return (
    <>
      <PanelTitle>{t("panels.elements")}</PanelTitle>
      <div className="px-4">
        <p className="mb-2 text-xs text-surface/60">{t("elements.color")}</p>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {VIDEO_SWATCHES.map((c) => (
            <button key={c} type="button" aria-label={c} onClick={() => setColor(c)} className={cn("size-5 rounded-pill border border-night-border", color === c && "ring-2 ring-sunset-2")} style={{ background: c }} />
          ))}
        </div>
        <h3 className="mb-2 text-xs font-semibold text-surface/70">{t("elements.shapes")}</h3>
        <div className="mb-5 grid grid-cols-4 gap-2">
          {SHAPE_KINDS.map((s) => (
            <button key={s} type="button" onClick={() => addShape(s, color)} aria-label={t(`shapes.${s}`)} title={t(`shapes.${s}`)} className="grid aspect-square place-items-center rounded-card border border-night-border bg-surface/5 hover:bg-surface/10">
              <ShapeIcon kind={s} color={color} />
            </button>
          ))}
        </div>
        <h3 className="mb-2 text-xs font-semibold text-surface/70">{t("elements.stickers")}</h3>
        <div className="mb-5 grid grid-cols-3 gap-2">
          {STICKER_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => addElement({ kind: "sticker", id, color: color === DEFAULT_LIGHT ? TEMPLATE_ACCENT : color, text: t(`stickers.text.${id}`) })}
              className="rounded-card border border-night-border bg-surface/5 px-1 py-2 text-[11px] text-surface hover:bg-surface/10"
            >
              {t(`stickers.${id}`)}
            </button>
          ))}
        </div>
        <h3 className="mb-2 text-xs font-semibold text-surface/70">{t("elements.motion")}</h3>
        <div className="mb-5 grid grid-cols-2 gap-2">
          {(["bar", "line", "ring"] as const).map((style) => (
            <button
              key={style}
              type="button"
              onClick={() => addElement({ kind: "progress", style, color: color === DEFAULT_LIGHT ? TEMPLATE_ACCENT : color, back: DEFAULT_DARK })}
              className="rounded-card border border-night-border bg-surface/5 px-2 py-2 text-[11px] text-surface hover:bg-surface/10"
            >
              {t(`elements.progress_${style}`)}
            </button>
          ))}
          <button type="button" onClick={() => addElement({ kind: "countdown", color, font: "Montserrat", from: 10 })} className="rounded-card border border-night-border bg-surface/5 px-2 py-2 text-[11px] text-surface hover:bg-surface/10">
            {t("elements.countdown")}
          </button>
        </div>
        <h3 className="mb-2 text-xs font-semibold text-surface/70">{t("elements.icons")}</h3>
        <div className="mb-5 grid grid-cols-6 gap-1.5">
          {ICON_CHOICES.map((name) => (
            <IconChoice key={name} name={name} color={color} />
          ))}
        </div>
        <h3 className="mb-2 text-xs font-semibold text-surface/70">{t("elements.emoji")}</h3>
        <div className="mb-6 grid grid-cols-6 gap-1.5">
          {EMOJI_CHOICES.map((e) => (
            <button key={e} type="button" onClick={() => addElement({ kind: "emoji", char: e })} className="grid aspect-square place-items-center rounded-card text-xl hover:bg-surface/10" aria-label={e}>
              {e}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function ShapeIcon({ kind, color }: { kind: (typeof SHAPE_KINDS)[number]; color: string }) {
  const common = { fill: color, stroke: color };
  return (
    <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
      {kind === "rect" ? <rect x="4" y="6" width="24" height="20" {...common} /> : null}
      {kind === "rounded" ? <rect x="4" y="6" width="24" height="20" rx="5" {...common} /> : null}
      {kind === "circle" ? <circle cx="16" cy="16" r="11" {...common} /> : null}
      {kind === "line" ? <rect x="3" y="15" width="26" height="2.5" {...common} /> : null}
      {kind === "triangle" ? <polygon points="16,4 29,28 3,28" {...common} /> : null}
      {kind === "star" ? <polygon points="16,3 19.5,12 29,12 21.5,18 24.5,28 16,22 7.5,28 10.5,18 3,12 12.5,12" {...common} /> : null}
      {kind === "arrow" ? <polygon points="3,13 20,13 20,7 29,16 20,25 20,19 3,19" {...common} /> : null}
      {kind === "double-arrow" ? <polygon points="3,16 10,8 10,13 22,13 22,8 29,16 22,24 22,19 10,19 10,24" {...common} /> : null}
      {kind === "frame" ? <rect x="5" y="6" width="22" height="20" fill="none" stroke={color} strokeWidth="3" /> : null}
      {kind === "frame-rounded" ? <rect x="5" y="6" width="22" height="20" rx="5" fill="none" stroke={color} strokeWidth="3" /> : null}
      {kind === "speech" ? <path d="M4 6h24v15H13l-6 6v-6H4z" {...common} /> : null}
    </svg>
  );
}

function IconChoice({ name, color }: { name: string; color: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void import("@/engine/render/draw2d").then(({ loadIcon }) =>
      loadIcon(name, "white").then((img) => {
        if (alive && img) setSrc(img.src);
      }),
    );
    return () => {
      alive = false;
    };
  }, [name]);
  return (
    <button type="button" onClick={() => addElement({ kind: "icon", name, color })} className="grid aspect-square place-items-center rounded-card hover:bg-surface/10" aria-label={name} title={name}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" className="size-5" /> : <LayoutGrid className="size-4 text-surface/30" />}
    </button>
  );
}

function AudioPanel({ onPickAudio }: { onPickAudio: () => void }) {
  const t = useTranslations("editor");
  const project = useEditor((s) => s.project);
  const tool = useEditor((s) => s.tool);
  const audio = (project?.media ?? []).filter((m) => m.kind === "audio" && !m.derived);
  const used = new Set(project?.clips.flatMap((c) => (c.type === "media" ? [c.mediaId] : [])) ?? []);
  return (
    <>
      <PanelTitle>{t("panels.audio")}</PanelTitle>
      <div className="grid gap-2 px-4">
        <button type="button" onClick={onPickAudio} className="bg-sunset-deep flex items-center justify-center gap-2 rounded-pill px-4 py-2.5 text-sm font-semibold text-surface shadow-brand">
          <Music className="size-4" aria-hidden="true" />
          {t("audio.add")}
        </button>
        <p className="text-[11px] leading-relaxed text-surface/50">{t("audio.hint")}</p>
        <SmallButton onClick={() => useEditor.setState({ panel: "record" })}>
          <Mic className="size-3.5" />
          {t("record.voiceover")}
        </SmallButton>
      </div>
      {/* Opened from the text to speech page: the voice tool first. */}
      {tool === "text-to-speech" ? (
        <>
          <VoiceFromText />
          <StockSounds />
        </>
      ) : (
        <>
          <StockSounds />
          <VoiceFromText />
        </>
      )}
      {audio.length ? (
        <ul className="grid gap-2 p-4">
          {audio.map((m) => (
            <li
              key={m.id}
              draggable
              onDragStart={(e) => e.dataTransfer.setData(MEDIA_DRAG_TYPE, m.id)}
              className="flex items-center gap-2 rounded-card border border-night-border bg-surface/5 px-3 py-2"
            >
              <Music className="size-4 shrink-0 text-success" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-xs text-surface/85" title={m.name}>
                {m.name}
              </span>
              <span className="text-[10px] text-surface/50 tabular-nums">{formatTime(m.duration)}</span>
              {used.has(m.id) ? <span className="size-2 rounded-pill bg-success" title={t("media.used")} /> : null}
              <button
                type="button"
                className="grid size-6 place-items-center rounded-pill bg-sunset-2 text-surface"
                aria-label={t("media.addToTimeline")}
                onClick={() => useEditor.getState().update((d) => void addMediaToTimeline(d as Project, m))}
              >
                <Plus className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 py-8 text-center text-xs text-surface/50">{t("audio.empty")}</p>
      )}
    </>
  );
}

// Captions ------------------------------------------------------------------------------------------------

function CaptionsPanel() {
  const t = useTranslations("editor");
  const toast = useToast();
  const project = useEditor((s) => s.project);
  const selection = useEditor((s) => s.selection);
  const fileInput = useRef<HTMLInputElement>(null);
  if (!project) return null;
  const track = captionTracks(project)[0];
  const lines = track ? captionLines(project, track.id) : [];
  const style: CaptionStyle | undefined = track?.captionStyle;
  const setStyle = (patch: Partial<CaptionStyle>) =>
    useEditor.getState().update((d) => {
      const tr = d.tracks.find((x) => x.kind === "caption");
      if (tr?.captionStyle) Object.assign(tr.captionStyle, patch);
    });
  const save = (format: "srt" | "vtt") => {
    const text = captionFile(format);
    if (!text) return;
    const url = URL.createObjectURL(new Blob([text], { type: format === "srt" ? "application/x-subrip" : "text/vtt" }));
    download(url, fileName(project.title, format));
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    trackVideo("video_captions", { method: "export", format, count: lines.length, status: "done" });
  };
  return (
    <>
      <PanelTitle>{t("panels.captions")}</PanelTitle>
      <div className="grid gap-2 px-4">
        <p className="text-[11px] leading-relaxed text-surface/50">{t("captions.hint")}</p>
        <AutoCaptions hasLines={lines.length > 0} />
        <div className="grid grid-cols-2 gap-2">
          <SmallButton tone="accent" onClick={() => addCaptionAtPlayhead(t("captions.newLine"))}>
            <Plus className="size-3.5" />
            {t("captions.add")}
          </SmallButton>
          <SmallButton onClick={() => fileInput.current?.click()}>
            <Upload className="size-3.5" />
            {t("captions.import")}
          </SmallButton>
          <SmallButton disabled={!lines.length} onClick={() => save("srt")}>
            <Download className="size-3.5" />
            SRT
          </SmallButton>
          <SmallButton disabled={!lines.length} onClick={() => save("vtt")}>
            <Download className="size-3.5" />
            VTT
          </SmallButton>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept=".srt,.vtt,text/vtt"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            if (f.size > 5 * 1024 * 1024) return toast({ tone: "error", title: t("captions.importFailed") });
            const n = importCaptionText(await f.text(), /\.vtt$/i.test(f.name) ? "vtt" : "srt");
            if (n) toast({ tone: "success", title: t("captions.imported", { n }) });
            else toast({ tone: "error", title: t("captions.importFailed") });
          }}
        />
      </div>
      {style ? (
        <div className="grid gap-3 border-t border-night-border p-4">
          <h3 className="text-xs font-semibold text-surface/70">{t("captions.style")}</h3>
          <div className="grid grid-cols-3 gap-1.5">
            {CAPTION_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setCaptionPreset(p)}
                className={cn("rounded-card border px-1 py-2 text-[11px] font-semibold", style.preset === p ? "border-sunset-2 bg-brand/30" : "border-night-border bg-surface/5 hover:bg-surface/10")}
                style={{ fontFamily: `"${CAPTION_STYLES[p].font}"` }}
              >
                {t(`captions.preset.${p}`)}
              </button>
            ))}
          </div>
          <Select label={t("inspector.font")} value={style.font} onChange={(v) => setStyle({ font: v })} options={[...(project.fonts ?? []).map((f) => ({ value: f.family, label: f.family })), ...FONTS.map((f) => ({ value: f, label: f }))]} />
          <SliderRow label={t("inspector.size")} value={style.size} min={24} max={140} step={1} onChange={(v) => setStyle({ size: v })} format={(v) => `${Math.round(v)}`} onStart={() => useEditor.getState().beginGesture()} onEnd={() => useEditor.getState().endGesture()} />
          <SliderRow label={t("captions.position")} value={style.y} min={0.08} max={0.95} onChange={(v) => setStyle({ y: v })} format={(v) => `${Math.round(v * 100)}%`} onStart={() => useEditor.getState().beginGesture()} onEnd={() => useEditor.getState().endGesture()} />
          <Toggle label={t("captions.uppercase")} checked={style.uppercase} onChange={(v) => setStyle({ uppercase: v })} />
          <ColorField label={t("inspector.textColor")} value={style.color} onChange={(v) => setStyle({ color: v })} />
          <ColorField label={t("captions.highlight")} value={style.highlightColor} onChange={(v) => setStyle({ highlightColor: v })} />
          <ColorField label={style.preset === "box" ? t("inspector.boxColor") : t("inspector.outlineColor")} value={style.preset === "box" ? style.boxColor : style.outlineColor} onChange={(v) => setStyle(style.preset === "box" ? { boxColor: v } : { outlineColor: v })} />
        </div>
      ) : null}
      {lines.length ? (
        <div className="grid gap-2 border-t border-night-border p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-surface/70">{t("captions.lines", { n: lines.length })}</h3>
            <button type="button" className="text-[11px] text-surface/60 hover:text-surface" onClick={splitCaptionAtPlayhead}>
              {t("captions.split")}
            </button>
          </div>
          <ul className="grid gap-1.5">
            {lines.map((l) => (
              <li key={l.id} className={cn("grid gap-1 rounded-card border p-2", selection.includes(l.id) ? "border-sunset-2" : "border-night-border")}>
                <button
                  type="button"
                  className="text-start text-[10px] text-surface/50 tabular-nums"
                  dir="ltr"
                  onClick={() => {
                    useEditor.getState().select([l.id]);
                    seek(l.start + 1000);
                  }}
                >
                  {formatTime(l.start, project.settings.fps, true)} → {formatTime(l.start + l.duration, project.settings.fps, true)}
                </button>
                <input
                  value={l.text}
                  dir="auto"
                  onKeyDown={(e) => e.stopPropagation()}
                  onFocus={() => useEditor.getState().beginGesture()}
                  onBlur={() => useEditor.getState().endGesture()}
                  onChange={(e) =>
                    useEditor.getState().update((d) => {
                      const c = d.clips.find((x) => x.id === l.id);
                      if (c?.type === "caption") {
                        c.text = e.target.value;
                        c.words = null;
                      }
                    }, { history: false })
                  }
                  className="rounded-[8px] border border-night-border bg-ink px-2 py-1 text-xs text-surface"
                />
              </li>
            ))}
          </ul>
          <button type="button" className="mt-2 text-[11px] text-surface/50 hover:text-error" onClick={removeCaptions}>
            {t("captions.removeAll")}
          </button>
        </div>
      ) : null}
    </>
  );
}

// Recording ------------------------------------------------------------------------------------------------

function RecordPanel() {
  const t = useTranslations("editor");
  const toast = useToast();
  const recording = useEditor((s) => s.recording);
  const [systemAudio, setSystemAudio] = useState(true);
  const [mic, setMic] = useState(true);
  const [level, setLevel] = useState(0);
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!recording) return;
    let raf = 0;
    const tick = () => {
      setLevel(inputLevel());
      setSecs(recordingSeconds());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [recording]);
  const supported = isRecordingSupported();
  const screen = canRecordScreen();
  const labels = { screen: t("record.fileScreen"), webcam: t("record.fileWebcam"), mic: t("record.fileMic"), voiceover: t("record.fileVoiceover") };
  const start = async (kind: RecordKind) => {
    try {
      await startRecording(kind, { systemAudio, mic }, labels, kind === "voiceover" ? 3 : 0);
    } catch (e) {
      const reason = e instanceof Error ? e.message : "failed";
      toast({ tone: "error", title: t(`record.errors.${reason === "denied" || reason === "unsupported" ? reason : "failed"}`) });
    }
  };
  const options: { kind: RecordKind; icon: typeof Mic; needsScreen?: boolean }[] = [
    { kind: "screen", icon: Monitor, needsScreen: true },
    { kind: "webcam", icon: Video },
    { kind: "screen-webcam", icon: Circle, needsScreen: true },
    { kind: "mic", icon: Mic },
    { kind: "voiceover", icon: Square },
  ];
  return (
    <>
      <PanelTitle>{t("panels.record")}</PanelTitle>
      <div className="grid gap-2 px-4 pb-4">
        <p className="text-[11px] leading-relaxed text-surface/50">{t("record.hint")}</p>
        {!supported ? <p className="rounded-card bg-warning/20 px-3 py-2 text-xs">{t("record.errors.unsupported")}</p> : null}
        {recording ? (
          <div className="grid gap-3 rounded-card border border-error/50 bg-error/10 p-3">
            {recording.countdown > 0 ? (
              <p className="text-center text-4xl font-semibold tabular-nums">{recording.countdown}</p>
            ) : (
              <>
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <span className="size-2.5 animate-pulse rounded-pill bg-error" />
                  {t(`record.kind.${recording.kind}`)} · <span className="tabular-nums">{formatTime(secs * 1_000_000)}</span>
                </p>
                <div className="h-2 overflow-hidden rounded-pill bg-surface/10" role="meter" aria-label={t("record.level")} aria-valuemin={0} aria-valuemax={1} aria-valuenow={Math.round(level * 100) / 100}>
                  <div className={cn("h-full transition-[width] duration-75", level > 0.9 ? "bg-error" : "bg-success")} style={{ width: `${Math.min(100, level * 100)}%` }} />
                </div>
                <SmallButton tone="accent" onClick={() => void stopRecording()}>
                  <Square className="size-3.5" />
                  {t("record.stop")}
                </SmallButton>
              </>
            )}
          </div>
        ) : (
          <>
            {options.map(({ kind, icon: Icon, needsScreen }) => (
              <button
                key={kind}
                type="button"
                disabled={!supported || (needsScreen && !screen)}
                onClick={() => void start(kind)}
                className="flex items-start gap-3 rounded-card border border-night-border bg-surface/5 px-3 py-3 text-start text-surface hover:bg-surface/10 disabled:opacity-40"
              >
                <Icon className="mt-0.5 size-4 shrink-0 text-sunset-1" aria-hidden="true" />
                <span>
                  <span className="block text-xs font-semibold">{t(`record.kind.${kind}`)}</span>
                  <span className="mt-0.5 block text-[11px] text-surface/55">{t(`record.desc.${kind}`)}</span>
                </span>
              </button>
            ))}
            <Toggle label={t("record.systemAudio")} checked={systemAudio} onChange={setSystemAudio} />
            <Toggle label={t("record.withMic")} checked={mic} onChange={setMic} />
            <p className="text-[11px] leading-relaxed text-surface/50">{t("record.privacy")}</p>
          </>
        )}
      </div>
    </>
  );
}

// Transitions, filters, effects, templates -------------------------------------------------------------------

function TransitionsPanel() {
  const t = useTranslations("editor");
  const project = useEditor((s) => s.project);
  const selection = useEditor((s) => s.selection);
  const [all, setAll] = useState<TransitionId | "random">("dissolve");
  const one = selection.length === 1 && project ? project.clips.find((c) => c.id === selection[0]) : null;
  const canApply = Boolean(one && project && previousTouching(project, one));
  return (
    <>
      <PanelTitle>{t("panels.transitions")}</PanelTitle>
      <p className="px-4 pb-3 text-[11px] leading-relaxed text-surface/50">{canApply ? t("transitions.hintSelected") : t("transitions.hint")}</p>
      <div className="grid grid-cols-3 gap-1.5 px-4">
        {TRANSITION_IDS.map((id) => (
          <button
            key={id}
            type="button"
            disabled={!canApply}
            onClick={() => applyTransition(id)}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-1 rounded-card border bg-surface/5 p-1.5 text-center text-[10px] leading-tight text-surface transition-colors disabled:opacity-40",
              one?.transitionIn?.type === id ? "border-sunset-2 bg-brand/30" : "border-night-border hover:bg-surface/10",
            )}
          >
            <span className="h-1.5 w-8 rounded-pill bg-gradient-to-r from-sunset-2/80 to-sunset-1/80" aria-hidden="true" />
            {t(`transitions.${id}`)}
          </button>
        ))}
      </div>
      <div className="grid gap-2 p-4">
        <Select<TransitionId | "random">
          label={t("transitions.allLabel")}
          value={all}
          onChange={setAll}
          options={[{ value: "random" as const, label: t("transitions.random") }, ...TRANSITION_IDS.map((id) => ({ value: id, label: t(`transitions.${id}`) }))]}
        />
        <SmallButton onClick={() => applyTransitionToAll(all)}>
          <Shuffle className="size-3.5" />
          {t("transitions.applyAll")}
        </SmallButton>
        {canApply && one?.transitionIn ? (
          <button type="button" onClick={() => applyTransition(null)} className="rounded-pill px-4 py-2 text-xs text-surface/70 hover:text-surface">
            {t("transitions.remove")}
          </button>
        ) : null}
      </div>
    </>
  );
}

/** CSS approximations for the filter tiles (the video uses the real WebGL filter). */
const FILTER_CSS: Record<FilterId, string> = {
  none: "none",
  vivid: "saturate(1.4) contrast(1.15)",
  warm: "sepia(0.25) saturate(1.2)",
  cool: "hue-rotate(15deg) saturate(0.9)",
  mono: "grayscale(1)",
  noir: "grayscale(1) contrast(1.5)",
  sepia: "sepia(1)",
  vintage: "sepia(0.45) saturate(0.75) contrast(0.9)",
  fade: "contrast(0.7) brightness(1.08) saturate(0.8)",
  film: "contrast(1.2) saturate(0.9)",
  pop: "saturate(1.7) contrast(1.25)",
  golden: "sepia(0.35) saturate(1.3) brightness(1.08)",
  "teal-orange": "saturate(1.2) contrast(1.2) hue-rotate(-8deg)",
  matte: "contrast(0.65) brightness(1.05)",
  moody: "brightness(0.8) contrast(1.25) saturate(0.7)",
  pastel: "contrast(0.75) brightness(1.12) saturate(0.85)",
  cinema: "contrast(1.3) saturate(0.85)",
  retro: "sepia(0.4) saturate(0.8) contrast(0.85)",
  bleach: "contrast(1.35) saturate(0.5)",
  summer: "saturate(1.3) brightness(1.12) sepia(0.15)",
  winter: "hue-rotate(20deg) saturate(0.8) brightness(1.05)",
  dusk: "sepia(0.2) hue-rotate(-12deg) brightness(0.9)",
  forest: "hue-rotate(-15deg) saturate(1.15)",
  rose: "hue-rotate(-20deg) saturate(1.1) brightness(1.05)",
  chrome: "contrast(1.2) saturate(1.15)",
  silver: "grayscale(0.85) contrast(1.2) brightness(1.08)",
  drama: "contrast(1.55) saturate(0.8) brightness(0.9)",
  soft: "contrast(0.85) brightness(1.06)",
  punch: "contrast(1.35) saturate(1.45)",
  lomo: "contrast(1.3) saturate(1.25)",
  kodak: "sepia(0.2) contrast(1.15) saturate(1.1)",
};

function FiltersPanel() {
  const t = useTranslations("editor");
  const toast = useToast();
  const project = useEditor((s) => s.project);
  const selection = useEditor((s) => s.selection);
  const lutInput = useRef<HTMLInputElement>(null);
  const targets = (project?.clips ?? []).filter((c): c is MediaClip => selection.includes(c.id) && c.type === "media");
  const first = targets[0];
  const firstMedia = first ? project?.media.find((m) => m.id === first.mediaId) : project?.media.find((m) => m.kind !== "audio");
  const thumb = useThumb(firstMedia);
  const current = targets[0]?.filter ?? null;
  const apply = (id: FilterId) => {
    const ids = new Set(targets.map((c) => c.id));
    useEditor.getState().update((d) => {
      for (const c of d.clips) if (ids.has(c.id) && c.type === "media") c.filter = id;
    });
    trackVideo("video_effect_added", { effect: `filter-${id}` });
  };
  return (
    <>
      <PanelTitle>{t("panels.filters")}</PanelTitle>
      <p className="px-4 pb-3 text-[11px] leading-relaxed text-surface/50">{targets.length ? t("filters.hintSelected") : t("filters.hint")}</p>
      <div className="grid grid-cols-3 gap-2 px-4 pb-4">
        {FILTER_IDS.map((id) => (
          <button
            key={id}
            type="button"
            disabled={!targets.length}
            onClick={() => apply(id)}
            className={cn("overflow-hidden rounded-card border text-[11px] text-surface disabled:opacity-40", current === id ? "border-sunset-2 ring-1 ring-sunset-2" : "border-night-border hover:border-surface/40")}
          >
            <span className="block aspect-square bg-sunset" style={{ filter: FILTER_CSS[id] }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {thumb ? <img src={thumb} alt="" className="size-full object-cover" /> : null}
            </span>
            <span className="block truncate px-0.5 py-1">{t(`filters.${id}`)}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-2 border-t border-night-border p-4">
        <h3 className="text-xs font-semibold text-surface/70">{t("lut.title")}</h3>
        <p className="text-[11px] leading-relaxed text-surface/50">{t("lut.panelHint")}</p>
        <SmallButton
          disabled={!targets.length}
          onClick={() => lutInput.current?.click()}
        >
          <Upload className="size-3.5" />
          {t("lut.import")}
        </SmallButton>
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
            const ids = new Set(targets.map((c) => c.id));
            useEditor.getState().update((d) => {
              for (const c of d.clips) if (ids.has(c.id) && c.type === "media") c.lut = { id: item.id, amount: 1 };
            });
            trackVideo("video_effect_added", { effect: "lut" });
          }}
        />
      </div>
    </>
  );
}

function EffectsPanel() {
  const t = useTranslations("editor");
  const toast = useToast();
  const selection = useEditor((s) => s.selection);
  return (
    <>
      <PanelTitle>{t("panels.effects")}</PanelTitle>
      <p className="px-4 pb-3 text-[11px] leading-relaxed text-surface/50">{selection.length ? t("effects.hintSelected") : t("effects.hint")}</p>
      <div className="grid grid-cols-3 gap-1.5 px-4">
        {EFFECT_IDS.map((id) => (
          <button
            key={id}
            type="button"
            disabled={!selection.length}
            onClick={() => addEffect(id)}
            className="min-h-12 rounded-card border border-night-border bg-surface/5 p-1.5 text-[11px] leading-tight text-surface hover:bg-surface/10 disabled:opacity-40"
          >
            {t(`effects.${id}`)}
          </button>
        ))}
      </div>
      <div className="grid gap-2 border-t border-night-border p-4 mt-4">
        <h3 className="text-xs font-semibold text-surface/70">{t("adjustment.title")}</h3>
        <SmallButton onClick={() => addAdjustment("layer")}>{t("adjustment.addLayer")}</SmallButton>
        <SmallButton onClick={() => addAdjustment("blur")}>{t("adjustment.addBlur")}</SmallButton>
        <SmallButton onClick={() => addAdjustment("pixelate")}>{t("adjustment.addPixelate")}</SmallButton>
        <p className="text-[11px] leading-relaxed text-surface/50">{t("adjustment.panelHint")}</p>
      </div>
      <div className="grid gap-2 border-t border-night-border p-4">
        <h3 className="text-xs font-semibold text-surface/70">{t("layouts.title")}</h3>
        <p className="text-[11px] leading-relaxed text-surface/50">{t("layouts.hint")}</p>
        <div className="grid grid-cols-3 gap-2">
          {LAYOUT_IDS.map((id) => (
            <button
              key={id}
              type="button"
              disabled={selection.length < 2}
              title={t(`layouts.${id}`)}
              aria-label={t(`layouts.${id}`)}
              onClick={() => {
                if (!layoutSelected(id)) toast({ tone: "error", title: t("layouts.failed") });
              }}
              className="relative aspect-video rounded-[6px] border border-night-border bg-ink disabled:opacity-40 hover:border-sunset-2/60"
            >
              {LAYOUTS[id]!.map((pane, i) => (
                <span
                  key={i}
                  className={cn("absolute rounded-[2px] border border-ink", i === 0 ? "bg-sunset-2/50" : "bg-sunset-1/80")}
                  style={{ left: `${pane.x * 100}%`, top: `${pane.y * 100}%`, width: `${pane.w * 100}%`, height: `${pane.h * 100}%` }}
                />
              ))}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function TemplatesPanel() {
  const t = useTranslations("editor");
  return (
    <>
      <PanelTitle>{t("panels.templates")}</PanelTitle>
      <p className="px-4 pb-3 text-[11px] leading-relaxed text-surface/50">{t("templates.hint")}</p>
      <div className="grid gap-2 px-4 pb-4">
        {TEMPLATE_IDS.map((id) => (
          <button key={id} type="button" onClick={() => addTemplate(id, templateWords(t, id))} className="rounded-card border border-night-border bg-surface/5 px-3 py-3 text-start text-surface hover:border-sunset-2/60 hover:bg-surface/10">
            <span className="block text-sm font-semibold">{t(`templates.${id}.name`)}</span>
            <span className="mt-0.5 block text-[11px] text-surface/55">{t(`templates.${id}.hint`)}</span>
          </button>
        ))}
      </div>
    </>
  );
}
