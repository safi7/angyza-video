/**
 * Content types for the public pages of AngCut (video.angyza.com).
 * Page copy lives in src/content/*.ts as data; one component renders each page type.
 * Validated by scripts/check-content.mjs (lengths, unique titles, banned words, related slugs).
 * Use relative imports only in this folder: Node scripts import it directly.
 */

export const LOCALES = ["en", "ps", "fa"] as const;
export type Locale = (typeof LOCALES)[number];

/** Editor task modes (`/editor?tool=<id>`). Each task page opens one. */
export const TASK_TOOLS = [
  "edit", // full editor, no task card
  "trim",
  "cut",
  "merge",
  "crop",
  "resize",
  "rotate",
  "to-gif",
  "to-mp3",
  "mute",
  "compress",
  "convert",
  "add-text",
  "add-music",
  "speed",
  // Phase 2
  "tiktok",
  "reels",
  "shorts",
  "reverse",
  "loop",
  "add-subtitles",
  "add-logo",
  "filters",
  "blur",
  "green-screen",
  "split-screen",
  "pip",
  "slideshow",
  "screen-recorder",
  "webcam-recorder",
  "voice-over",
  "transitions",
  "keyframes",
  "templates",
  // Phase 4
  "stabilize",
  "motion-track",
  "text-to-speech",
  "free-music",
  "sound-effects",
] as const;
export type TaskTool = (typeof TASK_TOOLS)[number];

/** lucide-react icon names allowed on public pages (mapped in src/components/marketing/icons.tsx). */
export const PAGE_ICONS = [
  "clapperboard", "scissors", "split", "combine", "crop", "ratio", "rotate-cw", "flip-horizontal", "image",
  "music", "volume-x", "file-down", "repeat", "type", "gauge", "film", "layers", "sparkles", "wand", "shield",
  "zap", "smartphone", "monitor", "globe", "languages", "download", "upload", "timer", "palette", "sliders",
  "audio-lines", "file-video", "gift", "lock", "heart", "infinity",
  // Phase 2
  "captions", "rewind", "stamp", "droplets", "picture-in-picture", "columns", "mic", "camera", "screen-share", "blend",
  "spline", "layout-template", "images", "eraser", "subtitles", "keyboard",
  // Phase 4
  "vibrate", "crosshair", "volume", "move", "bell",
] as const;
export type PageIcon = (typeof PAGE_ICONS)[number];

export type Faq = { q: string; a: string };
export type Step = { title: string; body: string };
export type Feature = { icon: PageIcon; title: string; body: string };

export type TaskCopy = {
  /** Short label for menus and related-tool cards, 2-4 words: "Trim video". */
  navTitle: string;
  /** SEO title without the " | AngCut" suffix. Total with suffix at most 60 characters. */
  title: string;
  /** Meta description, 110-165 characters, unique. */
  description: string;
  /** Small line above the h1. */
  eyebrow: string;
  h1: string;
  /** 1-2 sentences under the h1. */
  intro: string;
  /** Primary button label: opens the editor in this task mode. */
  cta: string;
  /** Exactly 3 steps. */
  steps: [Step, Step, Step];
  /** 3-6 features specific to this task. */
  features: Feature[];
  /** 3-5 practical tips. */
  tips: string[];
  /** 5-8 FAQs, specific to this task (not copied between pages). */
  faqs: Faq[];
  /**
   * Optional longer guide under the features: 2-4 sections, each an h2 and 1-3 paragraphs. For pages where a
   * searcher wants to understand the task (when to use it, what works best), not only the steps.
   */
  guide?: { title: string; paragraphs: string[] }[];
};

export type TaskPage = {
  /** URL segment, same in every locale: /trim-video, /ps/trim-video, /fa/trim-video. */
  slug: string;
  tool: TaskTool;
  icon: PageIcon;
  /** ISO date the copy last changed (sitemap lastModified). */
  updated: string;
  /** 3-6 other task page slugs shown as "Related tools". */
  related: string[];
  copy: Record<Locale, TaskCopy>;
};

export type HomeCopy = {
  title: string; // absolute title, at most 60 characters
  description: string; // 110-165
  eyebrow: string;
  h1: string;
  intro: string;
  cta: string;
  secondaryCta: string; // "See all tools" -> #tools
  /** 3 short badges under the hero: "Free", "No watermark", "Files stay on your device". */
  badges: [string, string, string];
  featuresTitle: string;
  featuresIntro: string;
  /** 6-12 features of the whole editor. */
  features: Feature[];
  toolsTitle: string;
  toolsIntro: string;
  stepsTitle: string;
  steps: [Step, Step, Step];
  platformsTitle: string;
  platformsIntro: string;
  privacyTitle: string;
  privacyBody: string;
  privacyPoints: string[]; // 3-5
  faqTitle: string;
  faqs: Faq[]; // 6-10
  ctaTitle: string;
  ctaBody: string;
};
