/** Canvas presets, platform shortcuts, filter recipes and defaults. Relative imports only. */
import type {
  Adjust,
  Animation,
  AudioFx,
  CaptionPreset,
  CaptionStyle,
  ChromaKey,
  FilterId,
  Mask,
  SpeedPoint,
  TextAnimation,
  TextStyle,
  Transform,
} from "./types.ts";

export type RatioPreset = { id: string; w: number; h: number; label: string; hint: string };

/** Aspect ratios. Labels are shown as is (numbers); hints are i18n keys under editor.ratioHint.*. */
export const RATIOS: RatioPreset[] = [
  { id: "16:9", w: 16, h: 9, label: "16:9", hint: "youtube" },
  { id: "9:16", w: 9, h: 16, label: "9:16", hint: "vertical" },
  { id: "1:1", w: 1, h: 1, label: "1:1", hint: "square" },
  { id: "4:5", w: 4, h: 5, label: "4:5", hint: "feed" },
  { id: "4:3", w: 4, h: 3, label: "4:3", hint: "classic" },
  { id: "3:4", w: 3, h: 4, label: "3:4", hint: "portrait" },
  { id: "2:3", w: 2, h: 3, label: "2:3", hint: "pinterest" },
  { id: "21:9", w: 21, h: 9, label: "21:9", hint: "cinema" },
  { id: "1.91:1", w: 1.91, h: 1, label: "1.91:1", hint: "link" },
];

export const RESOLUTIONS = [480, 720, 1080, 1440, 2160] as const;
export const FPS_OPTIONS = [24, 25, 30, 50, 60] as const;

export type Platform = { id: string; name: string; ratio: string; resolution: number; fps: number };

/** Platform shortcuts: names are brand names, never translated. */
export const PLATFORMS: Platform[] = [
  { id: "tiktok", name: "TikTok", ratio: "9:16", resolution: 1080, fps: 30 },
  { id: "reels", name: "Instagram Reels", ratio: "9:16", resolution: 1080, fps: 30 },
  { id: "shorts", name: "YouTube Shorts", ratio: "9:16", resolution: 1080, fps: 30 },
  { id: "youtube", name: "YouTube", ratio: "16:9", resolution: 1080, fps: 30 },
  { id: "instagram-feed", name: "Instagram feed", ratio: "4:5", resolution: 1080, fps: 30 },
  { id: "instagram-square", name: "Instagram square", ratio: "1:1", resolution: 1080, fps: 30 },
  { id: "facebook", name: "Facebook", ratio: "1.91:1", resolution: 1080, fps: 30 },
  { id: "linkedin", name: "LinkedIn", ratio: "1:1", resolution: 1080, fps: 30 },
  { id: "x", name: "X", ratio: "16:9", resolution: 720, fps: 30 },
  { id: "pinterest", name: "Pinterest", ratio: "2:3", resolution: 1080, fps: 30 },
  { id: "whatsapp", name: "WhatsApp status", ratio: "9:16", resolution: 720, fps: 30 },
  { id: "snapchat", name: "Snapchat", ratio: "9:16", resolution: 1080, fps: 30 },
];

/**
 * Areas the app's own buttons and captions cover on vertical platforms, as fractions of the canvas
 * (top, right, bottom, left). Shown as an overlay in the preview only; never exported.
 */
export const SAFE_AREAS: Record<"tiktok" | "reels" | "shorts", { top: number; right: number; bottom: number; left: number }> = {
  tiktok: { top: 0.09, right: 0.15, bottom: 0.22, left: 0.05 },
  reels: { top: 0.1, right: 0.14, bottom: 0.2, left: 0.05 },
  shorts: { top: 0.08, right: 0.16, bottom: 0.18, left: 0.05 },
};

/** Even pixel size for a ratio where the short side equals `resolution`. */
export function sizeFor(ratioW: number, ratioH: number, resolution: number) {
  const even = (n: number) => Math.max(16, Math.round(n / 2) * 2);
  if (ratioW >= ratioH) return { width: even((resolution * ratioW) / ratioH), height: even(resolution) };
  return { width: even(resolution), height: even((resolution * ratioH) / ratioW) };
}

export function shortSide(width: number, height: number) {
  return Math.min(width, height);
}

export const DEFAULT_TRANSFORM: Transform = { x: 0.5, y: 0.5, scale: 1, rotation: 0, opacity: 1 };

export const DEFAULT_ADJUST: Adjust = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  exposure: 0,
  temperature: 0,
  tint: 0,
  hue: 0,
  vignette: 0,
};

export const DEFAULT_ANIMATION: Animation = { in: "none", inDuration: 500_000, out: "none", outDuration: 500_000, loop: "none" };
export const DEFAULT_TEXT_ANIM: TextAnimation = { in: "none", inDuration: 800_000, out: "none", outDuration: 500_000 };

export const DEFAULT_AUDIO_FX: AudioFx = { pan: 0, eq: "none", compressor: 0, echo: 0, reverb: 0, pitch: 0, voice: "none", normalize: null };

export const DEFAULT_MASK: Mask = { shape: "ellipse", x: 0.5, y: 0.5, w: 0.6, h: 0.6, rotation: 0, feather: 0.05, invert: false };

/** Plain CSS names: colours users pick live in src/config/video-palette.ts. */
export const DEFAULT_CHROMA: ChromaKey = { color: "lime", similarity: 0.4, smoothness: 0.1, spill: 0.5 };

/** Loudness targets (LUFS) for "Normalize". */
export const LOUDNESS_TARGETS = [
  { id: "social", lufs: -14 },
  { id: "podcast", lufs: -16 },
  { id: "broadcast", lufs: -23 },
] as const;

/** Filter recipes: adjustment deltas plus an optional colour matrix mix. Scaled by the clip's filter amount. */
export const FILTERS: Record<FilterId, { adjust: Partial<Adjust>; mono?: number; sepia?: number }> = {
  none: { adjust: {} },
  vivid: { adjust: { saturation: 0.35, contrast: 0.15 } },
  warm: { adjust: { temperature: 0.35, saturation: 0.1 } },
  cool: { adjust: { temperature: -0.35, tint: -0.05 } },
  mono: { adjust: { contrast: 0.1 }, mono: 1 },
  noir: { adjust: { contrast: 0.45, brightness: -0.05, vignette: 0.45 }, mono: 1 },
  sepia: { adjust: { contrast: 0.05 }, sepia: 1 },
  vintage: { adjust: { saturation: -0.25, temperature: 0.2, contrast: -0.1, vignette: 0.35 }, sepia: 0.3 },
  fade: { adjust: { contrast: -0.3, brightness: 0.08, saturation: -0.2 } },
  film: { adjust: { contrast: 0.2, saturation: -0.1, tint: 0.06, vignette: 0.25 } },
  pop: { adjust: { saturation: 0.6, contrast: 0.25, exposure: 0.1 } },
  golden: { adjust: { temperature: 0.5, exposure: 0.1, saturation: 0.15, contrast: 0.05 } },
  "teal-orange": { adjust: { temperature: 0.15, tint: -0.12, saturation: 0.2, contrast: 0.2, hue: -6 } },
  matte: { adjust: { contrast: -0.35, brightness: 0.05, saturation: -0.1, vignette: 0.15 } },
  moody: { adjust: { exposure: -0.3, contrast: 0.25, saturation: -0.3, temperature: -0.15, vignette: 0.4 } },
  pastel: { adjust: { contrast: -0.25, brightness: 0.12, saturation: -0.15, tint: 0.05 } },
  cinema: { adjust: { contrast: 0.3, saturation: -0.15, temperature: -0.1, vignette: 0.35 } },
  retro: { adjust: { saturation: -0.2, temperature: 0.3, tint: 0.1, contrast: -0.15 }, sepia: 0.2 },
  bleach: { adjust: { contrast: 0.35, saturation: -0.5, brightness: 0.03 } },
  summer: { adjust: { temperature: 0.25, saturation: 0.3, exposure: 0.15, contrast: 0.05 } },
  winter: { adjust: { temperature: -0.45, saturation: -0.15, brightness: 0.05 } },
  dusk: { adjust: { temperature: 0.2, tint: 0.15, exposure: -0.15, saturation: 0.1 } },
  forest: { adjust: { tint: -0.15, saturation: 0.15, contrast: 0.1, temperature: -0.05 } },
  rose: { adjust: { tint: 0.2, temperature: 0.1, brightness: 0.05 } },
  chrome: { adjust: { contrast: 0.2, saturation: 0.15, exposure: 0.05, hue: 4 } },
  silver: { adjust: { contrast: 0.2, brightness: 0.08 }, mono: 0.85 },
  drama: { adjust: { contrast: 0.55, saturation: -0.2, exposure: -0.1, vignette: 0.5 } },
  soft: { adjust: { contrast: -0.15, saturation: -0.05, brightness: 0.06 } },
  punch: { adjust: { contrast: 0.35, saturation: 0.45 } },
  lomo: { adjust: { contrast: 0.3, saturation: 0.25, vignette: 0.7, temperature: 0.05 } },
  kodak: { adjust: { temperature: 0.2, contrast: 0.15, saturation: 0.1, tint: 0.04 }, sepia: 0.1 },
};

/** Fonts bundled in public/fonts (all SIL Open Font License). Family names match the FontFace names. */
export const FONTS = [
  "Inter",
  "Poppins",
  "Montserrat",
  "Roboto",
  "Open Sans",
  "Lato",
  "Oswald",
  "Bebas Neue",
  "Anton",
  "Playfair Display",
  "Merriweather",
  "Pacifico",
  "Lobster",
  "Dancing Script",
  "Permanent Marker",
  "Vazirmatn",
] as const;

export const DEFAULT_TEXT_STYLE: TextStyle = {
  font: "Inter",
  size: 96,
  bold: true,
  italic: false,
  // Colours users pick for their own video live in src/config/video-palette.ts. These defaults are plain CSS names.
  color: "white",
  align: "center",
  letterSpacing: 0,
  lineHeight: 1.15,
  outlineColor: "black",
  outlineWidth: 0,
  shadow: true,
  shadowColor: "black",
  box: false,
  boxColor: "black",
  boxOpacity: 0.6,
  gradient: null,
  glow: null,
  curve: 0,
  rich: false,
  highlightColor: "gold",
};

export type TextPreset = { id: string; style: Partial<TextStyle>; y: number };

export const TEXT_PRESETS: TextPreset[] = [
  { id: "title", style: { size: 128, bold: true, font: "Montserrat" }, y: 0.45 },
  { id: "subtitle", style: { size: 64, bold: false, font: "Inter" }, y: 0.58 },
  { id: "caption", style: { size: 56, bold: true, font: "Inter", box: true, shadow: false }, y: 0.82 },
  { id: "label", style: { size: 48, bold: true, font: "Poppins", align: "left", box: true, boxOpacity: 0.8, shadow: false }, y: 0.86 },
];

/** Caption looks. One style applies to every line on a caption track. */
export const CAPTION_STYLES: Record<CaptionPreset, Omit<CaptionStyle, "preset">> = {
  classic: { font: "Inter", size: 54, bold: true, uppercase: false, color: "white", highlightColor: "gold", outlineColor: "black", boxColor: "black", y: 0.84, maxWidth: 0.86 },
  box: { font: "Inter", size: 52, bold: true, uppercase: false, color: "white", highlightColor: "gold", outlineColor: "black", boxColor: "black", y: 0.84, maxWidth: 0.86 },
  outline: { font: "Montserrat", size: 60, bold: true, uppercase: false, color: "white", highlightColor: "gold", outlineColor: "black", boxColor: "black", y: 0.8, maxWidth: 0.84 },
  karaoke: { font: "Montserrat", size: 68, bold: true, uppercase: true, color: "white", highlightColor: "gold", outlineColor: "black", boxColor: "black", y: 0.72, maxWidth: 0.8 },
  pop: { font: "Poppins", size: 76, bold: true, uppercase: true, color: "white", highlightColor: "lime", outlineColor: "black", boxColor: "black", y: 0.66, maxWidth: 0.78 },
  emoji: { font: "Poppins", size: 64, bold: true, uppercase: false, color: "white", highlightColor: "gold", outlineColor: "black", boxColor: "black", y: 0.74, maxWidth: 0.82 },
};

export function captionStyle(preset: CaptionPreset = "classic"): CaptionStyle {
  return { preset, ...CAPTION_STYLES[preset] };
}

/** Speed ramp presets (u = position in the clip, v = speed). */
export const SPEED_RAMPS: Record<"montage" | "hero" | "bullet" | "flash-in" | "flash-out", SpeedPoint[]> = {
  montage: [
    { u: 0, v: 2.5 },
    { u: 0.3, v: 2.5 },
    { u: 0.45, v: 0.4 },
    { u: 0.6, v: 0.4 },
    { u: 0.75, v: 2.5 },
    { u: 1, v: 2.5 },
  ],
  hero: [
    { u: 0, v: 1 },
    { u: 0.35, v: 1 },
    { u: 0.45, v: 0.25 },
    { u: 0.7, v: 0.25 },
    { u: 0.8, v: 1 },
    { u: 1, v: 1 },
  ],
  bullet: [
    { u: 0, v: 3 },
    { u: 0.4, v: 3 },
    { u: 0.5, v: 0.2 },
    { u: 0.65, v: 0.2 },
    { u: 0.75, v: 3 },
    { u: 1, v: 3 },
  ],
  "flash-in": [
    { u: 0, v: 5 },
    { u: 0.3, v: 1 },
    { u: 1, v: 1 },
  ],
  "flash-out": [
    { u: 0, v: 1 },
    { u: 0.7, v: 1 },
    { u: 1, v: 5 },
  ],
};

/** Picture-in-picture and split-screen layouts. Panes are fractions of the canvas: x, y, w, h. */
export type Pane = { x: number; y: number; w: number; h: number };
export const LAYOUTS: Record<string, Pane[]> = {
  "pip-top-right": [{ x: 0, y: 0, w: 1, h: 1 }, { x: 0.66, y: 0.04, w: 0.3, h: 0.3 }],
  "pip-top-left": [{ x: 0, y: 0, w: 1, h: 1 }, { x: 0.04, y: 0.04, w: 0.3, h: 0.3 }],
  "pip-bottom-right": [{ x: 0, y: 0, w: 1, h: 1 }, { x: 0.66, y: 0.66, w: 0.3, h: 0.3 }],
  "pip-bottom-left": [{ x: 0, y: 0, w: 1, h: 1 }, { x: 0.04, y: 0.66, w: 0.3, h: 0.3 }],
  "split-2-side": [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }],
  "split-2-stack": [{ x: 0, y: 0, w: 1, h: 0.5 }, { x: 0, y: 0.5, w: 1, h: 0.5 }],
  "split-3-side": [{ x: 0, y: 0, w: 1 / 3, h: 1 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 1 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 1 }],
  "split-3-stack": [{ x: 0, y: 0, w: 1, h: 1 / 3 }, { x: 0, y: 1 / 3, w: 1, h: 1 / 3 }, { x: 0, y: 2 / 3, w: 1, h: 1 / 3 }],
  "split-3-main": [{ x: 0, y: 0, w: 1, h: 0.5 }, { x: 0, y: 0.5, w: 0.5, h: 0.5 }, { x: 0.5, y: 0.5, w: 0.5, h: 0.5 }],
  "grid-4": [{ x: 0, y: 0, w: 0.5, h: 0.5 }, { x: 0.5, y: 0, w: 0.5, h: 0.5 }, { x: 0, y: 0.5, w: 0.5, h: 0.5 }, { x: 0.5, y: 0.5, w: 0.5, h: 0.5 }],
};
export const LAYOUT_IDS = Object.keys(LAYOUTS);

/** Marker colours are plain CSS names (shown on the ruler). */
export const MARKER_COLORS = ["orange", "gold", "limegreen", "deepskyblue", "violet", "tomato"] as const;
