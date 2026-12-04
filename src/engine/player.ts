/**
 * Fetches what each frame needs (decoded video frames, images, icons) and hands a synchronous lookup to the
 * renderer. Used by the preview player and by export (with its own readers).
 */
import type { VideoSample } from "mediabunny";
import { AudioPreview } from "./audio/preview";
import { layersAt, type ClipLayer, type Layer } from "./evaluate";
import type { MediaRuntime } from "./media/runtime";
import { loadIcon } from "./render/draw2d";
import { Renderer, type Lookup } from "./render/renderer";
import { getMedia, projectDuration } from "./timeline";
import type { Project, Us } from "./types";

export class FrameProvider {
  private frames = new Map<string, VideoSample | null>();
  private bitmaps = new Map<string, ImageBitmap>();
  private icons = new Map<string, HTMLImageElement>();
  readonly lookup: Lookup = {
    video: (id) => this.frames.get(id) ?? null,
    image: (id) => this.bitmaps.get(id) ?? null,
    icon: (name, color) => this.icons.get(`${name}|${color}`) ?? null,
  };

  constructor(private runtime: MediaRuntime, private keyPrefix = "") {}

  /** Load everything the layers need. `sequential` = playback / export (decode forward). */
  async prepare(p: Project, layers: Layer[], sequential: boolean) {
    const clips: ClipLayer[] = [];
    for (const l of layers) {
      if (l.kind === "clip") clips.push(l);
      else clips.push(l.a, l.b);
    }
    // The blurred background reads the main-track clip, which is already in the list.
    const keep = new Set<string>();
    await Promise.all(
      clips.map(async (l) => {
        const c = l.clip;
        if (c.type === "media") {
          const media = getMedia(p, c.mediaId);
          if (!media) return;
          if (media.kind === "image") {
            if (!this.bitmaps.has(media.id)) {
              const bmp = await this.runtime.bitmap(media);
              if (bmp) this.bitmaps.set(media.id, bmp);
            }
            return;
          }
          if (media.kind !== "video") return;
          const key = this.keyPrefix + c.id;
          keep.add(key);
          const reader = await this.runtime.reader(key, media);
          const frame = reader ? await reader.frameAt(l.sourceTime / 1_000_000, sequential) : null;
          this.frames.set(c.id, frame);
        } else if (c.type === "text" && typeof document !== "undefined" && document.fonts) {
          const spec = `${c.style.italic ? "italic " : ""}${c.style.bold ? 700 : 400} 32px "${c.style.font}"`;
          if (!document.fonts.check(spec, c.text)) await document.fonts.load(spec, c.text).catch(() => undefined);
        } else if (c.type === "element" && c.element.kind === "icon") {
          const k = `${c.element.name}|${c.element.color}`;
          if (!this.icons.has(k)) {
            const img = await loadIcon(c.element.name, c.element.color);
            if (img) this.icons.set(k, img);
          }
        }
      }),
    );
    // Readers for clips that left the screen are released (frees decoders).
    await this.runtime.releaseExcept(keep, this.keyPrefix);
    for (const id of [...this.frames.keys()]) if (!keep.has(this.keyPrefix + id)) this.frames.delete(id);
  }

  forgetImage(mediaId: string) {
    this.bitmaps.delete(mediaId);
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
  private project: Project | null = null;
  private time: Us = 0;
  private playing = false;
  private raf = 0;
  private busy = false;
  private pending: { t: Us; sequential: boolean } | null = null;
  private endAt: Us = 0;
  private loopFrom: Us | null = null;

  constructor(
    readonly renderer: Renderer,
    private runtime: MediaRuntime,
    private events: PlayerEvents,
  ) {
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
        this.renderer.render(p, layers, this.frames.lookup);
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
    if (duration <= 0) return;
    this.endAt = range?.to ?? duration;
    this.loopFrom = null;
    let from = range?.from ?? this.time;
    if (from >= this.endAt - 10_000) from = 0;
    this.playing = true;
    this.events.onPlayingChange(true);
    await this.startPlayback(from);
  }

  private async startPlayback(from: Us) {
    if (!this.project) return;
    cancelAnimationFrame(this.raf);
    this.time = from;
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
