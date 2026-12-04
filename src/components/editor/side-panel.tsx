"use client";

import { Blend, Film, Image as ImageIcon, LayoutGrid, Music, Palette, Plus, Search, Shapes, Trash2, Type, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { DEFAULT_LIGHT, VIDEO_SWATCHES } from "@/config/video-palette";
import { addElement, addShape, addText, applyTransition } from "@/editor/actions";
import { getRuntime } from "@/editor/session";
import { useEditor, type PanelId } from "@/editor/store";
import { FILTERS, TEXT_PRESETS } from "@/engine/presets";
import { addMediaToTimeline, previousTouching } from "@/engine/timeline";
import { FILTER_IDS, TRANSITION_IDS, type FilterId, type MediaClip, type MediaItem, type Project } from "@/engine/types";
import { trackVideo } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { formatTime, PanelTitle } from "./controls";
import { MEDIA_DRAG_TYPE } from "./timeline";

const TABS: { id: PanelId; icon: typeof Film }[] = [
  { id: "media", icon: Film },
  { id: "text", icon: Type },
  { id: "elements", icon: Shapes },
  { id: "audio", icon: Music },
  { id: "transitions", icon: Blend },
  { id: "filters", icon: Palette },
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
    <div className="flex min-h-0 shrink-0 border-e border-night-border bg-night-raised">
      <nav aria-label={t("panels.label")} className="flex w-16 shrink-0 flex-col items-center gap-1 border-e border-night-border py-2">
        {TABS.map(({ id, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={panel === id ? "page" : undefined}
            onClick={() => {
              useEditor.setState({ panel: id });
              trackVideo("video_panel_opened", { panel: id });
            }}
            className={cn(
              "flex w-14 flex-col items-center gap-1 rounded-card py-2 text-[10px] font-medium transition-colors",
              panel === id ? "bg-brand/30 text-surface" : "text-surface/60 hover:bg-surface/10 hover:text-surface",
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
            {t(`panels.${id}`)}
          </button>
        ))}
      </nav>
      <div className="flex w-72 min-w-0 flex-col overflow-y-auto">
        {panel === "media" ? <MediaPanel onPickFiles={onPickFiles} /> : null}
        {panel === "text" ? <TextPanel /> : null}
        {panel === "elements" ? <ElementsPanel /> : null}
        {panel === "audio" ? <AudioPanel onPickAudio={onPickAudio} /> : null}
        {panel === "transitions" ? <TransitionsPanel /> : null}
        {panel === "filters" ? <FiltersPanel /> : null}
      </div>
    </div>
  );
}

function useThumb(media: MediaItem) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (media.kind === "audio") return;
    void getRuntime()
      .thumbnails(media, 1)
      .then((u) => alive && setUrl(u[0] ?? null));
    return () => {
      alive = false;
    };
  }, [media]);
  return url;
}

function MediaCard({ media, used }: { media: MediaItem; used: boolean }) {
  const t = useTranslations("editor");
  const thumb = useThumb(media);
  const add = () =>
    useEditor.getState().update((d) => {
      addMediaToTimeline(d as Project, media);
    });
  const remove = () =>
    useEditor.getState().update((d) => {
      d.media = d.media.filter((m) => m.id !== media.id);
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
  const used = useMemo(() => new Set(project?.clips.flatMap((c) => (c.type === "media" ? [c.mediaId] : [])) ?? []), [project]);
  const items = (project?.media ?? [])
    .filter((m) => m.kind !== "audio")
    .filter((m) => !q || m.name.toLowerCase().includes(q.toLowerCase()))
    .filter((m) => filter === "all" || !used.has(m.id))
    .sort((a, b) => b.addedAt - a.addedAt);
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
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.stopPropagation()} placeholder={t("media.search")} aria-label={t("media.search")} className="w-full bg-transparent py-1.5 text-xs text-surface outline-none placeholder:text-surface/40" />
        </div>
        <div className="flex gap-1 text-[11px]">
          {(["all", "unused"] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={cn("rounded-pill px-2.5 py-1", filter === f ? "bg-surface/15 text-surface" : "text-surface/60 hover:text-surface")}>
              {t(`media.filter.${f}`)}
            </button>
          ))}
        </div>
      </div>
      {items.length ? (
        <ul className="grid grid-cols-2 gap-2 p-4">
          {items.map((m) => (
            <MediaCard key={m.id} media={m} used={used.has(m.id)} />
          ))}
        </ul>
      ) : (
        <p className="px-4 py-8 text-center text-xs text-surface/50">{t("media.empty")}</p>
      )}
    </>
  );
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
          {(["rect", "rounded", "circle", "line"] as const).map((s) => (
            <button key={s} type="button" onClick={() => addShape(s, color)} aria-label={t(`shapes.${s}`)} title={t(`shapes.${s}`)} className="grid aspect-square place-items-center rounded-card border border-night-border bg-surface/5 hover:bg-surface/10">
              <span
                className={cn("block", s === "circle" && "rounded-pill", s === "rounded" && "rounded-[6px]")}
                style={{ background: color, width: s === "line" ? 32 : 26, height: s === "line" ? 3 : 26 }}
              />
            </button>
          ))}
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
  const audio = (project?.media ?? []).filter((m) => m.kind === "audio");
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
      </div>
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

function TransitionsPanel() {
  const t = useTranslations("editor");
  const project = useEditor((s) => s.project);
  const selection = useEditor((s) => s.selection);
  const one = selection.length === 1 && project ? project.clips.find((c) => c.id === selection[0]) : null;
  const canApply = Boolean(one && project && previousTouching(project, one));
  return (
    <>
      <PanelTitle>{t("panels.transitions")}</PanelTitle>
      <p className="px-4 pb-3 text-[11px] leading-relaxed text-surface/50">{canApply ? t("transitions.hintSelected") : t("transitions.hint")}</p>
      <div className="grid grid-cols-2 gap-2 px-4">
        {TRANSITION_IDS.map((id) => (
          <button
            key={id}
            type="button"
            disabled={!canApply}
            onClick={() => applyTransition(id)}
            className={cn(
              "flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-card border bg-surface/5 p-2 text-xs text-surface transition-colors disabled:opacity-40",
              one?.transitionIn?.type === id ? "border-sunset-2 bg-brand/30" : "border-night-border hover:bg-surface/10",
            )}
          >
            <TransitionIcon id={id} />
            {t(`transitions.${id}`)}
          </button>
        ))}
      </div>
      <div className="grid gap-2 p-4">
        <button type="button" onClick={() => applyTransition("dissolve", true)} className="rounded-pill border border-night-border px-4 py-2 text-xs font-semibold text-surface hover:bg-surface/10">
          {t("transitions.applyAll")}
        </button>
        {canApply && one?.transitionIn ? (
          <button type="button" onClick={() => applyTransition(null)} className="rounded-pill px-4 py-2 text-xs text-surface/70 hover:text-surface">
            {t("transitions.remove")}
          </button>
        ) : null}
      </div>
    </>
  );
}

function TransitionIcon({ id }: { id: string }) {
  const a = "bg-sunset-2/70";
  const b = "bg-sunset-1/70";
  return (
    <span className="relative flex h-8 w-12 overflow-hidden rounded-[4px] border border-surface/20" aria-hidden="true">
      {id === "dissolve" ? <span className="flex-1 bg-gradient-to-r from-sunset-2/70 to-sunset-1/70" /> : null}
      {id === "dip-black" ? (
        <>
          <span className={cn("flex-1", a)} />
          <span className="w-3 bg-ink" />
          <span className={cn("flex-1", b)} />
        </>
      ) : null}
      {id === "dip-white" ? (
        <>
          <span className={cn("flex-1", a)} />
          <span className="w-3 bg-surface" />
          <span className={cn("flex-1", b)} />
        </>
      ) : null}
      {id === "wipe" || id === "slide" || id === "push" ? (
        <>
          <span className={cn("flex-1", a)} />
          <span className={cn(id === "wipe" ? "w-px bg-surface" : "w-1.5 bg-surface/80")} />
          <span className={cn("flex-1", b)} />
        </>
      ) : null}
    </span>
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
};

function FiltersPanel() {
  const t = useTranslations("editor");
  const project = useEditor((s) => s.project);
  const selection = useEditor((s) => s.selection);
  const targets = (project?.clips ?? []).filter((c): c is MediaClip => selection.includes(c.id) && c.type === "media");
  const first = targets[0];
  const firstMedia = first ? project?.media.find((m) => m.id === first.mediaId) : project?.media.find((m) => m.kind !== "audio");
  const [thumb, setThumb] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (firstMedia && firstMedia.kind !== "audio") void getRuntime().thumbnails(firstMedia, 1).then((u) => alive && setThumb(u[0] ?? null));
    return () => {
      alive = false;
    };
  }, [firstMedia]);
  const current = targets[0]?.type === "media" ? targets[0].filter : null;
  const apply = (id: FilterId) => {
    const ids = new Set(targets.map((c) => c.id));
    useEditor.getState().update((d) => {
      for (const c of d.clips) if (ids.has(c.id) && c.type === "media") c.filter = id;
    });
    trackVideo("video_effect_added", { effect: `filter-${id}` });
  };
  void FILTERS;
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
            <span className="block py-1">{t(`filters.${id}`)}</span>
          </button>
        ))}
      </div>
    </>
  );
}
