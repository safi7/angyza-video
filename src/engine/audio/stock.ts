/**
 * AngCut's own music and sound effects, made by code with Web Audio (no sample files, no licence risk: every sound is
 * synthesised here, so users may use them anywhere). Each item renders the same way every time (seeded), offline, to
 * a stereo buffer that the editor saves as a WAV and imports like any other file.
 */

export type StockKind = "music" | "sfx";
export type StockId = (typeof STOCK)[number]["id"];

export const STOCK = [
  { id: "sunny-steps", kind: "music", mood: "upbeat", bpm: 118 },
  { id: "late-night", kind: "music", mood: "lofi", bpm: 80 },
  { id: "calm-waters", kind: "music", mood: "calm", bpm: 70 },
  { id: "big-moment", kind: "music", mood: "cinematic", bpm: 90 },
  { id: "clean-slate", kind: "music", mood: "corporate", bpm: 104 },
  { id: "street-pulse", kind: "music", mood: "hiphop", bpm: 90 },
  { id: "whoosh", kind: "sfx", seconds: 1.2 },
  { id: "swish", kind: "sfx", seconds: 0.5 },
  { id: "pop", kind: "sfx", seconds: 0.4 },
  { id: "click", kind: "sfx", seconds: 0.2 },
  { id: "ding", kind: "sfx", seconds: 2 },
  { id: "chime", kind: "sfx", seconds: 2.2 },
  { id: "riser", kind: "sfx", seconds: 3.2 },
  { id: "impact", kind: "sfx", seconds: 3 },
  { id: "glitch", kind: "sfx", seconds: 0.7 },
  { id: "shutter", kind: "sfx", seconds: 0.5 },
  { id: "typing", kind: "sfx", seconds: 2.5 },
  { id: "success", kind: "sfx", seconds: 1.6 },
] as const;

export const STOCK_RATE = 44_100;
/** Music length: whole 4-bar phrases closest to this, plus a short ring-out. */
const MUSIC_SECONDS = 60;

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One studio: shared noise, a reverb send and the master bus, with small instruments built from oscillators. */
class Studio {
  readonly noise: AudioBuffer;
  readonly out: GainNode;
  readonly verb: GainNode;
  constructor(
    readonly ctx: BaseAudioContext,
    seed: number,
    opts: { tone?: number; verbSeconds?: number } = {},
  ) {
    const r = rng(seed);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    comp.attack.value = 0.01;
    comp.release.value = 0.2;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = opts.tone ?? 18_000;
    this.out = ctx.createGain();
    this.out.connect(tone).connect(comp).connect(ctx.destination);
    // Reverb: a generated impulse (decaying stereo noise).
    const len = Math.round(ctx.sampleRate * (opts.verbSeconds ?? 2.4));
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const x = ir.getChannelData(c);
      for (let i = 0; i < len; i++) x[i] = (r() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    const conv = ctx.createConvolver();
    conv.buffer = ir;
    this.verb = ctx.createGain();
    this.verb.gain.value = 0.32;
    this.verb.connect(conv).connect(this.out);
  }

  bus(gain = 1, verb = 0, pan = 0) {
    const g = this.ctx.createGain();
    g.gain.value = gain;
    const p = this.ctx.createStereoPanner();
    p.pan.value = pan;
    g.connect(p).connect(this.out);
    if (verb) {
      const s = this.ctx.createGain();
      s.gain.value = verb;
      g.connect(s).connect(this.verb);
    }
    return g;
  }

  private env(t: number, peak: number, attack: number, decay: number, dest: AudioNode) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    g.connect(dest);
    return g;
  }

  osc(type: OscillatorType, f: number, t: number, stop: number, dest: AudioNode, detune = 0) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.detune.value = detune;
    o.connect(dest);
    o.start(t);
    o.stop(stop);
    return o;
  }

  noiseSrc(t: number, stop: number, dest: AudioNode, offset = 0) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    s.connect(dest);
    s.start(t, offset % 1.9);
    s.stop(stop);
    return s;
  }

  filter(type: BiquadFilterType, f: number, q: number, dest: AudioNode) {
    const b = this.ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    b.connect(dest);
    return b;
  }

  kick(t: number, dest: AudioNode, v = 1, punch = 150) {
    const g = this.env(t, v, 0.002, 0.42, dest);
    const o = this.osc("sine", punch, t, t + 0.5, g);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    const c = this.env(t, v * 0.25, 0.001, 0.012, dest);
    this.noiseSrc(t, t + 0.03, this.filter("highpass", 3000, 0.7, c), t * 7);
  }

  snare(t: number, dest: AudioNode, v = 1) {
    const n = this.env(t, v * 0.8, 0.001, 0.2, dest);
    this.noiseSrc(t, t + 0.25, this.filter("bandpass", 1900, 0.6, n), t * 3);
    const b = this.env(t, v * 0.45, 0.001, 0.09, dest);
    const o = this.osc("triangle", 200, t, t + 0.12, b);
    o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
  }

  clap(t: number, dest: AudioNode, v = 1) {
    const f = this.filter("bandpass", 1300, 0.9, dest);
    for (const [k, d] of [[0, 0.012], [0.011, 0.012], [0.022, 0.16]] as const) {
      const g = this.env(t + k, v * 0.7, 0.001, d, f);
      this.noiseSrc(t + k, t + k + d + 0.02, g, t * 5 + k);
    }
  }

  hat(t: number, dest: AudioNode, v = 0.3, open = false) {
    const g = this.env(t, v, 0.001, open ? 0.22 : 0.045, dest);
    this.noiseSrc(t, t + (open ? 0.3 : 0.08), this.filter("highpass", 7500, 0.8, g), t * 11);
  }

  shaker(t: number, dest: AudioNode, v = 0.2) {
    const g = this.env(t, v, 0.018, 0.05, dest);
    this.noiseSrc(t, t + 0.1, this.filter("bandpass", 6500, 1.2, g), t * 13);
  }

  tom(t: number, dest: AudioNode, f = 90, v = 1) {
    const g = this.env(t, v, 0.002, 0.6, dest);
    const o = this.osc("sine", f * 1.7, t, t + 0.7, g);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.15);
  }

  boom(t: number, dest: AudioNode, v = 1) {
    const g = this.env(t, v, 0.003, 2.4, dest);
    const o = this.osc("sine", 70, t, t + 2.6, g);
    o.frequency.exponentialRampToValueAtTime(28, t + 1.4);
    const n = this.env(t, v * 0.5, 0.002, 0.9, dest);
    this.noiseSrc(t, t + 1, this.filter("lowpass", 400, 0.5, n), t);
  }

  bass(t: number, midi: number, dur: number, dest: AudioNode, v = 0.6, type: OscillatorType = "sawtooth", cut = 600) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.008);
    g.gain.setTargetAtTime(v * 0.7, t + 0.05, 0.1);
    g.gain.setTargetAtTime(0.0001, t + dur, 0.03);
    g.connect(dest);
    const f = this.filter("lowpass", cut, 1.5, g);
    f.frequency.setValueAtTime(cut * 2.2, t);
    f.frequency.exponentialRampToValueAtTime(cut, t + 0.12);
    this.osc(type, hz(midi), t, t + dur + 0.2, f);
    this.osc("sine", hz(midi - 12), t, t + dur + 0.2, g);
  }

  pluck(t: number, midi: number, dest: AudioNode, v = 0.25, decay = 0.35) {
    const g = this.env(t, v, 0.003, decay, dest);
    const f = this.filter("lowpass", 900, 2, g);
    f.frequency.setValueAtTime(5000, t);
    f.frequency.exponentialRampToValueAtTime(900, t + decay * 0.6);
    this.osc("sawtooth", hz(midi), t, t + decay + 0.05, f, -6);
    this.osc("sawtooth", hz(midi), t, t + decay + 0.05, f, 6);
  }

  /** Soft electric piano: a sine with a quickly fading upper partial (the "tine"). */
  keys(t: number, midi: number, dur: number, dest: AudioNode, v = 0.18) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.006);
    g.gain.setTargetAtTime(v * 0.35, t + 0.01, 0.6);
    g.gain.setTargetAtTime(0.0001, t + dur, 0.12);
    g.connect(dest);
    this.osc("sine", hz(midi), t, t + dur + 0.8, g);
    const tine = this.env(t, v * 0.6, 0.002, 0.35, dest);
    this.osc("sine", hz(midi) * 4.01, t, t + 0.4, tine);
    const body = this.env(t, v * 0.3, 0.004, 0.9, dest);
    this.osc("triangle", hz(midi) * 2, t, t + 1, body);
  }

  /** Piano-like: triangle + sine with a long fall-off and a short hammer. */
  piano(t: number, midi: number, dest: AudioNode, v = 0.2, decay = 1.8) {
    const g = this.env(t, v, 0.003, decay, dest);
    this.osc("triangle", hz(midi), t, t + decay + 0.1, g);
    const h = this.env(t, v * 0.5, 0.002, decay * 0.5, dest);
    this.osc("sine", hz(midi) * 2, t, t + decay, h);
    const n = this.env(t, v * 0.08, 0.001, 0.03, dest);
    this.noiseSrc(t, t + 0.05, this.filter("bandpass", 2500, 1, n), t * 17);
  }

  bell(t: number, midi: number, dest: AudioNode, v = 0.12, decay = 2.2) {
    for (const [ratio, amp, d] of [[1, 1, 1], [2.76, 0.4, 0.5], [5.4, 0.2, 0.25], [8.93, 0.08, 0.12]] as const) {
      const g = this.env(t, v * amp, 0.002, decay * d, dest);
      this.osc("sine", hz(midi) * ratio, t, t + decay * d + 0.05, g);
    }
  }

  /** Warm pad: two detuned saws per note, low-passed, slow in and out. */
  pad(t: number, notes: number[], dur: number, dest: AudioNode, v = 0.06, cut = 1100, attack = 0.8) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + attack);
    g.gain.setValueAtTime(v, t + Math.max(attack, dur - 0.05));
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.2);
    g.connect(dest);
    const f = this.filter("lowpass", cut, 0.6, g);
    for (const m of notes) {
      this.osc("sawtooth", hz(m), t, t + dur + 1.3, f, -8);
      this.osc("sawtooth", hz(m), t, t + dur + 1.3, f, 8);
    }
  }

  lead(t: number, midi: number, dur: number, dest: AudioNode, v = 0.09, type: OscillatorType = "square") {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.015);
    g.gain.setTargetAtTime(v * 0.6, t + 0.05, 0.2);
    g.gain.setTargetAtTime(0.0001, t + dur, 0.05);
    g.connect(dest);
    const f = this.filter("lowpass", 2400, 1, g);
    const o = this.osc(type, hz(midi), t, t + dur + 0.4, f);
    // A little vibrato after the note settles.
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 5.2;
    const depth = this.ctx.createGain();
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(hz(midi) * 0.006, t + Math.min(0.4, dur));
    lfo.connect(depth).connect(o.frequency);
    lfo.start(t);
    lfo.stop(t + dur + 0.4);
  }

  /** Duck a bus on every beat (the "pumping" of dance music). */
  pump(bus: GainNode, times: number[], depth = 0.55, base = 1) {
    for (const t of times) {
      bus.gain.setValueAtTime(base * (1 - depth), t);
      bus.gain.setTargetAtTime(base, t + 0.02, 0.09);
    }
  }
}

type Section = "intro" | "a" | "break" | "b" | "outro";

/** 4-bar phrases: intro, verse, a 4-bar break near the middle, a fuller second half, outro. */
function plan(bpm: number) {
  const bar = (60 / bpm) * 4;
  const bars = Math.max(12, 4 * Math.round(MUSIC_SECONDS / bar / 4));
  const brk = 4 * Math.floor(bars / 8);
  const section = (i: number): Section => (i < 4 ? "intro" : i >= bars - 4 ? "outro" : i >= brk && i < brk + 4 ? "break" : i < brk ? "a" : "b");
  return { bar, bars, beat: 60 / bpm, section, seconds: bars * bar + 3 };
}

/** A short melody (one bar of 8th-note steps, -1 = rest) from the scale, repeated with a varied last bar. */
function motif(r: () => number, scale: number[], len = 8, restChance = 0.3) {
  const out: number[] = [];
  let k = Math.floor(scale.length / 2);
  for (let i = 0; i < len; i++) {
    if (i > 0 && r() < restChance) {
      out.push(-1);
      continue;
    }
    k = Math.max(0, Math.min(scale.length - 1, k + Math.round((r() - 0.5) * 3.2)));
    out.push(scale[k]!);
  }
  return out;
}

type Track = (s: Studio, p: ReturnType<typeof plan>, r: () => number) => void;

const C_MAJOR = [60, 62, 64, 67, 69, 72, 74, 76];
const A_MINOR = [57, 60, 62, 64, 67, 69, 72];

const TRACKS: Record<string, Track> = {
  /** Bright pop, four on the floor, plucked arpeggios. C G Am F. */
  "sunny-steps"(s, p, r) {
    const chords = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]];
    const roots = [36, 43, 45, 41];
    const drums = s.bus(0.9);
    const bass = s.bus(0.55);
    const pads = s.bus(0.8, 0.4);
    const arp = s.bus(0.55, 0.25, 0.25);
    const mel = s.bus(0.5, 0.3, -0.2);
    const tune = [motif(r, C_MAJOR), motif(r, C_MAJOR)];
    const kicks: number[] = [];
    for (let i = 0; i < p.bars; i++) {
      const t0 = i * p.bar;
      const sec = p.section(i);
      const c = i % 4;
      s.pad(t0, chords[c]!.map((m) => m + 12), p.bar, pads, sec === "break" ? 0.07 : 0.045, sec === "break" ? 1600 : 1100, 0.3);
      for (let b = 0; b < 4; b++) {
        const t = t0 + b * p.beat;
        if (sec !== "break" && sec !== "intro") {
          s.kick(t, drums, 0.95);
          kicks.push(t);
          if (b % 2) s.clap(t, drums, 0.55);
        }
        if (sec === "intro" && i >= 2) s.kick(t, drums, 0.6);
        if (sec !== "break") s.hat(t + p.beat / 2, drums, 0.18, b === 3 && sec === "b");
        if (sec !== "intro" && sec !== "break") s.bass(t + p.beat / 2, roots[c]!, p.beat * 0.4, bass, 0.5);
      }
      for (let k = 0; k < 8; k++) {
        const n = chords[c]![k % 3]! + (k >= 3 && k < 6 ? 12 : 0) + 12;
        if (sec !== "outro" || i < p.bars - 1) s.pluck(t0 + k * (p.beat / 2), n, arp, sec === "intro" ? 0.14 : 0.18);
      }
      if (sec === "b" || sec === "break") {
        const m = tune[(i >> 1) % 2]!;
        m.forEach((n, k) => n > 0 && s.lead(t0 + k * (p.beat / 2), n + 12, p.beat * 0.45, mel, 0.05, "triangle"));
      }
    }
    s.pump(pads, kicks, 0.5, 0.8);
    s.pad(p.bars * p.bar, [48, 60, 64, 67], 1, pads, 0.05);
  },

  /** Lo-fi: swung beat, jazzy seventh chords on soft keys, warm and dusty. Dm7 G7 Cmaj7 Am7. */
  "late-night"(s, p, r) {
    const chords = [[50, 53, 57, 60], [43, 53, 55, 59], [48, 52, 55, 59], [45, 52, 55, 60]];
    const roots = [38, 31, 36, 33];
    const drums = s.bus(0.85);
    const keys = s.bus(0.9, 0.35, 0.1);
    const bass = s.bus(0.6);
    const mel = s.bus(0.55, 0.45, -0.25);
    const dust = s.bus(0.05);
    s.noiseSrc(0, p.seconds, s.filter("bandpass", 3000, 0.4, dust));
    for (let k = 0; k < p.seconds * 6; k++) s.hat(r() * p.seconds, dust, 0.6 * r());
    const swing = p.beat * 0.16;
    const tune = motif(r, [62, 64, 65, 67, 69, 71, 72, 74], 8, 0.45);
    for (let i = 0; i < p.bars; i++) {
      const t0 = i * p.bar;
      const sec = p.section(i);
      const c = i % 4;
      chords[c]!.forEach((m, k) => s.keys(t0 + k * 0.012, m + 12, p.bar * 0.9, keys, 0.09));
      if (sec !== "break") s.keys(t0 + p.beat * 2.5 + swing, chords[c]![3]! + 12, p.beat, keys, 0.05);
      if (sec !== "intro" && sec !== "break") {
        s.kick(t0, drums, 0.8, 110);
        s.kick(t0 + p.beat * 2.5 + swing, drums, 0.6, 110);
        s.snare(t0 + p.beat, drums, 0.45);
        s.snare(t0 + p.beat * 3, drums, 0.45);
        s.bass(t0, roots[c]!, p.beat * 1.8, bass, 0.5, "triangle", 400);
        s.bass(t0 + p.beat * 2.5 + swing, roots[c]! + 7, p.beat * 1.2, bass, 0.4, "triangle", 400);
      }
      if (sec !== "break") for (let k = 0; k < 8; k++) s.hat(t0 + k * (p.beat / 2) + (k % 2 ? swing : 0), drums, k % 2 ? 0.1 : 0.16);
      if (sec === "b" && i % 2 === 0) tune.forEach((n, k) => n > 0 && s.bell(t0 + k * (p.beat / 2) + (k % 2 ? swing : 0), n + 12, mel, 0.05, 1.4));
    }
    chords[2]!.forEach((m) => s.keys(p.bars * p.bar, m + 12, 2.5, keys, 0.09));
  },

  /** Calm ambient: slow pads, a few soft bells, no drums. Cmaj7 Am7 Fmaj7 G. */
  "calm-waters"(s, p, r) {
    const chords = [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59]];
    const pads = s.bus(0.9, 0.6);
    const bells = s.bus(0.6, 0.8, 0.3);
    const low = s.bus(0.5);
    for (let i = 0; i < p.bars; i += 2) {
      const t0 = i * p.bar;
      const c = (i / 2) % 4;
      s.pad(t0, chords[c]!.map((m) => m + 12), p.bar * 2, pads, 0.05, 900, 2.5);
      s.bass(t0, chords[c]![0]! - 12, p.bar * 2, low, 0.25, "sine", 300);
      const sec = p.section(i);
      if (sec !== "intro") {
        const count = sec === "b" ? 5 : 3;
        for (let k = 0; k < count; k++) {
          const at = t0 + Math.floor(r() * 8) * p.beat;
          s.bell(at, chords[c]![1 + Math.floor(r() * 3)]! + 24, bells, 0.045, 3);
        }
      }
      if (sec === "b" || sec === "break") for (let k = 0; k < 8; k++) s.piano(t0 + k * p.beat, chords[c]![k % 4]! + 24, bells, 0.05, 2.5);
    }
    s.pad(p.bars * p.bar, [48, 60, 64, 67, 71], 1.5, pads, 0.05, 900, 0.5);
  },

  /** Cinematic: low strings, big drums, rising. Am F C G. */
  "big-moment"(s, p, r) {
    const chords = [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]];
    const strings = s.bus(1, 0.5);
    const drums = s.bus(0.9, 0.3);
    const hi = s.bus(0.5, 0.6, 0.2);
    const tune = motif(r, A_MINOR, 4, 0.1);
    for (let i = 0; i < p.bars; i++) {
      const t0 = i * p.bar;
      const sec = p.section(i);
      const c = i % 4;
      const grow = Math.min(1, i / (p.bars * 0.7));
      s.pad(t0, chords[c]!, p.bar, strings, 0.05 + 0.03 * grow, 700 + 1600 * grow, 0.4);
      s.bass(t0, chords[c]![0]! - 12, p.bar * 0.95, strings, 0.35, "sawtooth", 250);
      // A driving string pulse in 8ths once the piece gets going.
      if (sec === "a" || sec === "b") for (let k = 0; k < 8; k++) s.pluck(t0 + k * (p.beat / 2), chords[c]![0]!, strings, k % 2 ? 0.07 : 0.11, 0.22);
      if (sec !== "intro") {
        s.boom(t0, drums, 0.7 + 0.3 * grow);
        if (sec !== "break") for (const b of [1, 3]) s.snare(t0 + b * p.beat, drums, 0.35 + 0.25 * grow);
        if (sec !== "break") for (const b of [1.5, 2, 3, 3.5]) s.tom(t0 + b * p.beat, drums, b > 3 ? 110 : 80, 0.5 + 0.3 * grow);
      }
      if (sec === "b") {
        for (let k = 0; k < 8; k++) s.pluck(t0 + k * (p.beat / 2), chords[c]![k % 4]! + 12, hi, 0.08, 0.3);
        tune.forEach((n, k) => s.lead(t0 + k * p.beat, n + 12, p.beat * 0.95, hi, 0.05, "sawtooth"));
      }
      if (sec === "break" && i % 4 === 3) s.boom(t0 + p.beat * 3.5, drums, 0.5);
    }
    s.boom(p.bars * p.bar, drums, 1);
    s.pad(p.bars * p.bar, [33, 45, 52, 57], 1.5, strings, 0.08, 1500, 0.05);
  },

  /** Corporate: bright piano pulse, light beat, positive. F C G Am in C. */
  "clean-slate"(s, p, r) {
    const chords = [[53, 57, 60], [48, 52, 55], [55, 59, 62], [57, 60, 64]];
    const roots = [41, 36, 43, 45];
    const piano = s.bus(0.95, 0.3);
    const drums = s.bus(0.8);
    const bass = s.bus(0.5);
    const pads = s.bus(0.6, 0.5);
    const tune = [motif(r, C_MAJOR, 8, 0.4), motif(r, C_MAJOR, 8, 0.4)];
    for (let i = 0; i < p.bars; i++) {
      const t0 = i * p.bar;
      const sec = p.section(i);
      const c = i % 4;
      for (let k = 0; k < 8; k++) {
        const t = t0 + k * (p.beat / 2);
        chords[c]!.forEach((m) => s.piano(t, m + 12, piano, k % 2 ? 0.035 : 0.05, 0.5));
        if (sec !== "intro" && sec !== "break") s.shaker(t, drums, k % 2 ? 0.1 : 0.06);
      }
      if (sec !== "intro") s.pad(t0, chords[c]!, p.bar, pads, 0.035, 1200, 0.5);
      if (sec !== "intro" && sec !== "break") {
        s.kick(t0, drums, 0.8);
        s.kick(t0 + p.beat * 2, drums, 0.8);
        s.clap(t0 + p.beat, drums, 0.35);
        s.clap(t0 + p.beat * 3, drums, 0.35);
        s.bass(t0, roots[c]!, p.beat * 1.6, bass, 0.45, "triangle", 500);
        s.bass(t0 + p.beat * 2, roots[c]!, p.beat * 1.6, bass, 0.45, "triangle", 500);
      }
      if (sec === "b") tune[(i >> 1) % 2]!.forEach((n, k) => n > 0 && s.bell(t0 + k * (p.beat / 2), n + 12, piano, 0.04, 1.2));
    }
    chords[1]!.forEach((m) => s.piano(p.bars * p.bar, m + 12, piano, 0.06, 2.5));
  },

  /** Hip-hop: boom-bap beat, minor bass, keys stabs. Am Am F G. */
  "street-pulse"(s, p, r) {
    const chords = [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
    const roots = [33, 33, 29, 31];
    const drums = s.bus(1);
    const bass = s.bus(0.65);
    const keys = s.bus(0.7, 0.3, 0.15);
    const swing = p.beat * 0.08;
    const pattern = [0, 0.75 + 0.08, 2.5];
    const tune = motif(r, A_MINOR, 8, 0.5);
    for (let i = 0; i < p.bars; i++) {
      const t0 = i * p.bar;
      const sec = p.section(i);
      const c = i % 4;
      if (sec !== "intro" && sec !== "break") {
        for (const b of pattern) s.kick(t0 + b * p.beat, drums, 0.95, 120);
        s.snare(t0 + p.beat, drums, 0.75);
        s.snare(t0 + p.beat * 3, drums, 0.75);
        s.bass(t0, roots[c]!, p.beat * 1.4, bass, 0.55, "sine", 300);
        s.bass(t0 + p.beat * 2.5, roots[c]! + (c === 1 ? 3 : 0), p.beat * 1.2, bass, 0.5, "sine", 300);
      }
      for (let k = 0; k < 8; k++) if (sec !== "break") s.hat(t0 + k * (p.beat / 2) + (k % 2 ? swing : 0), drums, k % 2 ? 0.09 : 0.15);
      for (const b of [0, 1.75]) chords[c]!.forEach((m) => s.keys(t0 + b * p.beat, m, p.beat * 0.6, keys, 0.08));
      if (sec === "b" && i % 2 === 1) tune.forEach((n, k) => n > 0 && s.keys(t0 + k * (p.beat / 2), n + 12, p.beat * 0.4, keys, 0.06));
    }
    chords[0]!.forEach((m) => s.keys(p.bars * p.bar, m, 2, keys, 0.08));
  },
};

/** Sound effects: each draws into the studio from time 0. */
const SFX: Record<string, (s: Studio, r: () => number) => void> = {
  whoosh(s) {
    const g = s.bus(0.9, 0.2);
    const env = s.ctx.createGain();
    env.gain.setValueAtTime(0.0001, 0);
    env.gain.exponentialRampToValueAtTime(0.8, 0.5);
    env.gain.exponentialRampToValueAtTime(0.0001, 1.15);
    const pan = s.ctx.createStereoPanner();
    pan.pan.setValueAtTime(-0.7, 0);
    pan.pan.linearRampToValueAtTime(0.7, 1.1);
    env.connect(pan).connect(g);
    const f = s.filter("bandpass", 300, 1.4, env);
    f.frequency.setValueAtTime(300, 0);
    f.frequency.exponentialRampToValueAtTime(2800, 0.5);
    f.frequency.exponentialRampToValueAtTime(500, 1.1);
    s.noiseSrc(0, 1.2, f);
  },
  swish(s) {
    const g = s.bus(0.9);
    const env = s.ctx.createGain();
    env.gain.setValueAtTime(0.0001, 0);
    env.gain.exponentialRampToValueAtTime(0.7, 0.12);
    env.gain.exponentialRampToValueAtTime(0.0001, 0.42);
    env.connect(g);
    const f = s.filter("bandpass", 1500, 1.2, env);
    f.frequency.setValueAtTime(1200, 0);
    f.frequency.exponentialRampToValueAtTime(6000, 0.18);
    s.noiseSrc(0, 0.5, f);
  },
  pop(s) {
    const g = s.bus(1);
    const env = s.ctx.createGain();
    env.gain.setValueAtTime(0.0001, 0);
    env.gain.exponentialRampToValueAtTime(0.9, 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, 0.12);
    env.connect(g);
    const o = s.osc("sine", 300, 0, 0.2, env);
    o.frequency.exponentialRampToValueAtTime(900, 0.05);
  },
  click(s) {
    const g = s.bus(1);
    s.kick(0, s.filter("highpass", 1500, 0.7, g), 0.6, 2500);
    const env = s.ctx.createGain();
    env.gain.setValueAtTime(0.5, 0);
    env.gain.exponentialRampToValueAtTime(0.0001, 0.02);
    env.connect(g);
    s.noiseSrc(0, 0.03, s.filter("bandpass", 4000, 2, env));
  },
  ding(s) {
    s.bell(0, 84, s.bus(1, 0.3), 0.5, 2);
  },
  chime(s) {
    const g = s.bus(1, 0.4);
    [76, 81, 84, 88].forEach((m, k) => s.bell(k * 0.11, m, g, 0.28, 1.8));
  },
  riser(s) {
    const g = s.bus(0.8, 0.4);
    const env = s.ctx.createGain();
    env.gain.setValueAtTime(0.0001, 0);
    env.gain.exponentialRampToValueAtTime(0.6, 3);
    env.gain.exponentialRampToValueAtTime(0.0001, 3.15);
    env.connect(g);
    const f = s.filter("bandpass", 400, 2, env);
    f.frequency.exponentialRampToValueAtTime(7000, 3);
    s.noiseSrc(0, 3.2, f);
    const o = s.osc("sawtooth", 110, 0, 3.15, s.filter("lowpass", 3000, 1, env));
    o.frequency.exponentialRampToValueAtTime(880, 3);
  },
  impact(s) {
    const g = s.bus(1, 0.5);
    s.boom(0, g, 1);
    s.snare(0, g, 0.8);
    s.clap(0, g, 0.5);
  },
  glitch(s, r) {
    const g = s.bus(0.7);
    for (let k = 0; k < 9; k++) {
      const t = k * 0.07 + r() * 0.02;
      const env = s.ctx.createGain();
      env.gain.setValueAtTime(0.5, t);
      env.gain.setValueAtTime(0.0001, t + 0.03 + r() * 0.03);
      env.connect(g);
      if (r() < 0.5) s.osc("square", 200 + r() * 1800, t, t + 0.07, env);
      else s.noiseSrc(t, t + 0.07, s.filter("bandpass", 500 + r() * 5000, 3, env), r());
    }
  },
  shutter(s) {
    const g = s.bus(1, 0.1);
    for (const t of [0, 0.09]) {
      const env = s.ctx.createGain();
      env.gain.setValueAtTime(0.8, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      env.connect(g);
      s.noiseSrc(t, t + 0.06, s.filter("bandpass", t ? 2500 : 3500, 1.5, env), t);
      s.kick(t, g, 0.3, 900);
    }
  },
  typing(s, r) {
    const g = s.bus(0.9, 0.1);
    let t = 0.02;
    while (t < 2.3) {
      const env = s.ctx.createGain();
      env.gain.setValueAtTime(0.35 + r() * 0.3, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      env.connect(g);
      s.noiseSrc(t, t + 0.04, s.filter("bandpass", 2500 + r() * 2500, 2.5, env), r());
      s.kick(t, s.filter("highpass", 400, 0.7, g), 0.2, 600 + r() * 300);
      t += 0.06 + r() * 0.12 + (r() < 0.12 ? 0.25 : 0);
    }
  },
  success(s) {
    const g = s.bus(1, 0.35);
    [72, 76, 79].forEach((m, k) => s.bell(k * 0.12, m, g, 0.25, 1.3));
    [60, 64, 67, 72].forEach((m) => s.keys(0.36, m, 0.8, g, 0.12));
  },
};

export function stockSeconds(id: StockId): number {
  const item = STOCK.find((x) => x.id === id)!;
  return item.kind === "music" ? plan(item.bpm).seconds : item.seconds;
}

/**
 * Render one item. `seconds` cuts it short (for a preview); music fades out over its last 2.5 s either way.
 * `Ctx` is the OfflineAudioContext constructor (passed in so this file stays free of browser globals).
 */
export async function renderStock(id: StockId, Ctx: typeof OfflineAudioContext, seconds?: number): Promise<AudioBuffer> {
  const item = STOCK.find((x) => x.id === id)!;
  const full = stockSeconds(id);
  const len = Math.min(full, seconds ?? full);
  const ctx = new Ctx(2, Math.ceil(len * STOCK_RATE), STOCK_RATE);
  const seed = [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  const r = rng(seed);
  const s = new Studio(ctx, seed, { tone: item.id === "late-night" ? 4200 : undefined, verbSeconds: item.id === "calm-waters" || item.id === "big-moment" ? 3.6 : 2.2 });
  if (item.kind === "music") {
    const p = plan(item.bpm);
    s.out.gain.setValueAtTime(1, Math.max(0, full - 2.5));
    s.out.gain.linearRampToValueAtTime(0.0001, full);
    TRACKS[id]!(s, p, r);
  } else SFX[id]!(s, r);
  const buf = await ctx.startRendering();
  normalize(buf, item.kind === "music" ? -16 : -12);
  return buf;
}

/** Set the loudness (RMS, dBFS) so every item sits at the same level, keeping peaks under -1 dBFS. */
function normalize(buf: AudioBuffer, targetDb: number) {
  let sum = 0;
  let peak = 0;
  let n = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) {
      sum += d[i]! * d[i]!;
      peak = Math.max(peak, Math.abs(d[i]!));
      n++;
    }
  }
  if (!peak) return;
  const rms = Math.sqrt(sum / n);
  const gain = Math.min(10 ** (targetDb / 20) / Math.max(rms, 1e-6), 0.89 / peak);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = d[i]! * gain;
  }
}
