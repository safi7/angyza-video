/**
 * Audio effects in plain JavaScript, so preview and export run the same code and sound the same.
 * All processors are stateful and run sample by sample on stereo blocks. Relative imports only (unit-tested).
 */
import type { AudioFx } from "../types.ts";

// Biquad ------------------------------------------------------------------------------------------

type Coef = { b0: number; b1: number; b2: number; a1: number; a2: number };

/** RBJ cookbook filters. */
export function biquad(type: "lowpass" | "highpass" | "peak" | "lowshelf" | "highshelf", freq: number, rate: number, q = 0.707, gainDb = 0): Coef {
  const w = (2 * Math.PI * Math.min(freq, rate * 0.45)) / rate;
  const cos = Math.cos(w);
  const sin = Math.sin(w);
  const A = 10 ** (gainDb / 40);
  const alpha = sin / (2 * q);
  let b0 = 1;
  let b1 = 0;
  let b2 = 0;
  let a0 = 1;
  let a1 = 0;
  let a2 = 0;
  switch (type) {
    case "lowpass":
      b0 = (1 - cos) / 2;
      b1 = 1 - cos;
      b2 = (1 - cos) / 2;
      a0 = 1 + alpha;
      a1 = -2 * cos;
      a2 = 1 - alpha;
      break;
    case "highpass":
      b0 = (1 + cos) / 2;
      b1 = -(1 + cos);
      b2 = (1 + cos) / 2;
      a0 = 1 + alpha;
      a1 = -2 * cos;
      a2 = 1 - alpha;
      break;
    case "peak":
      b0 = 1 + alpha * A;
      b1 = -2 * cos;
      b2 = 1 - alpha * A;
      a0 = 1 + alpha / A;
      a1 = -2 * cos;
      a2 = 1 - alpha / A;
      break;
    case "lowshelf": {
      const sq = 2 * Math.sqrt(A) * alpha;
      b0 = A * (A + 1 - (A - 1) * cos + sq);
      b1 = 2 * A * (A - 1 - (A + 1) * cos);
      b2 = A * (A + 1 - (A - 1) * cos - sq);
      a0 = A + 1 + (A - 1) * cos + sq;
      a1 = -2 * (A - 1 + (A + 1) * cos);
      a2 = A + 1 + (A - 1) * cos - sq;
      break;
    }
    case "highshelf": {
      const sq = 2 * Math.sqrt(A) * alpha;
      b0 = A * (A + 1 + (A - 1) * cos + sq);
      b1 = -2 * A * (A - 1 + (A + 1) * cos);
      b2 = A * (A + 1 + (A - 1) * cos - sq);
      a0 = A + 1 - (A - 1) * cos + sq;
      a1 = 2 * (A - 1 - (A + 1) * cos);
      a2 = A + 1 - (A - 1) * cos - sq;
      break;
    }
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}

class Biquad {
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;
  private c: Coef;
  constructor(c: Coef) {
    this.c = c;
  }
  run(x: number) {
    const c = this.c;
    const y = c.b0 * x + c.b1 * this.x1 + c.b2 * this.x2 - c.a1 * this.y1 - c.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

const EQ: Record<Exclude<AudioFx["eq"], "none">, (rate: number) => Coef[]> = {
  voice: (r) => [biquad("highpass", 90, r), biquad("peak", 250, r, 1, -2), biquad("peak", 3000, r, 0.9, 4), biquad("highshelf", 9000, r, 0.7, 2)],
  bass: (r) => [biquad("lowshelf", 120, r, 0.7, 7), biquad("peak", 60, r, 1, 2)],
  treble: (r) => [biquad("highshelf", 4000, r, 0.7, 6)],
  telephone: (r) => [biquad("highpass", 400, r, 0.9), biquad("lowpass", 3200, r, 0.9), biquad("peak", 1500, r, 1, 6)],
  radio: (r) => [biquad("highpass", 250, r, 0.8), biquad("lowpass", 5000, r, 0.8), biquad("peak", 1800, r, 1.2, 4)],
};

// Effects ------------------------------------------------------------------------------------------

class Compressor {
  private env = 0;
  private attack: number;
  private release: number;
  private amount: number;
  constructor(amount: number, rate: number) {
    this.amount = amount;
    this.attack = Math.exp(-1 / (0.005 * rate));
    this.release = Math.exp(-1 / (0.12 * rate));
  }
  /** Gain for a sample pair. */
  gain(l: number, r: number) {
    const level = Math.max(Math.abs(l), Math.abs(r));
    this.env = level > this.env ? this.attack * this.env + (1 - this.attack) * level : this.release * this.env + (1 - this.release) * level;
    const db = 20 * Math.log10(this.env + 1e-9);
    const threshold = -12 - this.amount * 18;
    const ratio = 2 + this.amount * 6;
    const over = db - threshold;
    const reduce = over > 0 ? over - over / ratio : 0;
    const makeup = this.amount * 6;
    return 10 ** ((makeup - reduce) / 20);
  }
}

class Echo {
  private bufL: Float32Array;
  private bufR: Float32Array;
  private i = 0;
  private mix: number;
  constructor(mix: number, rate: number) {
    this.mix = mix;
    const n = Math.round(rate * 0.32);
    this.bufL = new Float32Array(n);
    this.bufR = new Float32Array(n);
  }
  run(l: number, r: number): [number, number] {
    const dl = this.bufL[this.i]!;
    const dr = this.bufR[this.i]!;
    this.bufL[this.i] = l + dr * 0.42;
    this.bufR[this.i] = r + dl * 0.42;
    this.i = (this.i + 1) % this.bufL.length;
    return [l + dl * this.mix, r + dr * this.mix];
  }
}

class Comb {
  private buf: Float32Array;
  private i = 0;
  private store = 0;
  private feedback: number;
  private damp: number;
  constructor(size: number, feedback: number, damp: number) {
    this.feedback = feedback;
    this.damp = damp;
    this.buf = new Float32Array(size);
  }
  run(x: number) {
    const y = this.buf[this.i]!;
    this.store = y * (1 - this.damp) + this.store * this.damp;
    this.buf[this.i] = x + this.store * this.feedback;
    this.i = (this.i + 1) % this.buf.length;
    return y;
  }
}

class AllPass {
  private buf: Float32Array;
  private i = 0;
  constructor(size: number) {
    this.buf = new Float32Array(size);
  }
  run(x: number) {
    const b = this.buf[this.i]!;
    const y = -x + b;
    this.buf[this.i] = x + b * 0.5;
    this.i = (this.i + 1) % this.buf.length;
    return y;
  }
}

/** Small Freeverb-style room. */
class Reverb {
  private combsL: Comb[];
  private combsR: Comb[];
  private apL: AllPass[];
  private apR: AllPass[];
  private mix: number;
  constructor(mix: number, rate: number) {
    this.mix = mix;
    const k = rate / 44_100;
    const sizes = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
    this.combsL = sizes.map((s) => new Comb(Math.round(s * k), 0.84, 0.2));
    this.combsR = sizes.map((s) => new Comb(Math.round((s + 23) * k), 0.84, 0.2));
    this.apL = [556, 441, 341, 225].map((s) => new AllPass(Math.round(s * k)));
    this.apR = [579, 464, 364, 248].map((s) => new AllPass(Math.round(s * k)));
  }
  run(l: number, r: number): [number, number] {
    const input = (l + r) * 0.015;
    let wl = 0;
    let wr = 0;
    for (const c of this.combsL) wl += c.run(input);
    for (const c of this.combsR) wr += c.run(input);
    for (const a of this.apL) wl = a.run(wl);
    for (const a of this.apR) wr = a.run(wr);
    return [l * (1 - this.mix * 0.4) + wl * this.mix * 3, r * (1 - this.mix * 0.4) + wr * this.mix * 3];
  }
}

/** Per-clip effect chain (EQ → voice colour → compressor → echo → reverb). Pitch is done by the reader. */
export class FxChain {
  private eqL: Biquad[] = [];
  private eqR: Biquad[] = [];
  private comp: Compressor | null = null;
  private echo: Echo | null = null;
  private reverb: Reverb | null = null;
  private robot = false;
  private phase = 0;
  private phaseStep = 0;
  readonly active: boolean;

  readonly rate: number;
  constructor(fx: AudioFx, rate: number) {
    this.rate = rate;
    const coefs: Coef[] = [];
    if (fx.eq !== "none") coefs.push(...EQ[fx.eq](rate));
    if (fx.voice === "deep") coefs.push(biquad("lowshelf", 200, rate, 0.7, 3));
    if (fx.voice === "high") coefs.push(biquad("highpass", 180, rate));
    if (fx.voice === "robot") coefs.push(biquad("peak", 1200, rate, 1, 4));
    this.eqL = coefs.map((c) => new Biquad(c));
    this.eqR = coefs.map((c) => new Biquad(c));
    if (fx.compressor > 0) this.comp = new Compressor(fx.compressor, rate);
    if (fx.echo > 0) this.echo = new Echo(fx.echo * 0.7, rate);
    if (fx.reverb > 0) this.reverb = new Reverb(fx.reverb, rate);
    this.robot = fx.voice === "robot";
    this.phaseStep = (2 * Math.PI * 55) / rate;
    this.active = coefs.length > 0 || Boolean(this.comp || this.echo || this.reverb || this.robot);
  }

  process(l: Float32Array, r: Float32Array, from = 0, to = l.length) {
    if (!this.active) return;
    for (let i = from; i < to; i++) {
      let a = l[i]!;
      let b = r[i]!;
      for (const f of this.eqL) a = f.run(a);
      for (const f of this.eqR) b = f.run(b);
      if (this.robot) {
        const m = Math.sin((this.phase += this.phaseStep)) * 0.8 + 0.2;
        a *= m;
        b *= m;
      }
      if (this.comp) {
        const g = this.comp.gain(a, b);
        a *= g;
        b *= g;
      }
      if (this.echo) [a, b] = this.echo.run(a, b);
      if (this.reverb) [a, b] = this.reverb.run(a, b);
      l[i] = a;
      r[i] = b;
    }
  }
}

/** Semitone shift a clip's voice setting adds. */
export function voicePitch(fx: AudioFx) {
  return fx.pitch + (fx.voice === "deep" ? -5 : fx.voice === "high" ? 6 : 0);
}

/** Equal-power pan gains for -1..1. */
export function panGains(pan: number): [number, number] {
  const a = ((Math.min(1, Math.max(-1, pan)) + 1) * Math.PI) / 4;
  return [Math.cos(a) * Math.SQRT2, Math.sin(a) * Math.SQRT2];
}

/** Peak limiter for the final mix: fast attack, slow release, ceiling just under 0 dBFS. */
export class Limiter {
  private g = 1;
  private release: number;
  private ceiling: number;
  constructor(rate: number, ceiling = 0.97) {
    this.ceiling = ceiling;
    this.release = 1 - Math.exp(-1 / (0.25 * rate));
  }
  process(l: Float32Array, r: Float32Array) {
    for (let i = 0; i < l.length; i++) {
      const peak = Math.max(Math.abs(l[i]!), Math.abs(r[i]!));
      const want = peak > this.ceiling ? this.ceiling / peak : 1;
      this.g = want < this.g ? want : this.g + (want - this.g) * this.release;
      l[i] = l[i]! * this.g;
      r[i] = r[i]! * this.g;
    }
  }
}

// Loudness -------------------------------------------------------------------------------------------

/**
 * Integrated loudness (LUFS, ITU-R BS.1770: K-weighting, 400 ms blocks, absolute and relative gates).
 * Feed stereo blocks with `add`, read `lufs()` at the end.
 */
export class LoudnessMeter {
  private pre: [Biquad, Biquad, Biquad, Biquad];
  private block: number;
  private hop: number;
  private hopSum = 0;
  private acc: number[] = [];
  private n = 0;
  private powers: number[] = [];

  constructor(rate: number) {
    const shelf = biquad("highshelf", 1681, rate, 0.707, 4);
    const hp = biquad("highpass", 38, rate, 0.5);
    this.pre = [new Biquad(shelf), new Biquad(hp), new Biquad(shelf), new Biquad(hp)];
    this.block = Math.round(rate * 0.4);
    this.hop = Math.round(rate * 0.1);
  }

  add(l: Float32Array, r: Float32Array) {
    for (let i = 0; i < l.length; i++) {
      const a = this.pre[1].run(this.pre[0].run(l[i]!));
      const b = this.pre[3].run(this.pre[2].run(r[i]!));
      this.hopSum += a * a + b * b;
      this.n++;
      if (this.n >= this.hop) {
        this.n = 0;
        this.acc.push(this.hopSum);
        this.hopSum = 0;
        if (this.acc.length >= 4) {
          const sum = this.acc.slice(-4).reduce((x, y) => x + y, 0);
          this.powers.push(sum / this.block);
          if (this.acc.length > 8) this.acc.splice(0, this.acc.length - 4);
        }
      }
    }
  }

  lufs(): number {
    const toL = (p: number) => -0.691 + 10 * Math.log10(p + 1e-12);
    const abs = this.powers.filter((p) => toL(p) > -70);
    if (!abs.length) return -70;
    const mean = abs.reduce((a, b) => a + b, 0) / abs.length;
    const rel = toL(mean) - 10;
    const gated = abs.filter((p) => toL(p) > rel);
    const m = (gated.length ? gated : abs).reduce((a, b) => a + b, 0) / (gated.length || abs.length);
    return toL(m);
  }
}

/** Gain (dB) that brings `lufs` to `target`, kept within ±20 dB. */
export function normaliseGain(lufs: number, target: number) {
  if (lufs <= -69) return 0;
  return Math.max(-20, Math.min(20, target - lufs));
}
