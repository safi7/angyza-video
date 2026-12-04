"use client";

import { ChevronDown, Download, FolderOpen, Keyboard, Redo2, Undo2, X, Lightbulb } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { setCanvas } from "@/editor/actions";
import { useEditor } from "@/editor/store";
import { Link } from "@/i18n/navigation";
import { RATIOS } from "@/engine/presets";
import { trackVideo } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { IconButton } from "./controls";

export function TopBar() {
  const t = useTranslations("editor");
  const project = useEditor((s) => s.project);
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const [title, setTitle] = useState(project?.title ?? "");
  const [ratioOpen, setRatioOpen] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTitle(project?.title ?? "");
  }, [project?.id, project?.title]);
  if (!project) return null;
  const commitTitle = () => {
    const v = title.trim().slice(0, 120) || t("untitled");
    if (v !== project.title) useEditor.getState().update((d) => void (d.title = v));
    setTitle(v);
  };
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-night-border bg-night-raised px-3 text-surface">
      <Link href="/" className="flex items-center gap-2 rounded-card px-1.5 py-1 hover:bg-surface/10" aria-label={t("home")}>
        <LogoMark className="size-7" />
        <span className="hidden text-sm font-semibold sm:inline" dir="ltr">
          Ang<span className="text-sunset">Cut</span>
        </span>
      </Link>
      <span className="mx-1 h-6 w-px bg-night-border" />
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={commitTitle}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        aria-label={t("projectName")}
        dir="auto"
        className="w-44 min-w-0 rounded-card border border-transparent bg-transparent px-2 py-1 text-sm font-medium hover:border-night-border focus:border-sunset-2/60 focus:outline-none sm:w-56"
      />
      <IconButton icon={Undo2} label={t("undo")} onClick={() => useEditor.getState().undo()} disabled={!canUndo} shortcut="Ctrl+Z" />
      <IconButton icon={Redo2} label={t("redo")} onClick={() => useEditor.getState().redo()} disabled={!canRedo} shortcut="Ctrl+Shift+Z" />
      <div className="relative">
        <button
          type="button"
          onClick={() => setRatioOpen((o) => !o)}
          aria-expanded={ratioOpen}
          className="flex items-center gap-1 rounded-card border border-night-border px-2.5 py-1.5 text-xs font-medium hover:bg-surface/10"
        >
          <span dir="ltr">{project.settings.ratioId === "custom" ? `${project.settings.width}×${project.settings.height}` : project.settings.ratioId}</span>
          <ChevronDown className="size-3.5" />
        </button>
        {ratioOpen ? (
          <div className="absolute start-0 top-full z-50 mt-2 grid w-56 gap-0.5 rounded-card border border-night-border bg-night-raised p-1.5 shadow-float" onMouseLeave={() => setRatioOpen(false)}>
            {RATIOS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setCanvas({ ratioId: r.id });
                  setRatioOpen(false);
                }}
                className={cn("flex items-center justify-between rounded-[8px] px-2.5 py-2 text-start text-xs hover:bg-surface/10", project.settings.ratioId === r.id && "bg-brand/30")}
              >
                <span dir="ltr" className="font-semibold">
                  {r.label}
                </span>
                <span className="text-surface/60">{t(`ratioHint.${r.hint}`)}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="ms-auto flex items-center gap-1">
        <IconButton
          icon={Keyboard}
          label={t("shortcuts.title")}
          onClick={() => {
            useEditor.setState({ shortcutsOpen: true });
            trackVideo("video_shortcuts_opened");
          }}
          shortcut="?"
        />
        <Link href="/projects" className="hidden items-center gap-1.5 rounded-card px-2.5 py-2 text-xs font-medium text-surface/80 hover:bg-surface/10 hover:text-surface sm:flex">
          <FolderOpen className="size-4" aria-hidden="true" />
          {t("projects")}
        </Link>
        <button
          type="button"
          onClick={() => useEditor.setState({ exportOpen: true })}
          className="bg-sunset-deep ms-1 inline-flex items-center gap-2 rounded-pill px-4 py-2 text-sm font-semibold text-surface shadow-brand"
        >
          <Download className="size-4" aria-hidden="true" />
          {t("export.button")}
        </button>
      </div>
    </header>
  );
}

const SHORTCUTS: [string, string][] = [
  ["Space", "playPause"],
  ["S", "split"],
  ["Delete / Backspace", "delete"],
  ["Shift + Delete", "rippleDelete"],
  ["Ctrl/⌘ + Z", "undo"],
  ["Ctrl/⌘ + Shift + Z / Ctrl + Y", "redo"],
  ["Ctrl/⌘ + C / V", "copyPaste"],
  ["Ctrl/⌘ + D", "duplicate"],
  ["Ctrl/⌘ + A", "selectAll"],
  ["← / →", "frame"],
  ["Shift + ← / →", "second"],
  ["Home / End", "startEnd"],
  ["K / L", "pausePlay"],
  ["N", "snapping"],
  ["+ / −", "zoom"],
  ["I / O", "inOut"],
  ["Ctrl/⌘ + E", "export"],
  ["Esc", "deselect"],
  ["?", "sheet"],
];

export function ShortcutsDialog() {
  const t = useTranslations("editor");
  const open = useEditor((s) => s.shortcutsOpen);
  if (!open) return null;
  const close = () => useEditor.setState({ shortcutsOpen: false });
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-overlay p-4" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title" onClick={close}>
      <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-[20px] border border-night-border bg-night-raised p-5 text-surface shadow-float" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 id="shortcuts-title" className="text-lg font-semibold">
            {t("shortcuts.title")}
          </h2>
          <button type="button" onClick={close} aria-label={t("common.close")} className="grid size-8 place-items-center rounded-pill hover:bg-surface/10">
            <X className="size-4" />
          </button>
        </div>
        <dl className="divide-y divide-night-border">
          {SHORTCUTS.map(([keys, id]) => (
            <div key={id} className="flex items-center justify-between gap-4 py-2 text-sm">
              <dt className="text-surface/80">{t(`shortcuts.${id}`)}</dt>
              <dd dir="ltr">
                <kbd className="rounded-[6px] border border-night-border bg-ink px-2 py-0.5 text-xs">{keys}</kbd>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

/** A short guide for the task a landing page opened (?tool=). */
export function TaskCard() {
  const t = useTranslations("editor");
  const tool = useEditor((s) => s.tool);
  const dismissed = useEditor((s) => s.taskDismissed);
  const hasClips = useEditor((s) => (s.project?.clips.length ?? 0) > 0);
  if (tool === "edit" || dismissed) return null;
  return (
    <div className="pointer-events-auto absolute end-3 top-3 z-40 w-72 rounded-card border border-sunset-2/40 bg-night-raised/95 p-4 text-surface shadow-float backdrop-blur" role="status">
      <div className="flex items-start gap-2">
        <span className="icon-tile grid size-8 shrink-0 place-items-center rounded-[8px]">
          <Lightbulb className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{t(`task.${tool}.title`)}</p>
          <p className="mt-1 text-xs leading-relaxed text-surface/75">{hasClips ? t(`task.${tool}.body`) : t("task.addFirst")}</p>
        </div>
        <button type="button" onClick={() => useEditor.setState({ taskDismissed: true })} aria-label={t("common.close")} className="grid size-6 shrink-0 place-items-center rounded-pill hover:bg-surface/10">
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
