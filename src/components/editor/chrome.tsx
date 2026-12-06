"use client";

import { MonitorDown, SlidersHorizontal, AlertTriangle, Cloud, CloudOff, ChevronDown, Download, FileDown, FileUp, FolderOpen, Keyboard, Lightbulb, Loader2, Menu, Redo2, Square, Undo2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { useToast } from "@/components/ui/toast";
import { installApp, useInstall } from "@/components/pwa/service-worker";
import { makeSlideshowNow, setCanvas } from "@/editor/actions";
import { cancelExport, clearExportJob } from "@/editor/export-job";
import { stopRecording } from "@/editor/recording";
import { exportProjectFile, importProjectFile } from "@/editor/session";
import { isSignedIn, keepMine, takeCloud } from "@/editor/cloud";
import { absoluteToolUrl, hubAuthUrl } from "@/lib/hub-auth";
import { useEditor } from "@/editor/store";
import { Link } from "@/i18n/navigation";
import { RATIOS } from "@/engine/presets";
import { trackVideo } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { IconButton, SmallButton } from "./controls";

export function TopBar() {
  const t = useTranslations("editor");
  const project = useEditor((s) => s.project);
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const sheet = useEditor((s) => s.sheet);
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
      <FileMenu />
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
        className="w-24 min-w-0 rounded-card border border-transparent bg-transparent px-2 py-1 text-sm font-medium min-[420px]:w-32 hover:border-night-border focus:border-sunset-2/60 focus:outline-none sm:w-52"
      />
      <IconButton icon={Undo2} label={t("undo")} onClick={() => useEditor.getState().undo()} disabled={!canUndo} shortcut="Ctrl+Z" />
      <IconButton icon={Redo2} label={t("redo")} onClick={() => useEditor.getState().redo()} disabled={!canRedo} shortcut="Ctrl+Shift+Z" />
      <div className="relative hidden sm:block">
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
      <StatusPills />
      <CloudStatus />
      <div className="ms-auto flex items-center gap-1">
        <span className="hidden md:flex lg:hidden">
          <IconButton icon={SlidersHorizontal} label={t("inspector.label")} active={sheet === "inspector"} onClick={() => useEditor.setState({ sheet: sheet === "inspector" ? null : "inspector" })} />
        </span>
        <span className="hidden md:contents">
        <IconButton
          icon={Keyboard}
          label={t("shortcuts.title")}
          onClick={() => {
            useEditor.setState({ shortcutsOpen: true });
            trackVideo("video_shortcuts_opened");
          }}
          shortcut="?"
        />
        </span>
        <Link href="/projects" className="hidden items-center gap-1.5 rounded-card px-2.5 py-2 text-xs font-medium text-surface/80 hover:bg-surface/10 hover:text-surface sm:flex">
          <FolderOpen className="size-4" aria-hidden="true" />
          {t("projects")}
        </Link>
        <button
          type="button"
          onClick={() => useEditor.setState({ exportOpen: true })}
          aria-label={t("export.button")}
          className="bg-sunset-deep ms-1 inline-flex items-center gap-2 rounded-pill px-3 py-2 text-sm font-semibold text-surface shadow-brand sm:px-4"
        >
          <Download className="size-4" aria-hidden="true" />
          <span className="hidden min-[380px]:inline">{t("export.button")}</span>
        </button>
      </div>
    </header>
  );
}

function FileMenu() {
  const t = useTranslations("editor");
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const canInstall = useInstall((s) => Boolean(s.prompt));
  return (
    <div className="relative">
      <IconButton icon={Menu} label={t("file.menu")} onClick={() => setOpen((o) => !o)} active={open} />
      {open ? (
        <div className="absolute start-0 top-full z-50 mt-2 grid w-64 gap-0.5 rounded-card border border-night-border bg-night-raised p-1.5 shadow-float" onMouseLeave={() => setOpen(false)}>
          <button
            type="button"
            className="flex items-center gap-2 rounded-[8px] px-2.5 py-2 text-start text-xs hover:bg-surface/10"
            onClick={() => {
              const p = useEditor.getState().project;
              if (p) exportProjectFile(p);
              setOpen(false);
            }}
          >
            <FileDown className="size-4" aria-hidden="true" />
            <span>
              <span className="block font-semibold">{t("file.export")}</span>
              <span className="block text-[11px] text-surface/55">{t("file.exportHint")}</span>
            </span>
          </button>
          <button type="button" className="flex items-center gap-2 rounded-[8px] px-2.5 py-2 text-start text-xs hover:bg-surface/10" onClick={() => input.current?.click()}>
            <FileUp className="size-4" aria-hidden="true" />
            <span>
              <span className="block font-semibold">{t("file.import")}</span>
              <span className="block text-[11px] text-surface/55">{t("file.importHint")}</span>
            </span>
          </button>
          <input
            ref={input}
            type="file"
            accept=".avproj,application/json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              setOpen(false);
              if (!f) return;
              try {
                const id = await importProjectFile(f);
                const url = new URL(window.location.href);
                url.search = "";
                url.searchParams.set("project", id);
                window.location.assign(url);
              } catch {
                toast({ tone: "error", title: t("file.importFailed") });
              }
            }}
          />
          {canInstall ? (
            <button
              type="button"
              className="flex items-center gap-2 rounded-[8px] px-2.5 py-2 text-start text-xs hover:bg-surface/10"
              data-install-app
              onClick={async () => {
                setOpen(false);
                const ok = await installApp();
                trackVideo("video_project_action", { action: ok ? "install_app" : "install_dismissed" });
              }}
            >
              <MonitorDown className="size-4" aria-hidden="true" />
              <span>
                <span className="block font-semibold">{t("file.install")}</span>
                <span className="block text-[11px] text-surface/55">{t("file.installHint")}</span>
              </span>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Background export, long jobs and recording, in the top bar. */
function StatusPills() {
  const t = useTranslations("editor");
  const job = useEditor((s) => s.exportJob);
  const busy = useEditor((s) => s.busy);
  const rec = useEditor((s) => s.recording);
  return (
    <div className="flex min-w-0 items-center gap-2">
      {job?.background ? (
        <div className="flex items-center gap-2 rounded-pill border border-night-border bg-ink px-3 py-1 text-xs" role="status">
          {job.phase === "running" ? (
            <>
              <Loader2 className="size-3.5 animate-spin text-sunset-1" aria-hidden="true" />
              <span className="tabular-nums">{t("export.progress", { n: Math.round(job.progress * 100) })}</span>
              <button type="button" className="text-surface/60 hover:text-surface" onClick={cancelExport}>
                {t("export.cancel")}
              </button>
            </>
          ) : job.phase === "done" ? (
            <>
              <a href={job.url} download={job.name} className="font-semibold underline">
                {t("export.downloadAgain")}
              </a>
              <button type="button" aria-label={t("common.close")} onClick={clearExportJob}>
                <X className="size-3.5" />
              </button>
            </>
          ) : (
            <>
              <span className="text-error">{job.message}</span>
              <button type="button" aria-label={t("common.close")} onClick={clearExportJob}>
                <X className="size-3.5" />
              </button>
            </>
          )}
        </div>
      ) : null}
      {busy ? (
        <div className="flex items-center gap-2 rounded-pill border border-night-border bg-ink px-3 py-1 text-xs" role="status">
          <Loader2 className="size-3.5 animate-spin text-sunset-1" aria-hidden="true" />
          {busy.label}
          {busy.progress != null ? <span className="tabular-nums">{Math.round(busy.progress * 100)}%</span> : null}
        </div>
      ) : null}
      {rec && rec.countdown === 0 ? (
        <button type="button" onClick={() => void stopRecording()} className="flex items-center gap-2 rounded-pill bg-error/80 px-3 py-1 text-xs font-semibold text-surface">
          <Square className="size-3" aria-hidden="true" />
          {t("record.stop")}
        </button>
      ) : null}
    </div>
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
  ["Ctrl/⌘ + G / Shift + G", "group"],
  ["← / →", "frame"],
  ["Shift + ← / →", "second"],
  ["Alt + ← / →", "keyframe"],
  ["Home / End", "startEnd"],
  ["J / K / L", "shuttle"],
  ["M", "marker"],
  ["[ / ]", "markerJump"],
  ["V / B / R / Y / U", "trimModes"],
  ["Shift + A", "selectAfter"],
  ["N", "snapping"],
  ["+ / −", "zoom"],
  ["I / O", "inOut"],
  ["Tab, ← → ↑ ↓", "clipFocus"],
  [", / .", "nudge"],
  ["Q / W", "trimToPlayhead"],
  ["Enter", "jumpToClip"],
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

/** A short guide for the task a landing page opened (?tool=), with a button for tools that have one action. */
export function TaskCard({ onPickLogo }: { onPickLogo: () => void }) {
  const t = useTranslations("editor");
  const tool = useEditor((s) => s.tool);
  const dismissed = useEditor((s) => s.taskDismissed);
  const hasClips = useEditor((s) => (s.project?.clips.length ?? 0) > 0);
  if (tool === "edit" || dismissed) return null;
  const recordTools = tool === "screen-recorder" || tool === "webcam-recorder" || tool === "voice-over";
  // Audio tasks need no video first.
  const audioTools = tool === "text-to-speech" || tool === "free-music" || tool === "sound-effects";
  const showBody = hasClips || recordTools || audioTools || tool === "templates";
  return (
    <div className="pointer-events-auto absolute end-3 top-3 z-40 w-72 rounded-card border border-sunset-2/40 bg-night-raised/95 p-4 text-surface shadow-float backdrop-blur" role="status">
      <div className="flex items-start gap-2">
        <span className="icon-tile grid size-8 shrink-0 place-items-center rounded-[8px]">
          <Lightbulb className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{t(`task.${tool}.title`)}</p>
          <p className="mt-1 text-xs leading-relaxed text-surface/75">{showBody ? t(`task.${tool}.body`) : t("task.addFirst")}</p>
          {hasClips && tool === "slideshow" ? (
            <SmallButton tone="accent" className="mt-3" onClick={() => makeSlideshowNow()}>
              {t("task.slideshow.action")}
            </SmallButton>
          ) : null}
          {hasClips && tool === "add-logo" ? (
            <SmallButton tone="accent" className="mt-3" onClick={onPickLogo}>
              {t("task.add-logo.action")}
            </SmallButton>
          ) : null}
        </div>
        <button type="button" onClick={() => useEditor.setState({ taskDismissed: true })} aria-label={t("common.close")} className="grid size-6 shrink-0 place-items-center rounded-pill hover:bg-surface/10">
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

/**
 * Where the project is kept: this browser only (signed out), or also the user's Angyza account. A newer cloud
 * version saved on another device opens a small prompt to pick one.
 */
function CloudStatus() {
  const t = useTranslations("editor");
  const toast = useToast();
  const cloud = useEditor((s) => s.cloud);
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSignedIn(isSignedIn());
  }, []);
  const chip = "hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill px-2.5 py-1 text-xs md:flex";
  if (!signedIn || cloud.status === "off") {
    return (
      <a
        href={hubAuthUrl("login", absoluteToolUrl(typeof window === "undefined" ? "/editor" : window.location.pathname + window.location.search))}
        className={cn(chip, "text-surface/60 hover:bg-surface/10 hover:text-surface")}
        title={t("cloud.signInHint")}
        data-cloud-status="local"
      >
        <CloudOff className="size-3.5" aria-hidden="true" />
        <span className="max-xl:sr-only">{t("cloud.local")}</span>
      </a>
    );
  }
  if (cloud.status === "conflict") {
    const pick = async (fn: () => Promise<unknown>) => {
      setBusy(true);
      const res = await fn();
      setBusy(false);
      if (res === false) toast({ tone: "error", title: t("cloud.openFailed") });
    };
    return (
      <div className="relative" data-cloud-status="conflict">
        <span className={cn(chip, "flex border border-warning/60 text-warning")}>
          <AlertTriangle className="size-3.5" aria-hidden="true" />
          {t("cloud.conflict")}
        </span>
        <div role="dialog" aria-label={t("cloud.conflict")} className="absolute start-0 top-full z-50 mt-2 w-72 rounded-card border border-night-border bg-night-raised p-3 text-xs shadow-float">
          <p className="leading-relaxed text-surface/80">{t("cloud.conflictBody")}</p>
          <div className="mt-3 grid gap-1.5">
            <SmallButton onClick={() => void pick(keepMine)} disabled={busy} tone="accent">
              {t("cloud.keepMine")}
            </SmallButton>
            <SmallButton onClick={() => void pick(takeCloud)} disabled={busy}>
              {t("cloud.takeCloud")}
            </SmallButton>
          </div>
        </div>
      </div>
    );
  }
  const label = {
    saving: t("cloud.saving"),
    saved: t("cloud.saved"),
    offline: t("cloud.offline"),
    limit: t("cloud.limit"),
    too_large: t("cloud.tooLarge"),
    error: t("cloud.error"),
  }[cloud.status];
  const warn = cloud.status === "limit" || cloud.status === "too_large" || cloud.status === "error";
  return (
    <span className={cn(chip, warn ? "text-warning" : "text-surface/60")} title={warn ? t("cloud.localSafe") : undefined} data-cloud-status={cloud.status} aria-live="polite">
      {cloud.status === "saving" ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : cloud.status === "saved" ? <Cloud className="size-3.5" aria-hidden="true" /> : warn ? <AlertTriangle className="size-3.5" aria-hidden="true" /> : <CloudOff className="size-3.5" aria-hidden="true" />}
      <span className="max-xl:sr-only">{label}</span>
    </span>
  );
}
