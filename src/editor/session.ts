"use client";

/**
 * Engine objects for the open editor (one per tab) and the actions that need them: importing files, autosave,
 * cover images. UI components call these; the store holds only plain data.
 */
import { MediaRuntime } from "@/engine/media/runtime";
import { formatOf, ImportError, probeFile } from "@/engine/media/probe";
import { putFile, requestPersistence } from "@/engine/media/store";
import { RATIOS, sizeFor } from "@/engine/presets";
import { saveProject } from "@/engine/storage/projects";
import { addMediaToTimeline, projectDuration } from "@/engine/timeline";
import type { MediaItem, Project, Us } from "@/engine/types";
import { durationBucket, trackVideo } from "@/lib/analytics";
import { useEditor } from "./store";

let runtime: MediaRuntime | null = null;

export function getRuntime() {
  runtime ??= new MediaRuntime();
  return runtime;
}

export type ImportFailure = { name: string; reason: ImportError["reason"] };

/** Closest preset ratio for a size, so a 1920x1080 clip picks "16:9". */
export function ratioIdFor(w: number, h: number) {
  const r = w / h;
  let best = RATIOS[0]!;
  for (const p of RATIOS) if (Math.abs(p.w / p.h - r) < Math.abs(best.w / best.h - r)) best = p;
  return Math.abs(best.w / best.h - r) < 0.02 ? best.id : "custom";
}

/**
 * Import files: probe, copy to local storage, add to the media list and (unless `addToTimeline` is false) onto the
 * timeline, one after another. Returns the files that could not be opened.
 */
export async function importFiles(files: File[], opts: { addToTimeline?: boolean; at?: { start: Us; trackId?: string } } = {}): Promise<ImportFailure[]> {
  const store = useEditor.getState();
  if (!store.project || files.length === 0) return [];
  void requestPersistence();
  const failures: ImportFailure[] = [];
  const rt = getRuntime();
  useEditor.setState((s) => ({ importing: s.importing + files.length }));
  let at = opts.at;
  const counts: Record<string, number> = {};
  for (const file of files) {
    try {
      const { item, file: stored } = await probeFile(file);
      await putFile(item.storeKey, stored);
      rt.register(item, stored);
      const state = useEditor.getState();
      // First visual clip in an empty project: the canvas takes its shape, unless the user picked a size.
      const matchCanvas = !state.canvasChosen && state.project && state.project.clips.length === 0 && item.kind !== "audio" && item.width > 0;
      state.update((d) => {
        d.media.push(item);
        if (matchCanvas) {
          const ratioId = ratioIdFor(item.width, item.height);
          const preset = RATIOS.find((r) => r.id === ratioId);
          const short = Math.min(2160, Math.max(480, Math.min(item.width, item.height)));
          const res = [480, 720, 1080, 1440, 2160].reduce((a, b) => (Math.abs(b - short) < Math.abs(a - short) ? b : a));
          const size = preset ? sizeFor(preset.w, preset.h, res) : { width: Math.round(item.width / 2) * 2, height: Math.round(item.height / 2) * 2 };
          d.settings.width = size.width;
          d.settings.height = size.height;
          d.settings.ratioId = ratioId;
        }
        if (opts.addToTimeline !== false) {
          const clip = addMediaToTimeline(d as Project, item, at);
          if (at) at = { ...at, start: clip.start + clip.duration };
        }
      });
      if (matchCanvas) useEditor.setState({ canvasChosen: true });
      counts[item.kind] = (counts[item.kind] ?? 0) + 1;
      trackVideo("video_media_imported", { kind: item.kind, count: 1, format: formatOf(file.name), duration_bucket: durationBucket(item.duration) });
    } catch (e) {
      const reason = e instanceof ImportError ? e.reason : "read";
      failures.push({ name: file.name, reason });
      trackVideo("video_media_import_failed", { kind: file.type.split("/")[0] || "other", reason, format: formatOf(file.name) });
    } finally {
      useEditor.setState((s) => ({ importing: Math.max(0, s.importing - 1) }));
    }
  }
  return failures;
}

/** Make sure every media item of a loaded project is open (from local storage). Returns the missing ones. */
export async function openProjectMedia(p: Project): Promise<MediaItem[]> {
  const rt = getRuntime();
  const missing: MediaItem[] = [];
  for (const m of p.media) if (!(await rt.isAvailable(m))) missing.push(m);
  return missing;
}

/** Re-link a missing media item to a file the user picked again. */
export async function relinkMedia(item: MediaItem, file: File) {
  await putFile(item.storeKey, file);
  getRuntime().register(item, file);
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let lastSaved: Project | null = null;

/** Save the project to this browser shortly after it changes. */
export function scheduleSave(p: Project) {
  if (p === lastSaved) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void saveNow(p), 700);
}

export async function saveNow(p: Project) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = null;
  lastSaved = p;
  try {
    await saveProject(p, {
      width: p.settings.width,
      height: p.settings.height,
      duration: projectDuration(p),
      cover: await coverFor(p),
    });
  } catch {
    /* storage full or blocked (private mode): the editor keeps working */
  }
}

const coverCache = new Map<string, string>();
async function coverFor(p: Project): Promise<string | undefined> {
  const first = p.clips.filter((c) => c.type === "media").sort((a, b) => a.start - b.start)[0];
  if (!first || first.type !== "media") return undefined;
  const media = p.media.find((m) => m.id === first.mediaId);
  if (!media) return undefined;
  const hit = coverCache.get(media.id);
  if (hit) return hit;
  const urls = await getRuntime().thumbnails(media, 1);
  const url = urls[0];
  if (!url) return undefined;
  // Store as a data URL so the projects page can show it after a reload.
  const blob = await fetch(url).then((r) => r.blob());
  const data = await new Promise<string>((resolve) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.readAsDataURL(blob);
  });
  coverCache.set(media.id, data);
  return data;
}
