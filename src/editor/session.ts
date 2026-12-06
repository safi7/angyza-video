"use client";

/**
 * Engine objects for the open editor (one per tab) and the actions that need them: importing files, autosave,
 * cover images. UI components call these; the store holds only plain data.
 */
import { measureClipLoudness } from "@/engine/audio/mix";
import { normaliseGain } from "@/engine/audio/dsp";
import { parseCube } from "@/engine/media/lut";
import { MediaRuntime } from "@/engine/media/runtime";
import { formatOf, ImportError, probeFile } from "@/engine/media/probe";
import type { ReverseMessage, ReverseRequest } from "@/engine/media/reverse.worker";
import { getFile, putFile, requestPersistence } from "@/engine/media/store";
import { RATIOS, sizeFor } from "@/engine/presets";
import { durationMatches, FILE_EXTENSION, matchMedia, MAX_FILE_BYTES, parseProjectFile, ProjectFileError, serialiseProject } from "@/engine/project-file";
import { sourceAt, sourceOffset } from "@/engine/speed";
import { saveProject } from "@/engine/storage/projects";
import { addMediaToTimeline, insertFreeze, projectDuration, uid } from "@/engine/timeline";
import type { FontItem, LutItem, MediaItem, Project, Us } from "@/engine/types";
import { durationBucket, firstTime, speedBucket, trackVideo } from "@/lib/analytics";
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
      if ((await putFile(item.storeKey, stored)) === "memory" && !useEditor.getState().memoryOnly) useEditor.setState({ memoryOnly: true });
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
      trackVideo("video_media_imported", { kind: item.kind, count: 1, format: formatOf(file.name), duration_bucket: durationBucket(item.duration), first: firstTime("import") });
    } catch (e) {
      const reason = e instanceof ImportError ? e.reason : "read";
      failures.push({ name: file.name, reason });
      trackVideo("video_media_import_failed", { kind: file.type.split("/")[0] || "other", reason, format: formatOf(file.name) });
    } finally {
      useEditor.setState((s) => ({ importing: Math.max(0, s.importing - 1) }));
    }
  }
  void import("./proxy").then((m) => m.ensureProxies());
  return failures;
}

/** Make sure every media item of a loaded project is open (from local storage). Returns the missing ones. */
export async function openProjectMedia(p: Project): Promise<MediaItem[]> {
  const rt = getRuntime();
  const missing: MediaItem[] = [];
  // A missing light copy (proxy) is not the user's problem: it is made again.
  for (const m of p.media) if (m.derived?.kind !== "proxy" && !(await rt.isAvailable(m))) missing.push(m);
  void import("./proxy").then((x) => x.ensureProxies());
  return missing;
}

/** Re-link a missing media item to a file the user picked again. */
export async function relinkMedia(item: MediaItem, file: File) {
  await putFile(item.storeKey, file);
  getRuntime().register(item, file);
}

/**
 * Relink several files at once: each picked file is matched to a missing item by name, size and duration.
 * Returns the ids that were relinked and the files that matched nothing (or whose length differs).
 */
export async function relinkFiles(missing: MediaItem[], files: File[]): Promise<{ linked: string[]; rejected: string[] }> {
  const linked: string[] = [];
  const rejected: string[] = [];
  let left = [...missing];
  for (const file of files) {
    const m = matchMedia(left, file);
    if (!m) {
      rejected.push(file.name);
      continue;
    }
    // Store what import would store (an animated GIF becomes its video copy).
    let stored: File;
    try {
      const probed = await probeFile(file);
      if (probed.item.kind !== m.kind || !durationMatches(m.duration, probed.item.duration)) {
        rejected.push(file.name);
        continue;
      }
      stored = probed.file;
    } catch {
      rejected.push(file.name);
      continue;
    }
    await relinkMedia(m, stored);
    linked.push(m.id);
    left = left.filter((x) => x.id !== m.id);
  }
  return { linked, rejected };
}

// Project files --------------------------------------------------------------------------------------

/** Download the project as an .avproj file (timeline only, no media). */
export function exportProjectFile(p: Project) {
  const blob = new Blob([serialiseProject(p)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${p.title.replace(/[\\/:*?"<>|]+/g, "").trim().slice(0, 80) || "angcut-project"}.${FILE_EXTENSION}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  trackVideo("video_project_file", { action: "export" });
}

/** Read an .avproj file and save it as a new project in this browser. Returns its id. */
export async function importProjectFile(file: File): Promise<string> {
  if (file.size > MAX_FILE_BYTES) throw new ProjectFileError("size");
  const p = parseProjectFile(await file.text(), uid("p_"));
  await saveProject(p, { width: p.settings.width, height: p.settings.height, duration: projectDuration(p) });
  trackVideo("video_project_file", { action: "import" });
  return p.id;
}

// Fonts and LUTs ------------------------------------------------------------------------------------

const loadedFonts = new Set<string>();

async function loadFont(f: FontItem) {
  if (loadedFonts.has(f.id) || typeof document === "undefined") return;
  const file = await getFile(f.storeKey, f.name);
  if (!file) return;
  const face = new FontFace(f.family, await file.arrayBuffer());
  await face.load();
  document.fonts.add(face);
  loadedFonts.add(f.id);
}

/** Make the project's uploaded fonts available to text rendering. */
export async function loadProjectFonts(p: Project) {
  for (const f of p.fonts ?? []) await loadFont(f).catch(() => undefined);
}

const FONT_EXT = /\.(ttf|otf|woff2?)$/i;

/** Add a font file (TTF, OTF, WOFF, WOFF2). Returns the family name to use, or null when the file isn't a font. */
export async function importFont(file: File): Promise<string | null> {
  if (!FONT_EXT.test(file.name) || file.size > 20 * 1024 * 1024) return null;
  const base = file.name.replace(FONT_EXT, "").replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 40) || "Font";
  const item: FontItem = { id: uid("f_"), family: `${base} (AngCut)`, name: file.name, storeKey: uid("font_") };
  try {
    await putFile(item.storeKey, file);
    await loadFont(item);
  } catch {
    return null;
  }
  useEditor.getState().update((d) => void d.fonts.push(item));
  trackVideo("video_tool_used", { tool: "font_upload" });
  return item.family;
}

/** Add a .cube LUT. Returns its id, or null when the file can't be read. */
export async function importLut(file: File): Promise<LutItem | null> {
  if (file.size > 30 * 1024 * 1024) return null;
  try {
    parseCube(await file.text());
  } catch {
    return null;
  }
  const item: LutItem = { id: uid("l_"), name: file.name.slice(0, 120), storeKey: uid("lut_"), size: file.size };
  await putFile(item.storeKey, file);
  useEditor.getState().update((d) => void d.luts.push(item));
  return item;
}

// Reverse, freeze, loudness ------------------------------------------------------------------------

let reverseWorker: Worker | null = null;

/**
 * Play a clip backwards: make (or reuse) a reversed copy of the part of the file it shows, then point the clip at it.
 * Calling it on a reversed clip turns reverse off again.
 */
export async function toggleReverse(clipId: string, onProgress?: (f: number) => void): Promise<"on" | "off" | "error"> {
  const s = useEditor.getState();
  const p = s.project;
  const clip = p?.clips.find((c) => c.id === clipId);
  if (!p || !clip || clip.type !== "media") return "error";
  if (clip.reversed) {
    const back = clip.reversed;
    s.update((d) => {
      const c = d.clips.find((x) => x.id === clipId);
      if (c?.type !== "media") return;
      c.mediaId = back.mediaId;
      c.in = back.in;
      c.reversed = null;
      if (c.speedCurve) c.speedCurve = c.speedCurve.map((pt) => ({ u: 1 - pt.u, v: pt.v })).reverse();
    });
    return "off";
  }
  const media = p.media.find((m) => m.id === clip.mediaId);
  if (!media || media.kind !== "video") return "error";
  const from = clip.in;
  const to = Math.min(media.duration, clip.in + sourceOffset(clip, clip.duration));
  let derived = p.media.find((m) => m.derived?.kind === "reverse" && m.derived.from === media.id && Math.abs(m.derived.in - from) < 2000 && Math.abs(m.derived.out - to) < 2000);
  if (!derived || !(await getRuntime().isAvailable(derived))) {
    const file = await getRuntime().file(media);
    if (!file) return "error";
    const key = uid("rev_");
    reverseWorker ??= new Worker(new URL("../engine/media/reverse.worker.ts", import.meta.url), { type: "module" });
    const worker = reverseWorker;
    const started = performance.now();
    let result: ReverseMessage;
    try {
      result = await new Promise<ReverseMessage>((resolve) => {
        worker.onmessage = (e: MessageEvent<ReverseMessage>) => {
          if (e.data.type === "progress") onProgress?.(e.data.value);
          else resolve(e.data);
        };
        worker.onerror = () => {
          reverseWorker = null;
          resolve({ type: "error", reason: "read" });
        };
        worker.postMessage({ file, start: from / 1_000_000, end: to / 1_000_000, key } satisfies ReverseRequest);
      });
    } catch {
      reverseWorker = null;
      return "error";
    }
    if (result.type !== "done") {
      reverseWorker = null;
      trackVideo("video_tool_used", { tool: "reverse", reason: result.type === "error" ? result.reason : "unknown" });
      return "error";
    }
    let out: File | null;
    const name = `${media.name.replace(/\.[^.]+$/, "")}-reversed.${result.ext}`;
    if (result.bytes) {
      out = new File([result.bytes], name, { type: result.mime });
      await putFile(key, out);
    } else out = await getFile(key, name, result.mime);
    if (!out) return "error";
    let probed: MediaItem;
    try {
      probed = (await probeFile(out)).item;
    } catch {
      return "error";
    }
    derived = { ...probed, id: uid("m_"), name, storeKey: key, derived: { from: media.id, kind: "reverse", in: from, out: to } };
    getRuntime().register(derived, out);
    const item = derived;
    useEditor.getState().update((d) => void d.media.push(item));
    trackVideo("video_smart_tool", { tool: "reverse", status: "done", duration_bucket: durationBucket(to - from), speed_ratio_bucket: speedBucket((to - from) / 1000 / Math.max(1, performance.now() - started)) });
  }
  const target = derived;
  useEditor.getState().update((d) => {
    const c = d.clips.find((x) => x.id === clipId);
    if (c?.type !== "media") return;
    c.reversed = { mediaId: c.mediaId, in: c.in };
    c.mediaId = target.id;
    c.in = 0;
    if (c.speedCurve) c.speedCurve = c.speedCurve.map((pt) => ({ u: 1 - pt.u, v: pt.v })).reverse();
  });
  trackVideo("video_tool_used", { tool: "reverse" });
  return "on";
}

export function cancelReverse() {
  reverseWorker?.postMessage({ type: "cancel" });
}

/** Freeze frame: grab the frame under the playhead and hold it for `seconds`. */
export async function freezeFrame(clipId: string, at: Us, seconds: number): Promise<boolean> {
  const p = useEditor.getState().project;
  const clip = p?.clips.find((c) => c.id === clipId);
  if (!p || !clip || clip.type !== "media") return false;
  const media = p.media.find((m) => m.id === clip.mediaId);
  if (!media || media.kind !== "video") return false;
  const file = await getRuntime().grabFrame(media, sourceAt(clip, at) / 1_000_000);
  if (!file) return false;
  const { item, file: stored } = await probeFile(file);
  await putFile(item.storeKey, stored);
  getRuntime().register(item, stored);
  useEditor.getState().update((d) => {
    d.media.push(item);
    insertFreeze(d as Project, clipId, at, item, Math.round(seconds * 1_000_000));
  });
  trackVideo("video_tool_used", { tool: "freeze" });
  return true;
}

/** Measure a clip's loudness and set the gain that reaches `target` LUFS. */
export async function normaliseClip(clipId: string, target: number): Promise<number | null> {
  const p = useEditor.getState().project;
  const clip = p?.clips.find((c) => c.id === clipId);
  if (!p || !clip || clip.type !== "media") return null;
  const lufs = await measureClipLoudness(getRuntime(), p, clip);
  if (lufs == null) return null;
  const gain = normaliseGain(lufs, target);
  useEditor.getState().update((d) => {
    const c = d.clips.find((x) => x.id === clipId);
    if (c?.type === "media") c.audioFx.normalize = { target, gain };
  });
  trackVideo("video_tool_used", { tool: "normalize" });
  return lufs;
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
    void import("./cloud").then((c) => c.scheduleCloudSave(p));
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
