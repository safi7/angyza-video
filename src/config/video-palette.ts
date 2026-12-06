/**
 * Colours people pick for their own videos (text, shapes, icons, background). Not brand colours: this is the only
 * file besides the brand tokens allowed to hold hex values (scripts/check-brand.mjs).
 */
export const VIDEO_SWATCHES = [
  "#FFFFFF", "#000000", "#F5F5F4", "#57534E", "#EF4444", "#F97316", "#F59E0B", "#FACC15",
  "#22C55E", "#14B8A6", "#06B6D4", "#3B82F6", "#6366F1", "#A855F7", "#EC4899", "#F43F5E",
] as const;

/** Default text colour (white) and outline / shadow (black). */
export const DEFAULT_LIGHT = "#FFFFFF";
export const DEFAULT_DARK = "#000000";
export const DEFAULT_BACKGROUND = "#000000";

/** Accent and highlight used by templates (users can change them after). */
export const TEMPLATE_ACCENT = "#F97316";
export const TEMPLATE_HIGHLIGHT = "#FACC15";
/** Green and blue screen key colours. */
export const KEY_GREEN = "#00FF00";
export const KEY_BLUE = "#0047FF";

/** Red, green and blue as the colour-grading tools draw them (curve lines for each channel). Not brand colours. */
export const CHANNEL_COLORS = { master: "#F5F2EE", r: "#FF5A5A", g: "#4CD07D", b: "#5A9BFF" } as const;
