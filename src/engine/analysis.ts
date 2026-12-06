/**
 * Smart tools that need no model: pauses (silence), beats and scene changes. Pure functions over numbers, so they
 * run the same in a worker, in the editor and in Node tests. The worker (media/analysis.worker.ts) decodes the file
 * and feeds `AudioFeatures` / `frameDifference`; the results here are times in seconds of the source file.
 * Relative imports only: Node tests import this folder directly.
 */

/** Seconds between two feature frames (10 ms). */
export const HOP_SECONDS = 0.01;
const FFT_SIZE = 1024;

export type AudioAnalysis = {
  /** Source time (seconds) of frame 0. */
  start: number;
  hop: number;
  /** Loudness per frame, dBFS (RMS of the mono mix). */
  db: Float32Array;
  /** Onset strength per frame (spectral flux of the log spectrum, positive changes only). */
  flux: Float32Array;
};

/** In-place radix-2 FFT. `re` and `im` have a power-of-two length. */
function fft(re: Float32Array, im: Float32Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const tr = re[b]! * cr - im[b]! * ci;
        const ti = re[b]! * ci + im[b]! * cr;
        re[b] = re[a]! - tr;
        im[b] = im[a]! - ti;
        re[a] = re[a]! + tr;
        im[a] = im[a]! + ti;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
}

/**
 * Streams mono samples in and keeps one loudness value and one onset value per 10 ms. Memory stays small: a few
 * floats per frame, so an hour of audio is about 1.5 MB.
 */
export class AudioFeatures {
  private rate: number;
  private hop: number;
  /** The newest FFT_SIZE samples (zeros before the start). */
  private hist = new Float32Array(FFT_SIZE);
  /** New samples since the last frame. */
  private pending = 0;
  private db: number[] = [];
  private flux: number[] = [];
  private prevMag = new Float32Array(FFT_SIZE / 2);
  private window: Float32Array;
  private re = new Float32Array(FFT_SIZE);
  private im = new Float32Array(FFT_SIZE);
  /** Highest bin used for onsets (about 5 kHz: kicks, snares and plucks live below). */
  private maxBin: number;

  private start: number;

  constructor(rate: number, start = 0) {
    this.rate = rate;
    this.start = start;
    this.hop = Math.min(FFT_SIZE, Math.max(1, Math.round(rate * HOP_SECONDS)));
    this.window = new Float32Array(FFT_SIZE).map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FFT_SIZE - 1)));
    this.maxBin = Math.min(FFT_SIZE / 2, Math.ceil((5000 / rate) * FFT_SIZE));
  }

  push(samples: Float32Array) {
    let i = 0;
    while (i < samples.length) {
      const take = Math.min(samples.length - i, this.hop - this.pending);
      this.hist.copyWithin(0, take);
      this.hist.set(samples.subarray(i, i + take), FFT_SIZE - take);
      this.pending += take;
      i += take;
      if (this.pending === this.hop) {
        this.frame();
        this.pending = 0;
      }
    }
  }

  private frame() {
    // Loudness over the newest hop.
    let e = 0;
    for (let j = FFT_SIZE - this.hop; j < FFT_SIZE; j++) e += this.hist[j]! * this.hist[j]!;
    this.db.push(10 * Math.log10(e / this.hop + 1e-12));
    // Onsets: rise of the log spectrum over the newest FFT_SIZE samples.
    for (let j = 0; j < FFT_SIZE; j++) {
      this.re[j] = this.hist[j]! * this.window[j]!;
      this.im[j] = 0;
    }
    fft(this.re, this.im);
    let f = 0;
    for (let b = 1; b < this.maxBin; b++) {
      const mag = Math.log1p(100 * Math.hypot(this.re[b]!, this.im[b]!));
      const d = mag - this.prevMag[b]!;
      if (d > 0) f += d;
      this.prevMag[b] = mag;
    }
    this.flux.push(f);
  }

  result(): AudioAnalysis {
    return { start: this.start, hop: this.hop / this.rate, db: Float32Array.from(this.db), flux: Float32Array.from(this.flux) };
  }
}

// Silence ---------------------------------------------------------------------------------------------

export const SILENCE_PRESETS = {
  /** Only long pauses; keeps a natural breath around words. */
  gentle: { minPause: 1, padding: 0.25 },
  normal: { minPause: 0.6, padding: 0.15 },
  /** Fast-paced: short pauses go too. */
  tight: { minPause: 0.35, padding: 0.08 },
} as const;
export type SilencePreset = keyof typeof SILENCE_PRESETS;

export type Span = { start: number; end: number };

function percentile(values: Float32Array, p: number) {
  const sorted = Float32Array.from(values).sort();
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(p * (sorted.length - 1))))] ?? -120;
}

/**
 * The level under which sound counts as a pause. Adaptive: it sits between the background noise (quiet frames) and
 * the speech level (loud frames), so it works for a studio mic and a noisy phone recording alike.
 */
export function silenceThreshold(db: Float32Array) {
  if (!db.length) return -50;
  const floor = Math.max(-90, percentile(db, 0.1));
  const speech = percentile(db, 0.9);
  if (speech - floor < 10) return floor - 1; // No clear quiet parts: nothing is a pause.
  return Math.min(speech - 15, floor + Math.max(8, (speech - floor) * 0.3));
}

/**
 * Pauses in seconds of the source. A pause is a run of quiet frames at least `minPause` long; short loud blips
 * inside it (a click, a breath under 80 ms) don't break it. Each pause is shrunk by `padding` on the sides that touch
 * sound, so words don't get clipped. Pauses at the very start or end are kept to the edge.
 */
export function findSilences(a: AudioAnalysis, opts: { minPause: number; padding: number; threshold?: number }): Span[] {
  const { db, hop, start } = a;
  if (!db.length) return [];
  const threshold = opts.threshold ?? silenceThreshold(db);
  const n = db.length;
  // Smooth with a 30 ms window so single quiet frames inside a word don't count.
  const voiced = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let m = -Infinity;
    for (let j = Math.max(0, i - 1); j <= Math.min(n - 1, i + 1); j++) m = Math.max(m, db[j]!);
    voiced[i] = m > threshold ? 1 : 0;
  }
  // Remove voiced blips shorter than 80 ms.
  const blip = Math.round(0.08 / hop);
  for (let i = 0; i < n; ) {
    if (!voiced[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j < n && voiced[j]) j++;
    if (j - i < blip && i > 0 && j < n) voiced.fill(0, i, j);
    i = j;
  }
  const out: Span[] = [];
  const total = n * hop;
  for (let i = 0; i < n; ) {
    if (voiced[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j < n && !voiced[j]) j++;
    const s = i * hop;
    const e = j * hop;
    if (e - s >= opts.minPause) {
      const ps = i === 0 ? 0 : s + opts.padding;
      const pe = j === n ? total : e - opts.padding;
      if (pe - ps >= 0.1) out.push({ start: start + ps, end: start + pe });
    }
    i = j;
  }
  return out;
}

// Beats -------------------------------------------------------------------------------------------------

export type Beats = { bpm: number; beats: number[] };

/** Onset strength, normalised: mean removed, local peaks kept, divided by the standard deviation. */
function onsetCurve(flux: Float32Array) {
  const n = flux.length;
  const out = new Float32Array(n);
  // Subtract a moving average (0.5 s) so a steady loud part isn't one long onset.
  const w = 25;
  let sum = 0;
  for (let i = 0; i < Math.min(n, w); i++) sum += flux[i]!;
  for (let i = 0; i < n; i++) {
    const lo = i - w - 1;
    const hi = i + w;
    if (hi < n) sum += flux[hi]!;
    if (lo >= 0) sum -= flux[lo]!;
    const count = Math.min(n - 1, hi) - Math.max(0, lo + 1) + 1;
    out[i] = Math.max(0, flux[i]! - sum / count);
  }
  let mean = 0;
  for (const v of out) mean += v;
  mean /= n || 1;
  let sd = 0;
  for (const v of out) sd += (v - mean) ** 2;
  sd = Math.sqrt(sd / (n || 1)) || 1;
  for (let i = 0; i < n; i++) out[i] = out[i]! / sd;
  return out;
}

/** Tempo from the autocorrelation of the onset curve, 60-200 BPM, leaning towards 120 like people tap. */
export function estimateTempo(onset: Float32Array, hop: number): number {
  return tempoAndClarity(onset, hop).bpm;
}

/** Tempo plus how clearly the onsets repeat at it (autocorrelation at the period / at zero lag, 0..1). */
function tempoAndClarity(onset: Float32Array, hop: number): { bpm: number; clarity: number } {
  const minLag = Math.max(1, Math.floor(60 / 200 / hop));
  const maxLag = Math.min(onset.length - 1, Math.ceil(60 / 60 / hop));
  let best = 0;
  let bestScore = -Infinity;
  const ac = new Float32Array(maxLag + 2);
  for (let lag = minLag; lag <= maxLag + 1 && lag < onset.length; lag++) {
    let s = 0;
    for (let i = lag; i < onset.length; i++) s += onset[i]! * onset[i - lag]!;
    ac[lag] = s / (onset.length - lag);
  }
  for (let lag = minLag; lag <= maxLag; lag++) {
    const bpm = 60 / (lag * hop);
    const weight = Math.exp(-0.5 * (Math.log2(bpm / 120) / 0.9) ** 2);
    // A real beat period also lines up at twice the lag.
    const s = (ac[lag]! + 0.5 * (ac[lag * 2] ?? 0)) * weight;
    if (s > bestScore) {
      bestScore = s;
      best = lag;
    }
  }
  if (!best) return { bpm: 120, clarity: 0 };
  let zero = 0;
  for (let i = 0; i < onset.length; i++) zero += onset[i]! * onset[i]!;
  zero /= onset.length || 1;
  const clarity = zero > 0 ? Math.max(0, ac[best]!) / zero : 0;
  // Parabolic interpolation for a finer period.
  const y0 = ac[best - 1] ?? ac[best]!;
  const y1 = ac[best]!;
  const y2 = ac[best + 1] ?? ac[best]!;
  const denom = y0 - 2 * y1 + y2;
  const shift = denom !== 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (y0 - y2)) / denom)) : 0;
  return { bpm: 60 / ((best + shift) * hop), clarity };
}

/**
 * Beat times (seconds of the source) by dynamic programming (Ellis 2007): beats sit on strong onsets and stay close
 * to the tempo's spacing. Returns nothing when the audio has no clear pulse (speech, silence).
 */
export function findBeats(a: AudioAnalysis): Beats | null {
  const { flux, hop, start } = a;
  if (flux.length < 3 / hop) return null;
  const onset = onsetCurve(flux);
  // The first frames compare against silence before the file started.
  onset.fill(0, 0, Math.min(onset.length, 3));
  const { bpm, clarity } = tempoAndClarity(onset, hop);
  // Speech and noise have onsets but no steady pulse.
  if (clarity < 0.25) return null;
  const period = 60 / bpm / hop;
  const n = onset.length;
  const score = new Float32Array(n);
  const back = new Int32Array(n).fill(-1);
  const tightness = 100;
  for (let i = 0; i < n; i++) {
    let best = 0;
    let arg = -1;
    const lo = Math.max(0, Math.round(i - 2 * period));
    const hi = Math.round(i - period / 2);
    for (let j = lo; j <= hi; j++) {
      const s = score[j]! - tightness * Math.log((i - j) / period) ** 2;
      if (arg < 0 || s > best) {
        best = s;
        arg = j;
      }
    }
    // A beat may also start a new chain (max with 0), so a poor start doesn't drag the rest.
    score[i] = onset[i]! + (arg >= 0 ? Math.max(0, best) : 0);
    if (arg >= 0 && best <= 0) arg = -1;
    back[i] = arg;
  }
  // Start from the best score in the last period.
  let i = n - 1;
  let top = -Infinity;
  for (let k = Math.max(0, Math.floor(n - period)); k < n; k++) {
    if (score[k]! > top) {
      top = score[k]!;
      i = k;
    }
  }
  const frames: number[] = [];
  while (i >= 0) {
    frames.push(i);
    i = back[i]!;
  }
  frames.reverse();
  // Is there a pulse? Beats should land on onsets clearly stronger than average.
  let onBeats = 0;
  for (const f of frames) onBeats += onset[f]!;
  onBeats /= frames.length || 1;
  if (frames.length < 4 || onBeats < 1.5) return null;
  // Drop leading beats that sit on nothing (DP fills back to the start).
  while (frames.length > 4 && onset[frames[0]!]! < 0.5) frames.shift();
  return { bpm: Math.round(bpm * 10) / 10, beats: frames.map((f) => start + f * hop) };
}

// Scenes ------------------------------------------------------------------------------------------------

/** Mean absolute difference (0..1) between two small RGBA frames, plus a 48-bin colour histogram difference. */
export function frameDifference(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let pix = 0;
  const ha = new Float32Array(48);
  const hb = new Float32Array(48);
  const n = Math.min(a.length, b.length) / 4;
  for (let i = 0; i < n * 4; i += 4) {
    pix += Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!);
    for (let c = 0; c < 3; c++) {
      ha[c * 16 + (a[i + c]! >> 4)]! += 1;
      hb[c * 16 + (b[i + c]! >> 4)]! += 1;
    }
  }
  let hist = 0;
  for (let k = 0; k < 48; k++) hist += Math.abs(ha[k]! - hb[k]!);
  // Both parts 0..1; the histogram ignores motion, the pixel part catches cuts between similar colours.
  return 0.5 * (pix / (n * 3 * 255)) + 0.5 * (hist / (n * 6));
}

export const SCENE_SENSITIVITY = { low: 0.4, normal: 0.25, high: 0.15 } as const;
export type SceneSensitivity = keyof typeof SCENE_SENSITIVITY;

/**
 * Scene changes from per-frame differences: a frame much more different from the one before than its neighbours
 * are (a peak above `minDiff` and 3x the local median). At least `minGap` seconds apart. Times are seconds of the
 * source (the time of the first frame of the new scene).
 */
export function findSceneCuts(frames: { t: number; d: number }[], opts: { minDiff: number; minGap?: number }): number[] {
  const gap = opts.minGap ?? 0.5;
  const cuts: number[] = [];
  for (let i = 1; i < frames.length; i++) {
    const { t, d } = frames[i]!;
    if (d < opts.minDiff) continue;
    const near = frames.slice(Math.max(1, i - 8), Math.min(frames.length, i + 9)).filter((_, k, arr) => arr[k] !== frames[i]).map((f) => f.d).sort((x, y) => x - y);
    const median = near.length ? near[Math.floor(near.length / 2)]! : 0;
    if (d < median * 3 + 0.02) continue;
    if (d < (frames[i - 1]?.d ?? 0) || d < (frames[i + 1]?.d ?? 0)) continue;
    const last = cuts[cuts.length - 1];
    if (last != null && t - last < gap) continue;
    cuts.push(t);
  }
  return cuts;
}
