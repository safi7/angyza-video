/**
 * Captions: SRT / VTT import and export, word timings, and line edits on a caption track.
 * Times in files are milliseconds; in the project they are µs (ms × 1000), so a file that is imported and exported
 * again gives the same timings. Pure, unit-tested. Relative imports only.
 */
import { captionStyle, DEFAULT_ANIMATION, DEFAULT_TRANSFORM } from "./presets.ts";
import type { CaptionClip, CaptionWord, Project, Track, Us } from "./types.ts";

/** `words` (optional) are timeline times; they become clip-local word timings on import. */
export type Cue = { start: Us; end: Us; text: string; words?: CaptionWord[] };

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

function stamp(us: Us, sep: "," | ".") {
  const ms = Math.max(0, Math.round(us / 1000));
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return `${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(ms % 1000, 3)}`;
}

/** "01:02:03,456", "02:03.456" or "2:03.4" → µs. NaN when it isn't a time. */
export function parseStamp(raw: string): Us {
  const m = raw.trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?$/);
  if (!m) return NaN;
  const h = Number(m[1] ?? 0);
  const min = Number(m[2]);
  const s = Number(m[3]);
  const ms = m[4] ? Number(m[4].padEnd(3, "0")) : 0;
  return ((h * 3600 + min * 60 + s) * 1000 + ms) * 1000;
}

const ARROW = /^\s*([\d:.,]+)\s*-->\s*([\d:.,]+)/;

/** Parse SRT or WebVTT text into cues (sorted, empty cues dropped, tags removed). */
export function parseSubtitles(text: string): Cue[] {
  const lines = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n");
  const cues: Cue[] = [];
  let i = 0;
  while (i < lines.length) {
    const m = lines[i]!.match(ARROW);
    if (!m) {
      // VTT NOTE / STYLE blocks are skipped up to the next blank line.
      if (/^(NOTE|STYLE|REGION)\b/.test(lines[i]!)) while (i < lines.length && lines[i]!.trim() !== "") i++;
      i++;
      continue;
    }
    const start = parseStamp(m[1]!);
    const end = parseStamp(m[2]!);
    i++;
    const body: string[] = [];
    while (i < lines.length && lines[i]!.trim() !== "" && !ARROW.test(lines[i]!)) body.push(lines[i++]!);
    const clean = body
      .join("\n")
      .replace(/<[^>]+>/g, "")
      .replace(/\{\\[^}]*\}/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&nbsp;/g, " ")
      .trim();
    if (Number.isFinite(start) && Number.isFinite(end) && end > start && clean) cues.push({ start, end, text: clean });
  }
  return cues.sort((a, b) => a.start - b.start);
}

export function toSrt(cues: Cue[]): string {
  return cues.map((c, i) => `${i + 1}\n${stamp(c.start, ",")} --> ${stamp(c.end, ",")}\n${c.text}\n`).join("\n");
}

export function toVtt(cues: Cue[]): string {
  return `WEBVTT\n\n${cues.map((c) => `${stamp(c.start, ".")} --> ${stamp(c.end, ".")}\n${c.text}\n`).join("\n")}`;
}

// Words -------------------------------------------------------------------------------------------

/** Word timings for a line: the stored ones, or spread over the line by word length. */
export function wordsOf(c: Pick<CaptionClip, "text" | "words" | "duration">): CaptionWord[] {
  if (c.words?.length) return c.words;
  const parts = c.text.split(/\s+/).filter(Boolean);
  if (!parts.length) return [];
  const weights = parts.map((w) => w.length + 1);
  const total = weights.reduce((a, b) => a + b, 0);
  let t = 0;
  return parts.map((text, i) => {
    const d = (c.duration * weights[i]!) / total;
    const w = { start: Math.round(t), end: Math.round(t + d), text };
    t += d;
    return w;
  });
}

/** Index of the word spoken at clip-local time (-1 before the first word). */
export function activeWord(words: CaptionWord[], local: Us) {
  for (let i = words.length - 1; i >= 0; i--) if (local >= words[i]!.start) return i;
  return -1;
}

// Track and line edits ----------------------------------------------------------------------------

function uid(prefix: string) {
  const rnd = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().replace(/-/g, "").slice(0, 12) : Math.random().toString(36).slice(2, 14);
  return `${prefix}${rnd}`;
}

export function captionTracks(p: Project) {
  return p.tracks.filter((t) => t.kind === "caption");
}

/** The first caption track, made (at the top of the timeline) when there is none. */
export function ensureCaptionTrack(p: Project): Track {
  const existing = captionTracks(p)[0];
  if (existing) return existing;
  const track: Track = { id: uid("t_"), kind: "caption", muted: false, hidden: false, solo: false, locked: false, captionStyle: captionStyle("classic") };
  p.tracks.unshift(track);
  return track;
}

export function newCaptionClip(trackId: string, start: Us, end: Us, text: string): CaptionClip {
  return {
    id: uid("c_"),
    type: "caption",
    trackId,
    start,
    duration: Math.max(100_000, end - start),
    transform: { ...DEFAULT_TRANSFORM },
    animation: { ...DEFAULT_ANIMATION },
    transitionIn: null,
    keyframes: {},
    effects: [],
    mask: null,
    blend: "normal",
    groupId: null,
    text,
    words: null,
  };
}

/** Lines of a caption track, in time order. */
export function captionLines(p: Project, trackId: string): CaptionClip[] {
  return p.clips.filter((c): c is CaptionClip => c.type === "caption" && c.trackId === trackId).sort((a, b) => a.start - b.start);
}

export function cuesOf(p: Project, trackId?: string): Cue[] {
  const track = trackId ?? captionTracks(p)[0]?.id;
  if (!track) return [];
  return captionLines(p, track).map((c) => ({ start: c.start, end: c.start + c.duration, text: c.text }));
}

/** Replace (or fill) a caption track with cues. Overlapping cues are trimmed so lines never overlap. */
export function importCues(p: Project, cues: Cue[], replace = true): Track {
  const track = ensureCaptionTrack(p);
  if (replace) p.clips = p.clips.filter((c) => c.trackId !== track.id);
  const sorted = [...cues].sort((a, b) => a.start - b.start);
  for (let i = 0; i < sorted.length; i++) {
    const c = sorted[i]!;
    const next = sorted[i + 1];
    const end = next ? Math.min(c.end, next.start) : c.end;
    if (end - c.start < 50_000) continue;
    const clip = newCaptionClip(track.id, c.start, end, c.text);
    if (c.words?.length) clip.words = c.words.map((w) => ({ text: w.text, start: Math.max(0, w.start - c.start), end: Math.max(0, Math.min(end, w.end) - c.start) }));
    p.clips.push(clip);
  }
  return track;
}

/** Ends of sentences in Latin, Arabic-script (Pashto, Dari) and other scripts. */
const SENTENCE_END = /[.!?؟۔。！？]["')\]]*$/;

/**
 * Group recognised words (timeline times) into caption lines: a new line after a sentence ends, after a pause, or
 * when the line would get too long to read. Each line keeps its word timings for word-by-word highlighting.
 */
export function wordsToCues(words: CaptionWord[], opts: { maxChars?: number; maxDuration?: Us; pause?: Us } = {}): Cue[] {
  const maxChars = opts.maxChars ?? 42;
  const maxDuration = opts.maxDuration ?? 5_000_000;
  const pause = opts.pause ?? 700_000;
  const cues: Cue[] = [];
  let line: CaptionWord[] = [];
  const flush = () => {
    if (!line.length) return;
    const text = line.map((w) => w.text).join(" ").replace(/\s+([,.!?;:،؟])/g, "$1");
    cues.push({ start: line[0]!.start, end: line[line.length - 1]!.end, text, words: line });
    line = [];
  };
  const list = words.map((w) => ({ start: w.start, end: Math.max(w.end, w.start + 50_000), text: w.text.trim() })).filter((w) => w.text);
  for (let i = 0; i < list.length; i++) {
    const w = list[i]!;
    const prev = line[line.length - 1];
    if (prev) {
      const chars = line.reduce((n, x) => n + x.text.length + 1, 0) + w.text.length;
      let tooLong = chars > maxChars || w.end - line[0]!.start > maxDuration;
      if (tooLong && w.end - line[0]!.start <= maxDuration + 1_000_000) {
        // Don't leave one or two words of a sentence alone on the next line: let this line run a little long.
        let extra = chars;
        for (let k = i; k < Math.min(list.length, i + 2); k++) {
          if (k > i) extra += list[k]!.text.length + 1;
          if (SENTENCE_END.test(list[k]!.text)) {
            if (extra <= maxChars + 14) tooLong = false;
            break;
          }
        }
      }
      if (w.start - prev.end > pause || tooLong || (SENTENCE_END.test(prev.text) && line.length >= 2)) flush();
    }
    line.push(w);
  }
  flush();
  // Hold each line a little after its last word (up to 0.4 s), never into the next line.
  for (let i = 0; i < cues.length; i++) {
    const next = cues[i + 1];
    cues[i]!.end = Math.min(cues[i]!.end + 400_000, next ? next.start : Infinity);
  }
  return cues;
}

/** Add a line at `t` on the first caption track, in the free space there (up to 2 s). */
export function addCaptionLine(p: Project, t: Us, text: string): CaptionClip | null {
  const track = ensureCaptionTrack(p);
  const lines = captionLines(p, track.id);
  if (lines.some((l) => t >= l.start && t < l.start + l.duration)) return null;
  const next = lines.find((l) => l.start > t);
  const end = Math.min(t + 2_000_000, next ? next.start : Infinity);
  if (end - t < 100_000) return null;
  const clip = newCaptionClip(track.id, t, end, text);
  p.clips.push(clip);
  return clip;
}

/** Split a line at `t` (timeline time); the words after the middle go to the new line. */
export function splitCaption(p: Project, id: string, t: Us): CaptionClip | null {
  const c = p.clips.find((x): x is CaptionClip => x.id === id && x.type === "caption");
  if (!c || t <= c.start + 50_000 || t >= c.start + c.duration - 50_000) return null;
  const words = wordsOf(c);
  const local = t - c.start;
  let cut = words.findIndex((w) => w.start >= local);
  if (cut <= 0) cut = Math.max(1, Math.ceil(words.length / 2));
  const leftText = words.slice(0, cut).map((w) => w.text).join(" ") || c.text;
  const rightText = words.slice(cut).map((w) => w.text).join(" ");
  const right = newCaptionClip(c.trackId, t, c.start + c.duration, rightText);
  if (c.words?.length) right.words = c.words.slice(cut).map((w) => ({ ...w, start: Math.max(0, w.start - local), end: Math.max(0, w.end - local) }));
  c.words = c.words?.length ? c.words.slice(0, cut) : null;
  c.text = leftText;
  c.duration = local;
  p.clips.push(right);
  return right;
}

/** Merge a line with the next one on its track. */
export function mergeCaptionWithNext(p: Project, id: string): boolean {
  const c = p.clips.find((x): x is CaptionClip => x.id === id && x.type === "caption");
  if (!c) return false;
  const next = captionLines(p, c.trackId).find((l) => l.start >= c.start + c.duration - 1);
  if (!next) return false;
  const offset = next.start - c.start;
  const words = c.words?.length && next.words?.length ? [...c.words, ...next.words.map((w) => ({ ...w, start: w.start + offset, end: w.end + offset }))] : null;
  c.text = `${c.text} ${next.text}`.trim();
  c.duration = next.start + next.duration - c.start;
  c.words = words;
  p.clips = p.clips.filter((x) => x.id !== next.id);
  return true;
}
