/**
 * The project mix, in JavaScript, shared by preview and export: every audible clip is read from its file, mapped
 * through its speed (curves too), optionally time-stretched (keep pitch) or pitch-shifted, then gain, pan and the
 * clip's effects are applied and the clips are summed and limited. Streams in blocks, so long projects don't fill memory.
 */
import type { AudioBufferSink, WrappedAudioBuffer } from "mediabunny";
import type { MediaRuntime } from "../media/runtime";
import { speedAt, sourceOffset } from "../speed";
import { clipEnd, getMedia } from "../timeline";
import type { MediaClip, Project, Us } from "../types";
import { FxChain, Limiter, LoudnessMeter, panGains, voicePitch } from "./dsp";
import { audibleClips, gainAt, panAt } from "./envelope";

type Chunk = { start: number; end: number; rate: number; l: Float32Array; r: Float32Array };

/** Decoded source audio around the read position, so grains can look a little back and ahead. */
class SourceWindow {
  private chunks: Chunk[] = [];
  private iter: AsyncGenerator<WrappedAudioBuffer, void, unknown> | null = null;
  private done = false;
  private sink: AudioBufferSink;
  private srcEnd: number;

  constructor(sink: AudioBufferSink, srcEnd: number) {
    this.sink = sink;
    this.srcEnd = srcEnd;
  }

  private find(s: number) {
    for (const c of this.chunks) if (s >= c.start && s < c.end) return c;
    return null;
  }

  has(s: number) {
    return Boolean(this.find(s)) || s < 0 || (this.done && this.chunks.length > 0 && s >= this.chunks[this.chunks.length - 1]!.end);
  }

  /** Load until source time `s` (seconds) is covered. */
  async ensure(s: number) {
    if (this.has(s)) return;
    const last = this.chunks[this.chunks.length - 1];
    const first = this.chunks[0];
    // Far away: restart the decoder near s.
    if (!this.iter || !last || s < (first?.start ?? 0) - 0.01 || s > last.end + 3) {
      await this.iter?.return(undefined).catch(() => undefined);
      this.chunks = [];
      this.done = false;
      this.iter = this.sink.buffers(Math.max(0, s - 0.1), this.srcEnd + 0.2);
    }
    while (!this.done && !this.find(s)) {
      const r = await this.iter!.next();
      if (r.done) {
        this.done = true;
        break;
      }
      const b = r.value.buffer;
      const l = b.getChannelData(0);
      const rr = b.numberOfChannels > 1 ? b.getChannelData(1) : l;
      this.chunks.push({ start: r.value.timestamp, end: r.value.timestamp + b.duration, rate: b.sampleRate, l, r: rr });
      // Keep about 1.5 s behind the read position.
      while (this.chunks.length > 2 && this.chunks[1]!.end < s - 1.5) this.chunks.shift();
    }
  }

  /** Stereo sample at source time `s` (linear interpolation). Zero when not loaded. */
  sample(s: number, out: [number, number]) {
    const c = this.find(s);
    if (!c) {
      out[0] = 0;
      out[1] = 0;
      return;
    }
    const pos = (s - c.start) * c.rate;
    const i0 = Math.floor(pos);
    const f = pos - i0;
    const i1 = Math.min(i0 + 1, c.l.length - 1);
    out[0] = c.l[i0]! * (1 - f) + c.l[i1]! * f;
    out[1] = c.r[i0]! * (1 - f) + c.r[i1]! * f;
  }

  async close() {
    await this.iter?.return(undefined).catch(() => undefined);
    this.chunks = [];
  }
}

const GRAIN = 0.06; // seconds
const HOP = GRAIN / 2;

/** Renders one clip's sound at the output rate. */
export class ClipReader {
  private win: SourceWindow;
  private fx: FxChain;
  private granular: boolean;
  private pitch: number;
  private clip: MediaClip;
  private dry: boolean;
  private tmp: [number, number] = [0, 0];

  constructor(sink: AudioBufferSink, clip: MediaClip, rate: number, opts: { dry?: boolean } = {}) {
    this.clip = clip;
    this.dry = Boolean(opts.dry);
    const srcEnd = (clip.in + sourceOffset(clip, clip.duration)) / 1_000_000;
    this.win = new SourceWindow(sink, srcEnd);
    this.fx = new FxChain(clip.audioFx, rate);
    const semis = voicePitch(clip.audioFx);
    this.pitch = 2 ** (semis / 12);
    const varies = Boolean(clip.speedCurve) || Math.abs(clip.speed - 1) > 1e-6;
    this.granular = (clip.keepPitch && varies) || Math.abs(semis) > 0.01;
  }

  /** Source seconds at clip-local seconds. */
  private src(localS: number) {
    return (this.clip.in + sourceOffset(this.clip, localS * 1_000_000)) / 1_000_000;
  }

  /** Add this clip into out[0], out[1] for timeline times t0 + i / rate. */
  async mixInto(out: [Float32Array, Float32Array], t0: Us, rate: number) {
    const n = out[0].length;
    const c = this.clip;
    const end = clipEnd(c);
    const L = new Float32Array(n);
    const R = new Float32Array(n);
    let any = false;
    let gain = 0;
    let pl = 1;
    let pr = 1;
    for (let i = 0; i < n; i++) {
      const t = t0 + (i * 1_000_000) / rate;
      if (t < c.start || t >= end) continue;
      if (!this.dry && (i & 127) === 0) {
        gain = gainAt(c, t);
        [pl, pr] = panGains(panAt(c, t));
      }
      const local = (t - c.start) / 1_000_000;
      let l = 0;
      let r = 0;
      if (!this.granular) {
        const s = this.src(local);
        if (!this.win.has(s)) await this.win.ensure(s);
        this.win.sample(s, this.tmp);
        l = this.tmp[0];
        r = this.tmp[1];
      } else {
        // Two overlapping Hann-windowed grains, each reading the source at the grain's own rate.
        const k = Math.floor(local / HOP);
        for (let j = k - 1; j <= k; j++) {
          const gStart = j * HOP;
          const x = (local - gStart) / GRAIN;
          if (x < 0 || x >= 1) continue;
          const w = Math.sin(Math.PI * x) ** 2;
          const anchor = Math.max(0, gStart);
          const speed = c.keepPitch ? 1 : speedAt(c, anchor * 1_000_000);
          const s = this.src(anchor) + (local - anchor) * speed * this.pitch;
          if (!this.win.has(s)) await this.win.ensure(s);
          this.win.sample(s, this.tmp);
          l += this.tmp[0] * w;
          r += this.tmp[1] * w;
        }
      }
      const g = this.dry ? 1 : gain;
      L[i] = l * g * (this.dry ? 1 : pl);
      R[i] = r * g * (this.dry ? 1 : pr);
      any = true;
    }
    if (!any) return;
    if (!this.dry) this.fx.process(L, R);
    for (let i = 0; i < n; i++) {
      out[0][i] += L[i]!;
      out[1][i] += R[i]!;
    }
  }

  async close() {
    await this.win.close();
  }
}

export class OfflineMixer {
  private streams: { clip: MediaClip; reader: ClipReader | null }[] = [];
  private limiter: Limiter | null;
  private runtime: MediaRuntime;
  private p: Project;
  readonly rate: number;

  constructor(runtime: MediaRuntime, p: Project, rate = 48_000) {
    this.runtime = runtime;
    this.p = p;
    this.rate = rate;
    this.limiter = p.settings.limiter === false ? null : new Limiter(rate);
  }

  /** Open the clips that play from `from` on. Returns false when nothing makes sound. */
  async open(from: Us = 0) {
    for (const clip of audibleClips(this.p)) {
      if (clipEnd(clip) <= from) continue;
      const media = getMedia(this.p, clip.mediaId)!;
      const sink = await this.runtime.audioSink(media);
      this.streams.push({ clip, reader: sink ? new ClipReader(sink, clip, this.rate) : null });
    }
    return this.streams.some((s) => s.reader);
  }

  get silent() {
    return !this.streams.some((s) => s.reader);
  }

  /** Stereo block of `frames` samples starting at timeline time t0. */
  async block(t0: Us, frames: number): Promise<[Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>]> {
    const out: [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] = [new Float32Array(frames), new Float32Array(frames)];
    const t1 = t0 + (frames * 1_000_000) / this.rate;
    for (const s of this.streams) {
      if (!s.reader || clipEnd(s.clip) <= t0 || s.clip.start >= t1) continue;
      await s.reader.mixInto(out, t0, this.rate);
    }
    this.limiter?.process(out[0], out[1]);
    // Soft clip whatever is left over 0 dBFS.
    for (const ch of out) for (let i = 0; i < ch.length; i++) {
      const v = ch[i]!;
      if (v > 1 || v < -1) ch[i] = Math.tanh(v);
    }
    return out;
  }

  async close() {
    for (const s of this.streams) await s.reader?.close();
    this.streams = [];
  }
}

/** Integrated loudness (LUFS) of a clip's own sound, before volume and effects. Used by "Normalize". */
export async function measureClipLoudness(runtime: MediaRuntime, p: Project, clip: MediaClip, onProgress?: (f: number) => void): Promise<number | null> {
  const media = getMedia(p, clip.mediaId);
  if (!media) return null;
  const sink = await runtime.audioSink(media);
  if (!sink) return null;
  const rate = 48_000;
  const reader = new ClipReader(sink, clip, rate, { dry: true });
  const meter = new LoudnessMeter(rate);
  try {
    const block = rate;
    for (let t = clip.start; t < clipEnd(clip); t += 1_000_000) {
      const out: [Float32Array, Float32Array] = [new Float32Array(block), new Float32Array(block)];
      await reader.mixInto(out, t, rate);
      meter.add(out[0], out[1]);
      onProgress?.((t - clip.start) / clip.duration);
    }
    return meter.lufs();
  } finally {
    await reader.close();
  }
}
