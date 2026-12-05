/**
 * Templates: ready-made groups of text, shapes and elements with animation, placed at a time on the timeline.
 * Words come from the editor's translations; colours from the video palette (passed in). Pure. Relative imports only.
 */
import { ensureCaptionTrack } from "./captions.ts";
import { captionStyle } from "./presets.ts";
import { addTrack, clipEnd, groupClips, makeSlideshow, newElementClip, newShapeClip, newTextClip, SECOND } from "./timeline.ts";
import type { Clip, Project, TextStyle, Us } from "./types.ts";

export const TEMPLATE_IDS = ["intro", "outro", "title-card", "lower-third", "quote", "product-promo", "slideshow", "podcast-clip"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

/** Suggested canvas for each template (it still works on any size). */
export const TEMPLATE_RATIO: Record<TemplateId, string> = {
  intro: "16:9",
  outro: "16:9",
  "title-card": "16:9",
  "lower-third": "16:9",
  quote: "1:1",
  "product-promo": "9:16",
  slideshow: "16:9",
  "podcast-clip": "9:16",
};

/** Default length (µs). */
export const TEMPLATE_LENGTH: Record<TemplateId, Us> = {
  intro: 4 * SECOND,
  outro: 6 * SECOND,
  "title-card": 4 * SECOND,
  "lower-third": 5 * SECOND,
  quote: 6 * SECOND,
  "product-promo": 8 * SECOND,
  slideshow: 4 * SECOND,
  "podcast-clip": 15 * SECOND,
};

export type TemplateWords = { title: string; subtitle: string; extra: string; button: string };
export type TemplateColors = { accent: string; dark: string; light: string; highlight: string };

/**
 * Add a template at `at`. Each piece goes on its own overlay track (top-most first) and the pieces are grouped.
 * Returns the new clip ids.
 */
export function applyTemplate(p: Project, id: TemplateId, at: Us, words: TemplateWords, colors: TemplateColors): string[] {
  const len = TEMPLATE_LENGTH[id];
  const clips: Clip[] = [];
  const text = (t: string, style: Partial<TextStyle>, y: number, start = 0, dur = len - start) => {
    const c = newTextClip("", at + start, t, { color: colors.light, outlineColor: colors.dark, shadowColor: colors.dark, boxColor: colors.dark, ...style }, y);
    c.duration = dur;
    clips.push(c);
    return c;
  };
  const shape = (kind: Parameters<typeof newShapeClip>[2], fill: string, w: number, h: number, x: number, y: number, start = 0, dur = len - start) => {
    const c = newShapeClip("", at + start, kind, fill);
    c.width = w;
    c.height = h;
    c.transform.x = x;
    c.transform.y = y;
    c.duration = dur;
    clips.push(c);
    return c;
  };

  switch (id) {
    case "intro": {
      const bg = shape("rect", colors.dark, 1, 1, 0.5, 0.5);
      bg.animation = { ...bg.animation, out: "fade", outDuration: 500_000 };
      const bar = shape("rounded", colors.accent, 0.18, 0.012, 0.5, 0.6, 300_000);
      bar.animation = { ...bar.animation, in: "zoom-in", inDuration: 500_000, out: "fade" };
      const t = text(words.title, { size: 140, font: "Montserrat", bold: true }, 0.46, 200_000);
      t.animation = { ...t.animation, in: "pop", inDuration: 600_000, out: "fade" };
      const s = text(words.subtitle, { size: 56, bold: false, font: "Inter" }, 0.68, 600_000);
      s.textAnim = { ...s.textAnim, in: "words", inDuration: 800_000 };
      s.animation = { ...s.animation, out: "fade" };
      break;
    }
    case "outro": {
      const bg = shape("rect", colors.dark, 1, 1, 0.5, 0.5);
      bg.animation = { ...bg.animation, in: "fade", inDuration: 500_000 };
      const t = text(words.title, { size: 110, font: "Montserrat" }, 0.38, 300_000);
      t.animation = { ...t.animation, in: "slide-up", inDuration: 600_000 };
      const sticker = newElementClip("", at + 900_000, { kind: "sticker", id: "subscribe", color: colors.accent, text: words.button });
      sticker.size = 0.3;
      sticker.transform.y = 0.62;
      sticker.duration = len - 900_000;
      sticker.animation = { ...sticker.animation, in: "pop", inDuration: 500_000, loop: "pulse" };
      clips.push(sticker);
      text(words.subtitle, { size: 44, bold: false }, 0.82, 1_200_000).animation.in = "fade";
      break;
    }
    case "title-card": {
      const t = text(words.title, { size: 120, font: "Playfair Display", bold: true }, 0.46);
      t.textAnim = { ...t.textAnim, in: "typewriter", inDuration: 1_200_000, out: "letters", outDuration: 500_000 };
      const line = shape("line", colors.accent, 0.3, 0.008, 0.5, 0.57, 900_000);
      line.animation = { ...line.animation, in: "zoom-in", inDuration: 400_000, out: "fade" };
      break;
    }
    case "lower-third": {
      const bar = shape("rounded", colors.accent, 0.42, 0.13, 0.27, 0.83);
      bar.animation = { ...bar.animation, in: "slide-right", inDuration: 450_000, out: "slide-left", outDuration: 400_000 };
      const name = text(words.title, { size: 58, align: "left", font: "Poppins", shadow: false }, 0.81, 200_000);
      name.transform.x = 0.26;
      name.animation = { ...name.animation, in: "slide-right", inDuration: 450_000, out: "fade" };
      const role = text(words.subtitle, { size: 36, align: "left", bold: false, shadow: false }, 0.865, 350_000);
      role.transform.x = 0.24;
      role.animation = { ...role.animation, in: "fade", inDuration: 400_000, out: "fade" };
      break;
    }
    case "quote": {
      shape("rect", colors.dark, 1, 1, 0.5, 0.5);
      const mark = newElementClip("", at, { kind: "icon", name: "Quote", color: colors.accent });
      mark.size = 0.16;
      mark.transform.y = 0.24;
      mark.duration = len;
      mark.animation = { ...mark.animation, in: "pop", inDuration: 500_000 };
      clips.push(mark);
      const q = text(words.title, { size: 72, font: "Playfair Display", italic: true, bold: false, shadow: false, lineHeight: 1.3 }, 0.5, 300_000);
      q.textAnim = { ...q.textAnim, in: "words", inDuration: 1_500_000 };
      const who = text(words.subtitle, { size: 40, font: "Inter", bold: true, color: colors.accent, shadow: false }, 0.76, 1_600_000);
      who.animation = { ...who.animation, in: "fade", inDuration: 500_000 };
      break;
    }
    case "product-promo": {
      const badge = newElementClip("", at, { kind: "sticker", id: "burst", color: colors.accent, text: words.extra });
      badge.size = 0.16;
      badge.transform.x = 0.78;
      badge.transform.y = 0.14;
      badge.duration = len;
      badge.animation = { ...badge.animation, in: "spin", inDuration: 600_000, loop: "heartbeat" };
      clips.push(badge);
      const t = text(words.title, { size: 110, font: "Anton", bold: false }, 0.68, 300_000);
      t.animation = { ...t.animation, in: "slide-up", inDuration: 500_000 };
      const price = text(words.subtitle, { size: 64, box: true, boxColor: colors.accent, boxOpacity: 1, shadow: false }, 0.78, 700_000);
      price.animation = { ...price.animation, in: "pop", inDuration: 400_000 };
      const cta = shape("rounded", colors.light, 0.55, 0.06, 0.5, 0.9, 1_100_000);
      cta.animation = { ...cta.animation, in: "zoom-in", inDuration: 400_000, loop: "pulse" };
      const label = text(words.button, { size: 46, color: colors.dark, shadow: false }, 0.9, 1_100_000);
      label.animation = { ...label.animation, in: "zoom-in", inDuration: 400_000, loop: "pulse" };
      break;
    }
    case "slideshow": {
      makeSlideshow(p);
      const t = text(words.title, { size: 120, font: "Montserrat" }, 0.46);
      t.animation = { ...t.animation, in: "fade", inDuration: 600_000, out: "fade", outDuration: 600_000 };
      const s = text(words.subtitle, { size: 54, bold: false }, 0.58, 400_000);
      s.animation = { ...s.animation, in: "fade", inDuration: 600_000, out: "fade", outDuration: 600_000 };
      break;
    }
    case "podcast-clip": {
      const head = text(words.title, { size: 60, box: true, boxColor: colors.dark, boxOpacity: 0.85, shadow: false }, 0.1);
      head.animation = { ...head.animation, in: "slide-down", inDuration: 400_000 };
      const sub = text(words.subtitle, { size: 38, bold: false, shadow: false, color: colors.highlight }, 0.155, 200_000);
      sub.animation = { ...sub.animation, in: "fade" };
      const bar = newElementClip("", at, { kind: "progress", color: colors.accent, back: colors.dark, style: "bar" });
      bar.duration = len;
      clips.push(bar);
      const track = ensureCaptionTrack(p);
      track.captionStyle = captionStyle("karaoke");
      break;
    }
  }

  // Each piece gets a fresh overlay track above the ones before it, so the first piece (a backdrop) stays at the bottom.
  const created: string[] = [];
  for (const c of clips) {
    const t = addTrack(p, "visual");
    c.trackId = t.id;
    created.push(c.id);
  }
  p.clips.push(...clips);
  groupClips(p, created);
  return created;
}

/** End of a template placed at `at` (for the playhead after inserting). */
export function templateEnd(at: Us, id: TemplateId) {
  return at + TEMPLATE_LENGTH[id];
}

/** Clips of a project that a template made, ending last. */
export function lastEnd(clips: Clip[]) {
  return clips.reduce((e, c) => Math.max(e, clipEnd(c)), 0);
}
