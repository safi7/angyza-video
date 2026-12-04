/** Canvas presets, platform shortcuts, filter recipes and defaults. Relative imports only. */
import type { Adjust, Animation, FilterId, TextStyle, Transform } from "./types.ts";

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
};

export type TextPreset = { id: string; style: Partial<TextStyle>; y: number };

export const TEXT_PRESETS: TextPreset[] = [
  { id: "title", style: { size: 128, bold: true, font: "Montserrat" }, y: 0.45 },
  { id: "subtitle", style: { size: 64, bold: false, font: "Inter" }, y: 0.58 },
  { id: "caption", style: { size: 56, bold: true, font: "Inter", box: true, shadow: false }, y: 0.82 },
  { id: "label", style: { size: 48, bold: true, font: "Poppins", align: "left", box: true, boxOpacity: 0.8, shadow: false }, y: 0.86 },
];
