/**
 * The AngCut project document. One plain, serialisable object; every edit makes a new version (Immer).
 * Times are integer microseconds (µs) so cuts never drift. Positions are fractions of the canvas.
 * Relative imports only: Node tests import this folder directly.
 *
 * Schema history: 1 = Phase 1. 2 = Phase 2 (keyframes, effects, masks, blend modes, chroma key, LUTs, speed ramps,
 * reverse, captions, markers, groups, solo / lock, audio effects, fonts, backgrounds). storage/migrate.ts upgrades.
 */

export const SCHEMA_VERSION = 2;

export type Us = number;

/** "sequence": a compound clip's contents (other clips), made in AngCut; no file. */
export type MediaKind = "video" | "audio" | "image" | "sequence";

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
  /** Made by AngCut from another item (reversed copy, cleaned-up sound). Hidden from the media panel. */
  derived?: { from: string; kind: "reverse" | "denoise" | "cutout" | "proxy"; in: Us; out: Us; strength?: DenoiseStrength };
  /** Compound clip contents: tracks and clips with times from 0. Only for kind "sequence". */
  sequence?: { tracks: Track[]; clips: Clip[] };
};

export type TrackKind = "visual" | "audio" | "caption";

export type Track = {
  id: string;
  kind: TrackKind;
  muted: boolean;
  hidden: boolean;
  /** When any track of a kind is solo, only solo tracks of that kind play / show. */
  solo: boolean;
  /** Locked tracks can't be edited on the timeline. */
  locked: boolean;
  /** Caption tracks: one style for every line. */
  captionStyle?: CaptionStyle;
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

/** Curve points (x = input, y = output, both 0..1), sorted by x, ends included. */
export type CurvePoints = [number, number][];
/** Colour wheel: a colour push (x, y on the wheel, -1..1) and a brightness change (-1..1). */
export type Wheel = { x: number; y: number; l: number };
/** Curves and colour wheels (lift = shadows, gamma = midtones, gain = highlights). Null parts are off. */
export type Grade = {
  curves: { master: CurvePoints; r: CurvePoints; g: CurvePoints; b: CurvePoints } | null;
  wheels: { lift: Wheel; gamma: Wheel; gain: Wheel } | null;
};

export const FILTER_IDS = [
  "none", "vivid", "warm", "cool", "mono", "noir", "sepia", "vintage", "fade", "film", "pop",
  "golden", "teal-orange", "matte", "moody", "pastel", "cinema", "retro", "bleach", "summer", "winter",
  "dusk", "forest", "rose", "chrome", "silver", "drama", "soft", "punch", "lomo", "kodak",
] as const;
export type FilterId = (typeof FILTER_IDS)[number];

export const TRANSITION_IDS = [
  // Phase 1
  "dissolve", "dip-black", "dip-white", "wipe", "slide", "push",
  // Phase 2
  "zoom-in", "zoom-out", "spin", "whip", "blur", "glitch", "rgb-split", "iris", "circle-close", "clock",
  "heart", "doorway", "cube", "page-curl", "ripple", "swirl", "mosaic", "luma", "film-burn", "light-leak",
  "flash", "squeeze", "stretch", "morph", "diamond", "barn-door", "blinds", "checker", "pixelize", "cross-zoom",
  "wind", "dreamy", "burn", "dots", "warp", "bounce", "grayscale", "window-slice", "angular", "radial",
] as const;
export type TransitionId = (typeof TRANSITION_IDS)[number];
export type Direction = "left" | "right" | "up" | "down";

export type Transition = { type: TransitionId; duration: Us; direction: Direction };

export const ANIM_IN = ["none", "fade", "slide-up", "slide-down", "slide-left", "slide-right", "zoom-in", "zoom-out", "pop", "bounce", "spin", "drop"] as const;
export const ANIM_OUT = ["none", "fade", "slide-up", "slide-down", "slide-left", "slide-right", "zoom-in", "zoom-out", "pop", "spin", "drop"] as const;
/** Over the whole clip (Ken Burns, pans) or repeating (pulse, wiggle). */
export const ANIM_LOOP = ["none", "ken-burns-in", "ken-burns-out", "pan-left", "pan-right", "pulse", "wiggle", "spin", "float", "heartbeat"] as const;
export type AnimIn = (typeof ANIM_IN)[number];
export type AnimOut = (typeof ANIM_OUT)[number];
export type AnimLoop = (typeof ANIM_LOOP)[number];
export type Animation = {
  in: AnimIn;
  inDuration: Us;
  out: AnimOut;
  outDuration: Us;
  loop: AnimLoop;
};

export type Crop = { left: number; top: number; right: number; bottom: number }; // fractions removed from each side

export type Fit = "fit" | "fill" | "stretch";

// Keyframes ---------------------------------------------------------------------------------------

export const EASINGS = ["linear", "in", "out", "in-out", "hold", "back", "bounce", "elastic"] as const;
export type EasingId = (typeof EASINGS)[number];
/** Easing of the segment that starts at a keyframe. */
export type Easing = EasingId | { bezier: [number, number, number, number] };
/** `t` is clip-local time (µs from the clip start). */
export type Keyframe = { t: Us; v: number; ease: Easing };
/** Property path (see engine/keyframes.ts KEY_PATHS) → keyframes sorted by time. */
export type KeyframeMap = Record<string, Keyframe[]>;

// Effects, masks, blend modes ------------------------------------------------------------------------

export const EFFECT_IDS = [
  "blur", "sharpen", "vignette", "grain", "glow", "pixelate", "mirror", "kaleidoscope", "glitch", "rgb-split",
  "vhs", "old-film", "shake", "zoom-punch", "light-leak",
] as const;
export type EffectId = (typeof EFFECT_IDS)[number];
/** `amount` 0..1. Keyframable at path `fx:<id>`. */
export type Effect = { id: string; type: EffectId; amount: number };

export const MASK_SHAPES = ["rect", "ellipse", "linear", "mirror", "heart", "star"] as const;
export type MaskShape = (typeof MASK_SHAPES)[number];
/** In clip space: x, y centre (0..1), w, h size (fractions of the clip), rotation degrees, feather 0..0.5. */
export type Mask = { shape: MaskShape; x: number; y: number; w: number; h: number; rotation: number; feather: number; invert: boolean };

export const BLEND_MODES = [
  "normal", "multiply", "screen", "overlay", "soft-light", "hard-light", "add", "difference", "exclusion",
  "darken", "lighten", "color-dodge", "color-burn",
] as const;
export type BlendMode = (typeof BLEND_MODES)[number];

/** Green / blue screen. `color` is any CSS colour; similarity and smoothness 0..1; spill 0..1. */
export type ChromaKey = { color: string; similarity: number; smoothness: number; spill: number };

// Audio effects ---------------------------------------------------------------------------------

export const EQ_PRESETS = ["none", "voice", "bass", "treble", "telephone", "radio"] as const;
export type EqPreset = (typeof EQ_PRESETS)[number];
export const VOICE_IDS = ["none", "deep", "high", "robot"] as const;
export type VoiceId = (typeof VOICE_IDS)[number];

export const DENOISE_STRENGTHS = ["light", "strong"] as const;
export type DenoiseStrength = (typeof DENOISE_STRENGTHS)[number];

export type AudioFx = {
  /** -1 (left) .. 1 (right). Keyframable at `pan`. */
  pan: number;
  eq: EqPreset;
  /** 0 = off, 1 = strong. */
  compressor: number;
  /** Wet amounts 0..1. */
  echo: number;
  reverb: number;
  /** Semitones, -12..12. */
  pitch: number;
  voice: VoiceId;
  /** Loudness target (LUFS) and the gain the analysis found (dB). */
  normalize: { target: number; gain: number } | null;
  /** Background noise removed: the clip's sound plays from a cleaned copy of the file (same timing). */
  denoise?: { mediaId: string; strength: DenoiseStrength } | null;
};

/** Speed curve point: `u` = position in the clip (0..1 of its timeline length), `v` = speed there (0.1..16). */
export type SpeedPoint = { u: number; v: number };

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
  keyframes: KeyframeMap;
  effects: Effect[];
  mask: Mask | null;
  blend: BlendMode;
  /** Clips with the same group id select and move together. */
  groupId: string | null;
};

export type MediaClip = ClipBase & {
  type: "media";
  mediaId: string;
  /** Source time where the clip starts (µs). */
  in: Us;
  /** Average speed. With a speed curve this is the curve's mean, so `in + duration * speed` is still the source end. */
  speed: number;
  speedCurve: SpeedPoint[] | null;
  /** Time-stretch so a speed change keeps the voice pitch. */
  keepPitch: boolean;
  volume: number; // 0..4
  fadeIn: Us;
  fadeOut: Us;
  /** Video clip whose audio was detached (or muted on purpose). */
  audioMuted: boolean;
  audioFx: AudioFx;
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
  lut: { id: string; amount: number } | null;
  chroma: ChromaKey | null;
  grade?: Grade | null;
  /** Set while the clip plays a reversed copy: the original media and in-point, to turn reverse off again. */
  reversed: { mediaId: string; in: Us } | null;
  /** Set while the clip plays a copy with the background removed: the original media and in-point, to turn it off. */
  cutout?: { mediaId: string; in: Us } | null;
  /** Stabilization of shaky video (see engine/stabilize.ts). Applies only while the clip plays `mediaId`. */
  stabilize?: Stabilization | null;
};

export type StabilizeStrength = "light" | "medium" | "strong";
/**
 * Per-frame correction in source time: from `from` (µs) at `rate` samples a second. `tx` / `ty` are fractions of the
 * frame (as displayed, file rotation applied), `rot` radians; the frame is read through the correction at `zoom`.
 */
export type Stabilization = {
  mediaId: string;
  strength: StabilizeStrength;
  from: Us;
  rate: number;
  zoom: number;
  tx: number[];
  ty: number[];
  rot: number[];
};

export const TEXT_ANIM_IN = ["none", "typewriter", "words", "letters", "highlight", "bounce", "slide"] as const;
export const TEXT_ANIM_OUT = ["none", "typewriter", "words", "letters"] as const;
export type TextAnimIn = (typeof TEXT_ANIM_IN)[number];
export type TextAnimOut = (typeof TEXT_ANIM_OUT)[number];
export type TextAnimation = { in: TextAnimIn; inDuration: Us; out: TextAnimOut; outDuration: Us };

export type TextStyle = {
  font: string;
  /** Pixels at a 1080 px tall canvas. Keyframable at `text.size`. */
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
  /** Two-colour fill instead of `color`. */
  gradient: { from: string; to: string; angle: number } | null;
  /** Soft light around the letters. amount 0..1. */
  glow: { color: string; amount: number } | null;
  /** Bend the line along an arc: -1 (down) .. 1 (up). 0 = straight. */
  curve: number;
  /** Mixed styles in one box: **bold**, *italic*, ==highlight==, [word]{colour}. */
  rich: boolean;
  highlightColor: string;
};

export type TextClip = ClipBase & { type: "text"; text: string; style: TextStyle; textAnim: TextAnimation };

export const SHAPE_KINDS = ["rect", "rounded", "circle", "line", "triangle", "star", "arrow", "double-arrow", "frame", "frame-rounded", "speech"] as const;
export type ShapeKind = (typeof SHAPE_KINDS)[number];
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

export const STICKER_IDS = ["new", "sale", "subscribe", "follow", "live", "wow", "burst", "badge", "speech", "thought", "check", "heart"] as const;
export type StickerId = (typeof STICKER_IDS)[number];

/** A lucide icon, an emoji, a sticker, a progress bar or a countdown. */
export type ElementKind =
  | { kind: "icon"; name: string; color: string }
  | { kind: "emoji"; char: string }
  | { kind: "sticker"; id: StickerId; color: string; text: string }
  | { kind: "progress"; color: string; back: string; style: "bar" | "line" | "ring" }
  | { kind: "countdown"; color: string; font: string; from: number };

export type ElementClip = ClipBase & {
  type: "element";
  element: ElementKind;
  /** Height as a fraction of the canvas height (progress bar: thickness for bar / line, diameter for ring). */
  size: number;
};

/**
 * Changes everything under it while it is on screen: colour, filter and effects. With a region (rect / ellipse)
 * only that part changes, which is how "blur a region" and "pixelate a face" work. Transform x / y / scale place
 * the region; `region.w` / `region.h` are fractions of the canvas.
 */
export type AdjustmentClip = ClipBase & {
  type: "adjustment";
  adjust: Adjust;
  filter: FilterId;
  filterAmount: number;
  region: { shape: "full" | "rect" | "ellipse"; w: number; h: number; feather: number };
  grade?: Grade | null;
};

/** One caption line. Word times are clip-local; null = spread evenly by length. */
export type CaptionWord = { start: Us; end: Us; text: string };
export type CaptionClip = ClipBase & { type: "caption"; text: string; words: CaptionWord[] | null };

export const CAPTION_PRESETS = ["classic", "box", "outline", "karaoke", "pop", "emoji"] as const;
export type CaptionPreset = (typeof CAPTION_PRESETS)[number];
export type CaptionStyle = {
  preset: CaptionPreset;
  font: string;
  /** Px at 1080 tall. */
  size: number;
  bold: boolean;
  uppercase: boolean;
  color: string;
  highlightColor: string;
  outlineColor: string;
  boxColor: string;
  /** Vertical centre of the caption, fraction of the canvas. */
  y: number;
  /** Fraction of the canvas width a line may take. */
  maxWidth: number;
};

export type Clip = MediaClip | TextClip | ShapeClip | ElementClip | AdjustmentClip | CaptionClip;
export type VisualClip = Clip;

export type Background =
  | { kind: "color"; color: string }
  | { kind: "blur"; amount: number }
  | { kind: "gradient"; from: string; to: string; angle: number }
  | { kind: "image"; mediaId: string; blur: number };

export type ProjectSettings = {
  width: number;
  height: number;
  fps: number;
  ratioId: string;
  background: Background;
  /** Peak limiter on the final mix (stops clipping). */
  limiter?: boolean;
};

export type Marker = { id: string; t: Us; label: string; color: string };
export type LutItem = { id: string; name: string; storeKey: string; size: number };
export type FontItem = { id: string; family: string; name: string; storeKey: string };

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
  markers: Marker[];
  luts: LutItem[];
  fonts: FontItem[];
};
