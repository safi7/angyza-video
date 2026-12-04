/**
 * The AngCut project document. One plain, serialisable object; every edit makes a new version (Immer).
 * Times are integer microseconds (µs) so cuts never drift. Positions are fractions of the canvas.
 * Relative imports only: Node tests import this folder directly.
 */

export const SCHEMA_VERSION = 1;

export type Us = number;

export type MediaKind = "video" | "audio" | "image";

export type MediaItem = {
  id: string;
  kind: MediaKind;
  name: string;
  mime: string;
  size: number;
  /** Source duration (µs). Images: 0 (any length on the timeline). */
  duration: Us;
  /** Display size (after the file's own rotation). */
  width: number;
  height: number;
  /** Rotation stored in the file (phones), degrees clockwise. */
  rotation: number;
  hasVideo: boolean;
  hasAudio: boolean;
  /** Key of the copy in the browser's private storage (OPFS). */
  storeKey: string;
  addedAt: number;
};

export type TrackKind = "visual" | "audio";

export type Track = {
  id: string;
  kind: TrackKind;
  muted: boolean;
  hidden: boolean;
};

export type Transform = {
  /** Centre of the clip as a fraction of the canvas (0.5, 0.5 = middle). */
  x: number;
  y: number;
  /** 1 = the size the fit mode gives. */
  scale: number;
  /** Degrees, clockwise. */
  rotation: number;
  opacity: number;
};

export type Adjust = {
  brightness: number; // -1..1
  contrast: number; // -1..1
  saturation: number; // -1..1
  exposure: number; // -2..2 (stops)
  temperature: number; // -1..1
  tint: number; // -1..1
  hue: number; // -180..180 degrees
  vignette: number; // 0..1
};

export const FILTER_IDS = ["none", "vivid", "warm", "cool", "mono", "noir", "sepia", "vintage", "fade", "film", "pop"] as const;
export type FilterId = (typeof FILTER_IDS)[number];

export const TRANSITION_IDS = ["dissolve", "dip-black", "dip-white", "wipe", "slide", "push"] as const;
export type TransitionId = (typeof TRANSITION_IDS)[number];
export type Direction = "left" | "right" | "up" | "down";

export type Transition = { type: TransitionId; duration: Us; direction: Direction };

export const ANIM_IN = ["none", "fade", "slide-up", "zoom-in"] as const;
export const ANIM_OUT = ["none", "fade", "slide-down", "zoom-out"] as const;
/** Over the whole clip (Ken Burns). */
export const ANIM_LOOP = ["none", "ken-burns-in", "ken-burns-out"] as const;
export type Animation = {
  in: (typeof ANIM_IN)[number];
  inDuration: Us;
  out: (typeof ANIM_OUT)[number];
  outDuration: Us;
  loop: (typeof ANIM_LOOP)[number];
};

export type Crop = { left: number; top: number; right: number; bottom: number }; // fractions removed from each side

export type Fit = "fit" | "fill" | "stretch";

type ClipBase = {
  id: string;
  trackId: string;
  /** Timeline position (µs). */
  start: Us;
  /** Length on the timeline (µs). */
  duration: Us;
  transform: Transform;
  animation: Animation;
  /** Transition from the clip before it on the same track (only used when the two touch). */
  transitionIn: Transition | null;
};

export type MediaClip = ClipBase & {
  type: "media";
  mediaId: string;
  /** Source time where the clip starts (µs). */
  in: Us;
  speed: number;
  volume: number; // 0..4
  fadeIn: Us;
  fadeOut: Us;
  /** Video clip whose audio was detached (or muted on purpose). */
  audioMuted: boolean;
  /** Visual tracks only. */
  fit: Fit;
  crop: Crop;
  flipH: boolean;
  flipV: boolean;
  /** 0, 90, 180, 270 */
  rotate90: number;
  adjust: Adjust;
  filter: FilterId;
  filterAmount: number; // 0..1
};

export type TextStyle = {
  font: string;
  /** Pixels at a 1080 px tall canvas. */
  size: number;
  bold: boolean;
  italic: boolean;
  color: string;
  align: "left" | "center" | "right";
  letterSpacing: number; // em
  lineHeight: number; // multiple
  outlineColor: string;
  outlineWidth: number; // px at 1080
  shadow: boolean;
  shadowColor: string;
  box: boolean;
  boxColor: string;
  boxOpacity: number;
};

export type TextClip = ClipBase & { type: "text"; text: string; style: TextStyle };

export type ShapeKind = "rect" | "rounded" | "circle" | "line";
export type ShapeClip = ClipBase & {
  type: "shape";
  shape: ShapeKind;
  /** Size as a fraction of the canvas width / height. */
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number; // px at 1080
};

/** A lucide icon or an emoji. */
export type ElementClip = ClipBase & {
  type: "element";
  element: { kind: "icon"; name: string; color: string } | { kind: "emoji"; char: string };
  /** Height as a fraction of the canvas height. */
  size: number;
};

export type Clip = MediaClip | TextClip | ShapeClip | ElementClip;
export type VisualClip = Clip;

export type Background = { kind: "color"; color: string } | { kind: "blur"; amount: number };

export type ProjectSettings = {
  width: number;
  height: number;
  fps: number;
  ratioId: string;
  background: Background;
};

export type Project = {
  schemaVersion: number;
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  settings: ProjectSettings;
  media: MediaItem[];
  /** Top to bottom as shown in the timeline. Visual tracks draw bottom-up. */
  tracks: Track[];
  clips: Clip[];
};
