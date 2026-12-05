/**
 * Plays the project's sound in sync with the preview. The same mixer as export renders short blocks ahead of the
 * playhead and they are queued on one AudioContext, which is also the playback clock. So the preview sounds exactly
 * like the exported file (speed ramps, pitch, effects, limiter).
 */
import type { MediaRuntime } from "../media/runtime";
import type { Project, Us } from "../types";
import { OfflineMixer } from "./mix";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Block length and how far ahead to stay (seconds). */
const BLOCK = 0.2;
const AHEAD = 0.8;

export class AudioPreview {
  readonly ctx: AudioContext;
  private master: GainNode;
  private startCtx = 0;
  private startT: Us = 0;
  private session = 0;
  private nodes = new Set<AudioBufferSourceNode>();
  private mixer: OfflineMixer | null = null;
  private runtime: MediaRuntime;
  private analyser: AnalyserNode;
  private meterBuf: Float32Array<ArrayBuffer>;

  constructor(runtime: MediaRuntime) {
    this.runtime = runtime;
    this.ctx = new AudioContext({ latencyHint: "interactive" });
    this.master = this.ctx.createGain();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.meterBuf = new Float32Array(this.analyser.fftSize);
    this.master.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  /** Current timeline time while playing. */
  clock(): Us {
    return this.startT + (this.ctx.currentTime - this.startCtx) * 1_000_000;
  }

  /** Peak of the last few milliseconds of output. */
  peak() {
    this.analyser.getFloatTimeDomainData(this.meterBuf);
    let m = 0;
    for (let i = 0; i < this.meterBuf.length; i++) m = Math.max(m, Math.abs(this.meterBuf[i]!));
    return m;
  }

  async start(p: Project, t: Us) {
    this.stop();
    if (this.ctx.state !== "running") await this.ctx.resume().catch(() => undefined);
    const session = ++this.session;
    this.startT = t;
    this.startCtx = this.ctx.currentTime + 0.12;
    const mixer = new OfflineMixer(this.runtime, p, this.ctx.sampleRate);
    this.mixer = mixer;
    void this.pump(mixer, session, t);
  }

  private async pump(mixer: OfflineMixer, session: number, from: Us) {
    try {
      const any = await mixer.open(from);
      if (!any || session !== this.session) return;
      const rate = mixer.rate;
      const frames = Math.round(BLOCK * rate);
      let at = from;
      let when = this.startCtx;
      while (session === this.session) {
        const [l, r] = await mixer.block(at, frames);
        if (session !== this.session) break;
        const buf = this.ctx.createBuffer(2, frames, rate);
        buf.copyToChannel(l, 0);
        buf.copyToChannel(r, 1);
        const node = this.ctx.createBufferSource();
        node.buffer = buf;
        node.connect(this.master);
        const now = this.ctx.currentTime;
        // Fell behind (slow device): skip the part that is already late.
        if (when < now) {
          const late = now - when;
          if (late < BLOCK) node.start(now, late);
        } else node.start(when);
        this.nodes.add(node);
        node.onended = () => this.nodes.delete(node);
        at += (frames * 1_000_000) / rate;
        when += frames / rate;
        while (session === this.session && when - this.ctx.currentTime > AHEAD) await sleep(40);
      }
    } catch (e) {
      console.error(e);
    } finally {
      await mixer.close();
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
    this.mixer = null;
  }

  setVolume(v: number) {
    this.master.gain.value = v;
  }

  async dispose() {
    this.stop();
    await this.ctx.close().catch(() => undefined);
  }
}
