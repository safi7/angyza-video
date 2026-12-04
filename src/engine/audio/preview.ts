/**
 * Plays the project's sound in sync with the preview. Each audible clip streams decoded buffers from its file and
 * schedules them on one AudioContext, which is also the playback clock.
 */
import { clipEnd, getMedia } from "../timeline";
import type { MediaClip, Project, Us } from "../types";
import type { MediaRuntime } from "../media/runtime";
import { audibleClips, gainAt } from "./envelope";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class AudioPreview {
  readonly ctx: AudioContext;
  private master: GainNode;
  private startCtx = 0;
  private startT: Us = 0;
  private session = 0;
  private nodes = new Set<AudioScheduledSourceNode>();
  private gains = new Set<GainNode>();

  constructor(private runtime: MediaRuntime) {
    this.ctx = new AudioContext({ latencyHint: "interactive" });
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
  }

  /** Current timeline time while playing. */
  clock(): Us {
    return this.startT + (this.ctx.currentTime - this.startCtx) * 1_000_000;
  }

  async start(p: Project, t: Us) {
    this.stop();
    if (this.ctx.state !== "running") await this.ctx.resume().catch(() => undefined);
    const session = ++this.session;
    this.startT = t;
    this.startCtx = this.ctx.currentTime + 0.05;
    for (const clip of audibleClips(p)) {
      if (clipEnd(clip) <= t) continue;
      void this.playClip(p, clip, session);
    }
  }

  private async playClip(p: Project, clip: MediaClip, session: number) {
    const media = getMedia(p, clip.mediaId);
    if (!media) return;
    const sink = await this.runtime.audioSink(media);
    if (!sink || session !== this.session) return;
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.connect(this.master);
    this.gains.add(gain);
    const toCtx = (tt: Us) => this.startCtx + (tt - this.startT) / 1_000_000;
    // Gain envelope: sample it every 50 ms over the clip (cheap and exact enough for fades).
    const from = Math.max(clip.start, this.startT);
    const end = clipEnd(clip);
    gain.gain.setValueAtTime(gainAt(clip, from), Math.max(ctx.currentTime, toCtx(from)));
    for (let tt = from + 50_000; tt <= end; tt += 50_000) gain.gain.linearRampToValueAtTime(gainAt(clip, tt), toCtx(tt));
    const playFrom = from;
    const srcStart = clip.in + (playFrom - clip.start) * clip.speed;
    const srcEnd = clip.in + clip.duration * clip.speed;
    try {
      for await (const { buffer, timestamp } of sink.buffers(srcStart / 1_000_000, srcEnd / 1_000_000)) {
        if (session !== this.session) break;
        const timelineT = clip.start + (timestamp * 1_000_000 - clip.in) / clip.speed;
        const when = toCtx(timelineT);
        const node = ctx.createBufferSource();
        node.buffer = buffer;
        node.playbackRate.value = clip.speed;
        node.connect(gain);
        const stopAt = toCtx(end);
        const now = ctx.currentTime;
        if (when < now) {
          const offset = (now - when) * clip.speed;
          if (offset >= buffer.duration) continue;
          node.start(now, offset);
        } else node.start(when);
        node.stop(stopAt);
        this.nodes.add(node);
        node.onended = () => this.nodes.delete(node);
        // Don't decode too far ahead.
        while (session === this.session && when - ctx.currentTime > 1.5) await sleep(100);
      }
    } catch {
      /* file gone or decode error: stay silent for this clip */
    }
  }

  stop() {
    this.session++;
    for (const n of this.nodes) {
      try {
        n.stop();
      } catch {
        /* not started */
      }
      n.disconnect();
    }
    this.nodes.clear();
    for (const g of this.gains) g.disconnect();
    this.gains.clear();
  }

  setVolume(v: number) {
    this.master.gain.value = v;
  }

  async dispose() {
    this.stop();
    await this.ctx.close().catch(() => undefined);
  }
}
