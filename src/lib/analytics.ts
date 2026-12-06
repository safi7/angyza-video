/**
 * AngCut analytics. Events go to the shared GTM dataLayer (GA4 property "Angyza"); GTM forwards every `video_*`
 * event. Only allowlisted parameters with short values pass; file names, text, URLs and personal data never do.
 * Docs: docs/PRD.md section 8 and angyza docs/analytics.md.
 */

export type VideoEvent =
  | "video_page_cta"
  | "video_editor_opened"
  | "video_project_created"
  | "video_project_opened"
  | "video_project_action"
  | "video_project_saved"
  | "video_library_opened"
  | "video_library_item_added"
  | "video_stock_added"
  | "video_project_file"
  | "video_media_imported"
  | "video_media_import_failed"
  | "video_edit"
  | "video_tool_used"
  | "video_transition_added"
  | "video_effect_added"
  | "video_text_added"
  | "video_element_added"
  | "video_aspect_changed"
  | "video_keyframe_added"
  | "video_captions"
  | "video_recording"
  | "video_smart_tool"
  | "video_model_download"
  | "video_template_used"
  | "video_panel_opened"
  | "video_export_started"
  | "video_export_completed"
  | "video_export_failed"
  | "video_export_cancelled"
  | "video_audio_extracted"
  | "video_shortcuts_opened"
  | "video_error"
  | "video_web_vital"
  | "video_editor_ready"
  | "tool_open";

export type VideoParams = Partial<{
  page: string;
  placement: string;
  entry: string;
  tool: string;
  authenticated: boolean;
  ratio: string;
  resolution: number;
  fps: number;
  source: string;
  storage: string;
  kind: string;
  count: number;
  duration_bucket: string;
  format: string;
  reason: string;
  action: string;
  transition: string;
  effect: string;
  preset: string;
  panel: string;
  engine: string;
  speed_ratio_bucket: string;
  size_bucket: string;
  code: string;
  area: string;
  platform: string;
  property: string;
  method: string;
  language: string;
  status: string;
  template: string;
  model: string;
  count_bucket: string;
  /** Web vital name (LCP, INP, CLS, FCP, TTFB) or "ready" for the editor. */
  metric: string;
  /** Milliseconds (CLS: score x 1000), rounded. A number, so GA4 / BigQuery can take percentiles. */
  metric_value: number;
  rating: string;
  device: string;
  /** Exported seconds per second of work, 2 decimals. */
  speed_ratio: number;
  /** First event of its kind since the page loaded (for "opens that import", "imports that export"). */
  first: boolean;
}>;

const ALLOWED = new Set([
  "page", "placement", "entry", "tool", "authenticated", "ratio", "resolution", "fps", "source", "storage", "kind", "count",
  "duration_bucket", "format", "reason", "action", "transition", "effect", "preset", "panel", "engine", "speed_ratio_bucket",
  "size_bucket", "code", "area", "platform", "property", "method", "language", "status", "template", "model", "count_bucket",
  "metric", "metric_value", "rating", "device", "speed_ratio", "first",
]);

const firsts = new Set<string>();
/** True the first time it's called with `key` since the page loaded. */
export function firstTime(key: string) {
  if (firsts.has(key)) return false;
  firsts.add(key);
  return true;
}

/** "mobile" for touch-first small screens, else "desktop" (for P75 by device). */
export function deviceClass() {
  if (typeof window === "undefined") return "desktop";
  return window.matchMedia?.("(pointer: coarse)").matches && window.innerWidth < 1024 ? "mobile" : "desktop";
}

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

const MAX_PER_MINUTE = 60;
let windowStart = 0;
let sent = 0;

export function trackVideo(name: VideoEvent, params: VideoParams = {}) {
  if (typeof window === "undefined") return;
  const now = Date.now();
  if (now - windowStart > 60_000) {
    windowStart = now;
    sent = 0;
  }
  if (++sent > MAX_PER_MINUTE) return;
  const safe: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (!ALLOWED.has(key) || value == null) continue;
    if (typeof value === "string") {
      // Ratios like "1.91:1" are allowed; paths, URLs and file names are not.
      if (value.length > 40 || value.includes("/") || /\.[a-z]{2,4}$/i.test(value) || value.includes("@")) continue;
      safe[key] = value;
    } else if (typeof value === "number" && Number.isFinite(value)) safe[key] = value;
    else if (typeof value === "boolean") safe[key] = value;
  }
  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push({ event: name, ...safe });
}

/** Debounced counter for chatty actions (trim, move): one event per action name per 2 seconds. */
const lastEdit = new Map<string, number>();
export function trackEdit(action: string) {
  const now = Date.now();
  if (now - (lastEdit.get(action) ?? 0) < 2000) return;
  lastEdit.set(action, now);
  trackVideo("video_edit", { action });
}

export function durationBucket(us: number) {
  const s = us / 1_000_000;
  if (s < 15) return "0-15s";
  if (s < 60) return "15-60s";
  if (s < 300) return "1-5m";
  if (s < 1200) return "5-20m";
  return "20m+";
}

export function sizeBucket(bytes: number) {
  const mb = bytes / 1024 / 1024;
  if (mb < 5) return "0-5mb";
  if (mb < 25) return "5-25mb";
  if (mb < 100) return "25-100mb";
  if (mb < 500) return "100-500mb";
  return "500mb+";
}

export function speedBucket(ratio: number) {
  if (ratio < 0.5) return "<0.5x";
  if (ratio < 1) return "0.5-1x";
  if (ratio < 2) return "1-2x";
  return "2x+";
}

export function countBucket(n: number) {
  if (n === 0) return "0";
  if (n === 1) return "1";
  if (n <= 5) return "2-5";
  if (n <= 20) return "6-20";
  return "20+";
}
