/**
 * Fetches what each frame needs (decoded video frames, images, icons, fonts, LUTs) and hands a synchronous lookup
 * to the renderer. Used by the preview player and by export (with its own readers).
 */
import type { VideoSample } from "mediabunny";
import { AudioPreview } from "./audio/preview";
import { layersAt, type ClipLayer, type Layer } from "./evaluate";
import type { MediaRuntime } from "./media/runtime";
import { loadIcon } from "./render/draw2d";
import { Renderer, type Lookup, type LutData } from "./render/renderer";
import { getMedia, projectDuration } from "./timeline";
import type { Project, Us } from "./types";

async function ensureFont(family: string, bold: boolean, italic: boolean, text: string) {
  if (typeof document === "undefined" || !document.fonts) return;
  const spec = `${italic ? "italic " : ""}${bold ? 700 : 400} 32px "${family}"`;
  if (!document.fonts.check(spec, text || "A")) await document.fonts.load(spec, text || "A").catch(() => undefined);
}

export class FrameProvider {
  private frames = new Map<string, VideoSample | null>();
  private bitmaps = new Map<string, ImageBitmap>();
  private icons = new Map<string, HTMLImageElement>();
  private luts = new Map<string, LutData>();
  private runtime: MediaRuntime;
  private keyPrefix: string;
  /** Use light copies of big videos (preview only). */
  useProxies = false;
  readonly lookup: Lookup = {
    video: (id) => this.frames.get(id) ?? null,
    image: (id) => this.bitmaps.get(id) ?? null,
    icon: (name, color) => this.icons.get(`${name}|${color}`) ?? null,
    lut: (id) => this.luts.get(id) ?? null,
  };

  constructor(runtime: MediaRuntime, keyPrefix = "") {
    this.runtime = runtime;
    this.keyPrefix = keyPrefix;
  }

  /** Load everything the layers need. `sequential` = playback / export (decode forward). */
  async prepare(p: Project, layers: Layer[], sequential: boolean) {
    const clips: ClipLayer[] = [];
    // Compound clips: also everything inside them.
    const collect = (list: Layer[]) => {
      for (const l of list) {
        for (const c of l.kind === "clip" ? [l] : [l.a, l.b]) {
          clips.push(c);
          if (c.inner) collect(c.inner.layers);
        }
      }
    };
    collect(layers);
    const keep = new Set<string>();
    const keepClips = new Set<string>();
    const bg = p.settings.background;
    const jobs: Promise<void>[] = [];
    if (bg.kind === "image" && !this.bitmaps.has(bg.mediaId)) {
      const m = getMedia(p, bg.mediaId);
      if (m)
        jobs.push(
          this.runtime.bitmap(m).then((bmp) => {
            if (bmp) this.bitmaps.set(m.id, bmp);
          }),
        );
    }
    jobs.push(
      ...clips.map(async (l) => {
        const c = l.clip;
        if (c.type === "media") {
          const media = getMedia(p, c.mediaId);
          if (!media) return;
          if (c.lut && !this.luts.has(c.lut.id)) {
            const item = p.luts.find((x) => x.id === c.lut!.id);
            const data = item ? await this.runtime.lut(item) : null;
            if (data) this.luts.set(item!.id, data);
          }
          if (media.kind === "image") {
            if (!this.bitmaps.has(media.id)) {
              const bmp = await this.runtime.bitmap(media);
              if (bmp) this.bitmaps.set(media.id, bmp);
            }
            return;
          }
          if (media.kind !== "video") return;
          // While editing, a big video plays from its light copy (proxy) when there is one. Export never does.
          const src = (this.useProxies && p.media.find((m) => m.derived?.kind === "proxy" && m.derived.from === media.id)) || media;
          // The media id is part of the key: reverse points the same clip at a new file, and a reader
          // keyed by clip alone kept decoding the old one.
          let key = `${this.keyPrefix}${c.id}|${src.id}`;
          let reader = await this.runtime.reader(key, src);
          if (!reader && src !== media) {
            // The light copy is gone (cleared storage): play the original.
            key = `${this.keyPrefix}${c.id}|${media.id}`;
            reader = await this.runtime.reader(key, media);
          }
          keep.add(key);
          keepClips.add(c.id);
          const frame = reader ? await reader.frameAt(l.sourceTime / 1_000_000, sequential) : null;
          this.frames.set(c.id, frame);
        } else if (c.type === "text") {
          await ensureFont(c.style.font, c.style.bold || c.style.rich, c.style.italic || c.style.rich, c.text);
        } else if (c.type === "caption") {
          const s = l.track.captionStyle;
          if (s) await ensureFont(s.font, s.bold, false, c.text);
        } else if (c.type === "element") {
          if (c.element.kind === "icon") {
            const k = `${c.element.name}|${c.element.color}`;
            if (!this.icons.has(k)) {
              const img = await loadIcon(c.element.name, c.element.color);
              if (img) this.icons.set(k, img);
            }
          } else if (c.element.kind === "countdown") await ensureFont(c.element.font, true, false, "0123456789");
          else if (c.element.kind === "sticker") await ensureFont("Poppins", true, false, c.element.text);
        }
      }),
    );
    await Promise.all(jobs);
    // Readers for clips that left the screen are released (frees decoders).
    await this.runtime.releaseExcept(keep, this.keyPrefix);
    for (const id of [...this.frames.keys()]) if (!keepClips.has(id)) this.frames.delete(id);
  }

  forgetImage(mediaId: string) {
    this.bitmaps.delete(mediaId);
  }

  forgetLut(id: string) {
    this.luts.delete(id);
  }
}

export type PlayerEvents = {
  onTime(t: Us): void;
  onPlayingChange(playing: boolean): void;
  onRendered?(): void;
};

/** Preview player: renders on demand while paused, follows the audio clock while playing. */
export class Player {
  readonly frames: FrameProvider;
  readonly audio: AudioPreview;
  readonly renderer: Renderer;
  private events: PlayerEvents;
  private project: Project | null = null;
  private time: Us = 0;
  private playing = false;
  private raf = 0;
  private busy = false;
  private pending: { t: Us; sequential: boolean } | null = null;
  private endAt: Us = 0;
  /** Mute the project sound (while recording a voice over). */
  muted = false;

  constructor(renderer: Renderer, runtime: MediaRuntime, events: PlayerEvents) {
    this.renderer = renderer;
    this.events = events;
    this.frames = new FrameProvider(runtime, "preview:");
    this.audio = new AudioPreview(runtime);
  }

  get isPlaying() {
    return this.playing;
  }

  get currentTime() {
    return this.time;
  }

  /** New project version (after any edit): redraw the current frame. */
  setProject(p: Project) {
    this.project = p;
    if (!this.playing) this.requestRender(this.time, false);
  }

  /** Play big videos from their light copies (proxies) while editing. */
  setProxies(on: boolean) {
    if (this.frames.useProxies === on) return;
    this.frames.useProxies = on;
    this.refresh();
  }

  /** Re-render without changing time (e.g. after the canvas size changed). */
  refresh() {
    if (!this.playing) this.requestRender(this.time, false);
  }

  seek(t: Us) {
    this.time = Math.max(0, t);
    if (this.playing) {
      void this.startPlayback(this.time);
    } else this.requestRender(this.time, false);
    this.events.onTime(this.time);
  }

  private requestRender(t: Us, sequential: boolean) {
    this.pending = { t, sequential };
    if (!this.busy) void this.drain();
  }

  private async drain() {
    this.busy = true;
    try {
      while (this.pending && this.project) {
        const { t, sequential } = this.pending;
        this.pending = null;
        const p = this.project;
        const layers = layersAt(p, t);
        await this.frames.prepare(p, layers, sequential);
        this.renderer.render(p, layers, this.frames.lookup, t / 1_000_000);
        this.events.onRendered?.();
      }
    } catch (e) {
      console.error(e);
    } finally {
      this.busy = false;
    }
  }

  async play(range?: { from: Us; to: Us }) {
    if (!this.project) return;
    const duration = projectDuration(this.project);
    this.endAt = range?.to ?? duration;
    if (this.endAt <= 0) return;
    let from = range?.from ?? this.time;
    if (from >= this.endAt - 10_000) from = 0;
    this.playing = true;
    this.events.onPlayingChange(true);
    await this.startPlayback(from);
  }

  /** Play past the end of the project (for recording over silence), up to `until`. */
  async playThrough(until: Us) {
    if (!this.project) return;
    this.endAt = until;
    this.playing = true;
    this.events.onPlayingChange(true);
    await this.startPlayback(this.time);
  }

  private async startPlayback(from: Us) {
    if (!this.project) return;
    cancelAnimationFrame(this.raf);
    this.time = from;
    this.audio.setVolume(this.muted ? 0 : 1);
    await this.audio.start(this.project, from);
    const tick = () => {
      if (!this.playing) return;
      const t = this.audio.clock();
      if (t >= this.endAt) {
        this.pause();
        this.time = this.endAt;
        this.requestRender(this.time, false);
        this.events.onTime(this.time);
        return;
      }
      this.time = Math.max(from, t);
      this.events.onTime(this.time);
      // Drop frames instead of queueing when decoding can't keep up.
      if (!this.busy) this.requestRender(this.time, true);
      else this.pending = { t: this.time, sequential: true };
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  pause() {
    if (!this.playing) return;
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.audio.stop();
    this.events.onPlayingChange(false);
  }

  toggle() {
    if (this.playing) this.pause();
    else void this.play();
  }

  async dispose() {
    this.pause();
    await this.audio.dispose();
    this.renderer.dispose();
  }
}
