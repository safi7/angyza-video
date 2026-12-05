/**
 * Project files (.avproj): the timeline as JSON to move a project between browsers or devices. Media is not inside;
 * the editor asks for the files again (relink) when this browser doesn't have them. Validated with zod, versioned,
 * and upgraded with migrate(). Pure (no DOM). Relative imports only.
 */
import { z } from "zod";
import { migrate } from "./migrate.ts";
import type { MediaItem, Project } from "./types.ts";

export const FILE_FORMAT = "angcut-project";
export const FILE_VERSION = 1;
export const FILE_EXTENSION = "avproj";
/** Larger files are refused before parsing. */
export const MAX_FILE_BYTES = 8 * 1024 * 1024;

const num = z.number().finite();
const str = (max: number) => z.string().max(max);

const media = z.looseObject({
  id: str(64),
  kind: z.enum(["video", "audio", "image"]),
  name: str(400),
  mime: str(200),
  size: num.nonnegative(),
  duration: num.nonnegative(),
  width: num.nonnegative(),
  height: num.nonnegative(),
  rotation: num.optional(),
  hasVideo: z.boolean(),
  hasAudio: z.boolean(),
  storeKey: str(128),
  addedAt: num,
});

const track = z.looseObject({
  id: str(64),
  kind: z.enum(["visual", "audio", "caption"]),
  muted: z.boolean(),
  hidden: z.boolean(),
  solo: z.boolean().optional(),
  locked: z.boolean().optional(),
});

const clip = z.looseObject({
  id: str(64),
  type: z.enum(["media", "text", "shape", "element", "adjustment", "caption"]),
  trackId: str(64),
  start: num.nonnegative(),
  duration: num.positive(),
  transform: z.looseObject({ x: num, y: num, scale: num, rotation: num, opacity: num }),
  text: str(20_000).optional(),
});

const project = z.looseObject({
  schemaVersion: z.number().int().min(1).max(50),
  id: str(64),
  title: str(200),
  createdAt: num,
  updatedAt: num,
  settings: z.looseObject({
    width: z.number().int().min(16).max(4096),
    height: z.number().int().min(16).max(4096),
    fps: z.number().int().min(1).max(120),
    ratioId: str(20),
    background: z.looseObject({ kind: z.enum(["color", "blur", "gradient", "image"]) }),
  }),
  media: z.array(media).max(2000),
  tracks: z.array(track).min(1).max(200),
  clips: z.array(clip).max(20_000),
  markers: z.array(z.looseObject({ id: str(64), t: num, label: str(200), color: str(40) })).max(2000).optional(),
  luts: z.array(z.looseObject({ id: str(64), name: str(200), storeKey: str(128), size: num })).max(100).optional(),
  fonts: z.array(z.looseObject({ id: str(64), family: str(120), name: str(200), storeKey: str(128) })).max(100).optional(),
});

const file = z.object({
  format: z.literal(FILE_FORMAT),
  version: z.number().int().min(1),
  exportedAt: num,
  project,
});

export function serialiseProject(p: Project): string {
  return JSON.stringify({ format: FILE_FORMAT, version: FILE_VERSION, exportedAt: Date.now(), project: p });
}

export class ProjectFileError extends Error {
  readonly reason: "json" | "format" | "version" | "size";
  constructor(reason: "json" | "format" | "version" | "size") {
    super(reason);
    this.reason = reason;
  }
}

/**
 * Read a project file. Returns an upgraded project with a new id (so it never overwrites a local one).
 * `newId` makes the id; the caller passes the editor's uid().
 */
export function parseProjectFile(text: string, newId: string): Project {
  if (text.length > MAX_FILE_BYTES) throw new ProjectFileError("size");
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ProjectFileError("json");
  }
  const parsed = file.safeParse(raw);
  if (!parsed.success) throw new ProjectFileError("format");
  if (parsed.data.version > FILE_VERSION) throw new ProjectFileError("version");
  const p = parsed.data.project as unknown as Project;
  const ids = new Set(p.tracks.map((t) => t.id));
  // Clips on tracks that don't exist would be invisible and uneditable.
  p.clips = p.clips.filter((c) => ids.has(c.trackId));
  const now = Date.now();
  return migrate({ ...p, id: newId, createdAt: now, updatedAt: now });
}

/**
 * Pick the media item a file most likely is: same name and size first, then same size, then same name.
 * The caller confirms the duration after probing.
 */
export function matchMedia(items: MediaItem[], file: { name: string; size: number }): MediaItem | undefined {
  return (
    items.find((m) => m.name === file.name && m.size === file.size) ??
    items.find((m) => m.size === file.size) ??
    items.find((m) => m.name.toLowerCase() === file.name.toLowerCase())
  );
}

/** True when a probed duration is close enough to the expected one (half a second, or 1%). */
export function durationMatches(expected: number, actual: number) {
  if (!expected) return true;
  return Math.abs(expected - actual) <= Math.max(500_000, expected * 0.01);
}
