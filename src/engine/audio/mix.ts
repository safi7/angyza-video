/**
 * Offline mix for export: pulls decoded audio from every audible clip, resamples for speed, applies the gain
 * envelope and sums into stereo blocks. Streams, so long projects don't fill memory.
 */
import type { AudioBufferSink, WrappedAudioBuffer } from "mediabunny";
import { clipEnd, getMedia } from "../timeline";
import type { MediaClip, Project, Us } from "../types";
import type { MediaRuntime } from "../media/runtime";
import { audibleClips, gainAt } from "./envelope";

/** Reads one clip's source audio sequentially as stereo at the output rate × clip speed. */
class ClipStream {
  private iter: AsyncGenerator<WrappedAudioBuffer, void, unknown> | null = null;
  private buf: AudioBuffer | null = null;
  private bufStart = 0; // seconds (source time)
  private done = false;

  constructor(private sink: AudioBufferSink, private clip: MediaClip) {}

  /** Source sample at source time `s` (seconds), linear interpolation. Times must not go backwards much. */
  private async ensure(s: number) {
    while (!this.done && (!this.buf || s >= this.bufStart + this.buf.duration)) {
      if (!this.iter) {
        const srcEnd = (this.clip.in + this.clip.duration * this.clip.speed) / 1_000_000;
        this.iter = this.sink.buffers(Math.max(0, s - 0.05), srcEnd + 0.1);
      }
      const r = await this.iter.next();
      if (r.done) {
        this.done = true;
        this.buf = null;
        break;
      }
      this.buf = r.value.buffer;
      this.bufStart = r.value.timestamp;
    }
  }

  /** Add this clip into out[0], out[1] for timeline times t0 + i/rate. */
  async mixInto(out: [Float32Array, Float32Array], t0: Us, rate: number) {
    const n = out[0].length;
    const c = this.clip;
    const end = clipEnd(c);
    for (let i = 0; i < n; i++) {
      const t = t0 + (i * 1_000_000) / rate;
      if (t < c.start || t >= end) continue;
      const s = (c.in + (t - c.start) * c.speed) / 1_000_000;
      if (!this.buf || s < this.bufStart || s >= this.bufStart + this.buf.duration) {
        await this.ensure(s);
        if (!this.buf) return;
        if (s < this.bufStart) continue;
      }
      const b = this.buf;
      const pos = (s - this.bufStart) * b.sampleRate;
      const i0 = Math.floor(pos);
      const f = pos - i0;
      const g = gainAt(c, t);
      const l = b.getChannelData(0);
      const r = b.numberOfChannels > 1 ? b.getChannelData(1) : l;
      const i1 = Math.min(i0 + 1, l.length - 1);
      out[0][i] += (l[i0]! * (1 - f) + l[i1]! * f) * g;
      out[1][i] += (r[i0]! * (1 - f) + r[i1]! * f) * g;
    }
  }

  async close() {
    await this.iter?.return(undefined).catch(() => undefined);
  }
}

export class OfflineMixer {
  private streams: { clip: MediaClip; stream: ClipStream | null }[] = [];

  constructor(private runtime: MediaRuntime, private p: Project, readonly rate = 48_000) {}

  async open() {
    for (const clip of audibleClips(this.p)) {
      const media = getMedia(this.p, clip.mediaId)!;
      const sink = await this.runtime.audioSink(media);
      this.streams.push({ clip, stream: sink ? new ClipStream(sink, clip) : null });
    }
    return this.streams.some((s) => s.stream);
  }

  /** Stereo block of `frames` samples starting at timeline time t0. */
  async block(t0: Us, frames: number): Promise<[Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>]> {
    const out: [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] = [new Float32Array(frames), new Float32Array(frames)];
    const t1 = t0 + (frames * 1_000_000) / this.rate;
    for (const s of this.streams) {
      if (!s.stream || clipEnd(s.clip) <= t0 || s.clip.start >= t1) continue;
      await s.stream.mixInto(out, t0, this.rate);
    }
    // Soft limit so loud mixes don't clip harshly.
    for (const ch of out) for (let i = 0; i < ch.length; i++) {
      const v = ch[i]!;
      if (v > 1 || v < -1) ch[i] = Math.tanh(v);
    }
    return out;
  }

  async close() {
    for (const s of this.streams) await s.stream?.close();
  }
}
